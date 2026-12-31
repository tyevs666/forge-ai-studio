import type { ChatToolCall } from "./ai-rules";
import { AiProviderError } from "./ai-rules";
import type {
  ModelProvider,
  ModelProviderEvent,
  ProviderChatRequest,
  ProviderFinishReason,
  ProviderMessage,
  ProviderUsage,
} from "./model-provider";
import type { AiProviderConfig } from "./provider-config";

export const MAX_PROVIDER_TEXT_CHARS = 512 * 1024;
export const MAX_PROVIDER_TOOL_ARGUMENTS_CHARS = 64 * 1024;

export type OpenAiCompatibleProviderOptions = {
  fetchImpl?: typeof fetch;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mapOpenAiMessages(messages: ProviderMessage[]): unknown[] {
  return messages.map((message) => {
    if (message.role === "assistant") {
      if (message.toolCalls && message.toolCalls.length > 0) {
        return {
          role: "assistant",
          content: message.content.length > 0 ? message.content : null,
          tool_calls: message.toolCalls.map((call) => ({
            id: call.id,
            type: "function",
            function: { name: call.name, arguments: call.arguments },
          })),
        };
      }
      return { role: "assistant", content: message.content };
    }
    if (message.role === "tool") {
      return {
        role: "tool",
        tool_call_id: message.toolCallId,
        content: message.content,
        ...(message.name === undefined ? {} : { name: message.name }),
      };
    }
    return { role: message.role, content: message.content };
  });
}

export function buildOpenAiCompatibleRequestBody(
  model: string,
  request: ProviderChatRequest,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model,
    messages: mapOpenAiMessages(request.messages),
    stream: true,
    stream_options: { include_usage: true },
  };
  if (request.tools.length > 0) {
    body.tools = request.tools.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }
  if (request.temperature !== undefined) body.temperature = request.temperature;
  if (request.maxOutputTokens !== undefined) body.max_tokens = request.maxOutputTokens;
  return body;
}

function normalizeTokenCount(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  const rounded = Math.trunc(value);
  if (!Number.isSafeInteger(rounded)) return null;
  return rounded;
}

function normalizeUsage(raw: unknown): ProviderUsage | null {
  if (!isObject(raw)) return null;
  const inputTokens =
    normalizeTokenCount(raw.prompt_tokens) ?? normalizeTokenCount(raw.input_tokens) ?? 0;
  const outputTokens =
    normalizeTokenCount(raw.completion_tokens) ?? normalizeTokenCount(raw.output_tokens) ?? 0;
  const totalTokens =
    normalizeTokenCount(raw.total_tokens) ?? Math.min(Number.MAX_SAFE_INTEGER, inputTokens + outputTokens);
  return { inputTokens, outputTokens, totalTokens };
}

function mapFinishReason(value: unknown): ProviderFinishReason {
  if (value === "stop") return "stop";
  if (value === "length") return "length";
  if (value === "tool_calls" || value === "function_call") return "tool_calls";
  if (value === "content_filter") return "content_filter";
  return "other";
}

function extractSseData(line: string): string | null {
  const trimmed = line.trim();
  if (trimmed.length === 0 || trimmed.startsWith(":")) return null;
  if (!trimmed.startsWith("data:")) return null;
  return trimmed.slice(5).trimStart();
}

type PendingToolCall = { id: string; name: string; arguments: string };

function applyChunk(
  payload: string,
  pendingToolCalls: Map<number, PendingToolCall>,
  state: { finishReason: ProviderFinishReason | null; outputChars: number },
): ModelProviderEvent[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    throw new AiProviderError("Model provider returned an invalid stream.");
  }
  if (!isObject(parsed)) throw new AiProviderError("Model provider returned an invalid stream.");
  if (parsed.error) throw new AiProviderError("Model provider returned an error.");

  const events: ModelProviderEvent[] = [];
  const choices = Array.isArray(parsed.choices) ? parsed.choices : [];
  for (const choice of choices) {
    if (!isObject(choice)) continue;
    if (typeof choice.finish_reason === "string" && choice.finish_reason.length > 0) {
      state.finishReason = mapFinishReason(choice.finish_reason);
    }
    const delta = isObject(choice.delta) ? choice.delta : isObject(choice.message) ? choice.message : null;
    if (!delta) continue;

    if (typeof delta.content === "string" && delta.content.length > 0) {
      state.outputChars += Array.from(delta.content).length;
      if (state.outputChars > MAX_PROVIDER_TEXT_CHARS) {
        throw new AiProviderError("Model provider returned an oversized response.");
      }
      events.push({ type: "text_delta", text: delta.content });
    }

    if (Array.isArray(delta.tool_calls)) {
      for (const rawCall of delta.tool_calls) {
        if (!isObject(rawCall)) continue;
        const index =
          typeof rawCall.index === "number" && Number.isInteger(rawCall.index) && rawCall.index >= 0
            ? rawCall.index
            : 0;
        let entry = pendingToolCalls.get(index);
        if (!entry) {
          entry = { id: "", name: "", arguments: "" };
          pendingToolCalls.set(index, entry);
        }
        if (typeof rawCall.id === "string" && rawCall.id.length > 0) entry.id = rawCall.id;
        if (isObject(rawCall.function)) {
          if (typeof rawCall.function.name === "string") entry.name += rawCall.function.name;
          if (typeof rawCall.function.arguments === "string") {
            entry.arguments += rawCall.function.arguments;
            if (entry.arguments.length > MAX_PROVIDER_TOOL_ARGUMENTS_CHARS) {
              throw new AiProviderError("Model provider returned an oversized tool call.");
            }
          }
        }
      }
    }
  }
  if (parsed.usage !== undefined) {
    const usage = normalizeUsage(parsed.usage);
    if (usage) events.push({ type: "usage", usage });
  }
  return events;
}

