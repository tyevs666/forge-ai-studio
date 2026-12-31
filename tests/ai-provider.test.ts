import assert from "node:assert/strict";
import test from "node:test";
import { AiProviderError } from "../src/server/ai/ai-rules";
import {
  buildOpenAiCompatibleRequestBody,
  createOpenAiCompatibleProvider,
} from "../src/server/ai/openai-compatible-provider";
import {
  DEFAULT_AI_TIMEOUT_MS,
  resolveAiProviderConfig,
} from "../src/server/ai/provider-config";
import type { ModelProviderEvent, ProviderChatRequest } from "../src/server/ai/model-provider";

function sseResponse(chunks: string[], init?: ResponseInit): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
    ...init,
  });
}

async function collectEvents(iterable: AsyncIterable<ModelProviderEvent>): Promise<ModelProviderEvent[]> {
  const events: ModelProviderEvent[] = [];
  for await (const event of iterable) events.push(event);
  return events;
}

test("provider config fails closed when missing, invalid or unsafe", () => {
  assert.deepEqual(resolveAiProviderConfig({}), { ok: false, reason: "AI_PROVIDER is not configured." });
  assert.match(
    String((resolveAiProviderConfig({ AI_PROVIDER: "other" }) as { reason?: string }).reason),
    /openai-compatible/,
  );
  assert.match(
    String((resolveAiProviderConfig({ AI_PROVIDER: "openai-compatible" }) as { reason?: string }).reason),
    /AI_BASE_URL/,
  );
  const base = {
    AI_PROVIDER: "openai-compatible",
    AI_BASE_URL: "https://api.example.test/v1/",
    AI_API_KEY: "secret-key-value",
    AI_MODEL: "test-model",
  };
  const ok = resolveAiProviderConfig(base);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.config.baseUrl, "https://api.example.test/v1");
    assert.equal(ok.config.timeoutMs, DEFAULT_AI_TIMEOUT_MS);
  }

  for (const badBase of [
    "not a url",
    "ftp://api.example.test/v1",
    "https://user:pass@api.example.test/v1",
    "https://api.example.test/v1?key=value",
    "https://api.example.test/v1#fragment",
  ]) {
    const result = resolveAiProviderConfig({ ...base, AI_BASE_URL: badBase });
    assert.equal(result.ok, false, badBase);
    assert.doesNotMatch(JSON.stringify(result), /secret-key-value/);
  }

  assert.equal(resolveAiProviderConfig({ ...base, AI_API_KEY: "   " }).ok, false);
  assert.equal(resolveAiProviderConfig({ ...base, AI_MODEL: "" }).ok, false);
  assert.equal(resolveAiProviderConfig({ ...base, AI_TIMEOUT_MS: "999" }).ok, false);
  assert.equal(resolveAiProviderConfig({ ...base, AI_TIMEOUT_MS: "abc" }).ok, false);
  const customTimeout = resolveAiProviderConfig({ ...base, AI_TIMEOUT_MS: "15000" });
  assert.equal(customTimeout.ok, true);
  if (customTimeout.ok) assert.equal(customTimeout.config.timeoutMs, 15000);
});

test("openai-compatible request body maps normalized messages and tools", () => {
  const request: ProviderChatRequest = {
    messages: [
      { role: "system", content: "system" },
      { role: "user", content: "hello" },
      {
        role: "assistant",
        content: "",
        toolCalls: [{ id: "call_1", name: "list_files", arguments: "{\"prefix\":\"src\"}" }],
      },
      { role: "tool", content: "[]", toolCallId: "call_1", name: "list_files" },
    ],
    tools: [{ name: "list_files", description: "List files", parameters: { type: "object" } }],
    temperature: 0.4,
    maxOutputTokens: 123,
  };
  const body = buildOpenAiCompatibleRequestBody("test-model", request);
  assert.equal(body.model, "test-model");
  assert.equal(body.stream, true);
  assert.deepEqual(body.stream_options, { include_usage: true });
  assert.equal(body.temperature, 0.4);
  assert.equal(body.max_tokens, 123);
  assert.deepEqual(body.messages, [
    { role: "system", content: "system" },
    { role: "user", content: "hello" },
    {
      role: "assistant",
      content: null,
      tool_calls: [
        { id: "call_1", type: "function", function: { name: "list_files", arguments: "{\"prefix\":\"src\"}" } },
      ],
    },
    { role: "tool", tool_call_id: "call_1", content: "[]", name: "list_files" },
  ]);
  assert.deepEqual(body.tools, [
    { type: "function", function: { name: "list_files", description: "List files", parameters: { type: "object" } } },
  ]);
});

