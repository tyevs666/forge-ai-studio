import {
  AiNotConfiguredError,
  AiNotFoundError,
  AiProviderError,
  AiValidationError,
} from "@/server/ai/ai-rules";
import { errorResponse } from "./http";

export function handleAiRouteError(error: unknown): Response {
  if (error instanceof AiValidationError) return errorResponse(400, error.message);
  if (error instanceof AiNotFoundError) return errorResponse(404, error.message);
  if (error instanceof AiNotConfiguredError) return errorResponse(503, "AI provider is not configured.");
  if (error instanceof AiProviderError) return errorResponse(502, "Model provider request failed.");
  if (error instanceof Error && error.message.startsWith("Forbidden")) {
    return errorResponse(403, "Forbidden.");
  }
  return errorResponse(500, "Internal server error.");
}