function collectToolCalls(pendingToolCalls: Map<number, PendingToolCall>): ChatToolCall[] {
  return [...pendingToolCalls.entries()]
    .sort(([first], [second]) => first - second)
    .flatMap(([index, call]) => {
      if (call.name.length === 0) return [];
      return [
        {
          id: call.id.length > 0 ? call.id : `tool_call_${index}`,
          name: call.name,
          arguments: call.arguments,
        },
      ];
    });
}

/**
 * Provider adapter for OpenAI-compatible chat-completions APIs. Credentials stay server-side and
 * every transport or upstream failure is normalized to a generic AiProviderError.
 */
export function createOpenAiCompatibleProvider(
  config: AiProviderConfig,
  options?: OpenAiCompatibleProviderOptions,
): ModelProvider {
  const fetchImpl = options?.fetchImpl ?? fetch;

  return {
    name: config.provider,
    model: config.model,
    async *streamChat(request: ProviderChatRequest): AsyncIterable<ModelProviderEvent> {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.timeoutMs);
      const onAbort = () => controller.abort();
      if (request.signal) {
        if (request.signal.aborted) controller.abort();
        else request.signal.addEventListener("abort", onAbort, { once: true });
      }

      try {
        let response: Response;
        try {
          response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${config.apiKey}`,
              "Content-Type": "application/json",
              Accept: "text/event-stream",
            },
            body: JSON.stringify(buildOpenAiCompatibleRequestBody(config.model, request)),
            signal: controller.signal,
          });
        } catch {
          throw new AiProviderError("Model provider request failed.");
        }

        if (!response.ok) {
          await response.body?.cancel().catch(() => undefined);
          throw new AiProviderError("Model provider request failed.");
        }

        const pendingToolCalls = new Map<number, PendingToolCall>();
        const state: { finishReason: ProviderFinishReason | null; outputChars: number } = {
          finishReason: null,
          outputChars: 0,
        };
        const contentType = (response.headers.get("content-type") ?? "").toLowerCase();

        if (!contentType.includes("text/event-stream")) {
          let text: string;
          try {
            text = await response.text();
          } catch {
            throw new AiProviderError("Model provider request failed.");
          }
          if (text.length > MAX_PROVIDER_TEXT_CHARS * 2) {
            throw new AiProviderError("Model provider returned an oversized response.");
          }
          for (const event of applyChunk(text, pendingToolCalls, state)) yield event;
        } else {
          if (!response.body) throw new AiProviderError("Model provider returned an empty stream.");
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let done = false;
          try {
            while (!done) {
              let chunk: ReadableStreamReadResult<Uint8Array>;
              try {
                chunk = await reader.read();
              } catch {
                throw new AiProviderError("Model provider request failed.");
              }
              if (chunk.done) break;
              buffer += decoder.decode(chunk.value, { stream: true });
              let newlineIndex: number;
              while ((newlineIndex = buffer.indexOf("\n")) >= 0) {
                const line = buffer.slice(0, newlineIndex).replace(/\r$/, "");
                buffer = buffer.slice(newlineIndex + 1);
                const data = extractSseData(line);
                if (data === null) continue;
                if (data === "[DONE]") {
                  done = true;
                  break;
                }
                for (const event of applyChunk(data, pendingToolCalls, state)) yield event;
              }
            }
            buffer += decoder.decode();
            if (!done) {
              const data = extractSseData(buffer);
              if (data !== null && data !== "[DONE]") {
                for (const event of applyChunk(data, pendingToolCalls, state)) yield event;
              }
            }
          } finally {
            if (done) await reader.cancel().catch(() => undefined);
            reader.releaseLock();
          }
        }

        for (const toolCall of collectToolCalls(pendingToolCalls)) {
          yield { type: "tool_call", toolCall };
        }
        const finishReason =
          state.finishReason ?? (pendingToolCalls.size > 0 ? "tool_calls" : "stop");
        yield { type: "finish", reason: finishReason };
      } catch (error) {
        if (error instanceof AiProviderError) throw error;
        throw new AiProviderError("Model provider request failed.");
      } finally {
        clearTimeout(timeout);
        request.signal?.removeEventListener("abort", onAbort);
      }
    },
  };
}