test("openai-compatible provider streams text, usage, fragmented tool calls and finish reason", async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const provider = createOpenAiCompatibleProvider(
    {
      provider: "openai-compatible",
      baseUrl: "https://api.example.test/v1",
      apiKey: "secret-key-value",
      model: "test-model",
      timeoutMs: 5000,
    },
    {
      fetchImpl: (async (url: string | URL | Request, init?: RequestInit) => {
        calls.push({ url: String(url), init: init ?? {} });
        return sseResponse([
          ": keep-alive\r\n\r\ndata: {\"choices\":[{\"delta\":{\"content\":\"Hel\"}}]}\r\n",
          "data: {\"choices\":[{\"delta\":{\"content\":\"lo\"}}]}\n\n",
          "data: {\"choices\":[{\"delta\":{\"tool_calls\":[{\"index\":0,\"id\":\"call_1\",\"function\":{\"name\":\"list_\",\"arguments\":\"{\\\"prefix\\\":\"}}]}}]}\n",
          "data: {\"choices\":[{\"delta\":{\"tool_calls\":[{\"index\":0,\"function\":{\"name\":\"files\",\"arguments\":\"\\\"src\\\"}\"}}]}}]}\n",
          "data: {\"choices\":[{\"delta\":{},\"finish_reason\":\"tool_calls\"}],\"usage\":{\"prompt_tokens\":10,\"completion_tokens\":4,\"total_tokens\":14}}\n",
          "data: [DONE]\n",
        ]);
      }) as typeof fetch,
    },
  );

  const events = await collectEvents(
    provider.streamChat({
      messages: [{ role: "user", content: "hello" }],
      tools: [],
    }),
  );
  assert.deepEqual(events, [
    { type: "text_delta", text: "Hel" },
    { type: "text_delta", text: "lo" },
    { type: "usage", usage: { inputTokens: 10, outputTokens: 4, totalTokens: 14 } },
    {
      type: "tool_call",
      toolCall: { id: "call_1", name: "list_files", arguments: "{\"prefix\":\"src\"}" },
    },
    { type: "finish", reason: "tool_calls" },
  ]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, "https://api.example.test/v1/chat/completions");
  const headers = calls[0]?.init.headers as Record<string, string>;
  assert.equal(headers.Authorization, "Bearer secret-key-value");
  assert.equal(headers["Content-Type"], "application/json");
  const body = JSON.parse(String(calls[0]?.init.body)) as { model: string; stream: boolean };
  assert.equal(body.model, "test-model");
  assert.equal(body.stream, true);
});

test("openai-compatible provider supports non-streaming JSON and normalizes failures", async () => {
  const jsonProvider = createOpenAiCompatibleProvider(
    {
      provider: "openai-compatible",
      baseUrl: "https://api.example.test/v1",
      apiKey: "secret-key-value",
      model: "test-model",
      timeoutMs: 5000,
    },
    {
      fetchImpl: (async () =>
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "plain" }, finish_reason: "stop" }],
            usage: { prompt_tokens: 2, completion_tokens: 1 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        )) as typeof fetch,
    },
  );
  assert.deepEqual(
    await collectEvents(jsonProvider.streamChat({ messages: [{ role: "user", content: "hi" }], tools: [] })),
    [
      { type: "text_delta", text: "plain" },
      { type: "usage", usage: { inputTokens: 2, outputTokens: 1, totalTokens: 3 } },
      { type: "finish", reason: "stop" },
    ],
  );

  const failingProvider = createOpenAiCompatibleProvider(
    {
      provider: "openai-compatible",
      baseUrl: "https://api.example.test/v1",
      apiKey: "secret-key-value",
      model: "test-model",
      timeoutMs: 5000,
    },
    {
      fetchImpl: (async () =>
        new Response("upstream secret-key-value details", { status: 500 })) as typeof fetch,
    },
  );
  await assert.rejects(
    collectEvents(failingProvider.streamChat({ messages: [{ role: "user", content: "hi" }], tools: [] })),
    (error: unknown) => {
      assert.ok(error instanceof AiProviderError);
      assert.equal(error.message, "Model provider request failed.");
      assert.doesNotMatch(error.message, /secret-key-value/);
      return true;
    },
  );

  const malformedProvider = createOpenAiCompatibleProvider(
    {
      provider: "openai-compatible",
      baseUrl: "https://api.example.test/v1",
      apiKey: "secret-key-value",
      model: "test-model",
      timeoutMs: 5000,
    },
    {
      fetchImpl: (async () => sseResponse(["data: not-json\n"])) as typeof fetch,
    },
  );
  await assert.rejects(
    collectEvents(malformedProvider.streamChat({ messages: [{ role: "user", content: "hi" }], tools: [] })),
    /invalid stream/,
  );
});
