import type { ChatToolCall, ToolDefinition } from "./ai-rules";

export type ProviderMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: ChatToolCall[] }
  | { role: "tool"; content: string; toolCallId: string; name?: string };

export type ProviderChatRequest = {
  messages: ProviderMessage[];
  tools: ToolDefinition[];
  temperature?: number;
  maxOutputTokens?: number;
  signal?: AbortSignal;
};

export type ProviderUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

export type ProviderFinishReason = "stop" | "length" | "tool_calls" | "content_filter" | "other";

export type ModelProviderEvent =
  | { type: "text_delta"; text: string }
  | { type: "tool_call"; toolCall: ChatToolCall }
  | { type: "usage"; usage: ProviderUsage }
  | { type: "finish"; reason: ProviderFinishReason };

export interface ModelProvider {
  readonly name: string;
  readonly model: string;
  streamChat(request: ProviderChatRequest): AsyncIterable<ModelProviderEvent>;
}
