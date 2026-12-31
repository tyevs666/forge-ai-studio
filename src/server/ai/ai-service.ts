import "server-only";
import { withAuthorizedTenantTransaction } from "../auth/tenant-authorization";
import { getObjectStorage } from "../storage/object-storage-service";
import {
  AiNotConfiguredError,
} from "./ai-rules";
import { openProjectChatStream, type ProjectChatInput } from "./ai-gateway";
import type { ModelProvider } from "./model-provider";
import { createOpenAiCompatibleProvider } from "./openai-compatible-provider";
import { resolveAiProviderConfig } from "./provider-config";

let configuredProvider: ModelProvider | null = null;

function getConfiguredProvider(): ModelProvider {
  if (configuredProvider) return configuredProvider;
  const result = resolveAiProviderConfig(process.env);
  if (!result.ok) throw new AiNotConfiguredError("AI provider is not configured.");
  configuredProvider = createOpenAiCompatibleProvider(result.config);
  return configuredProvider;
}

/** Server-only entry point for project-scoped streaming AI chat. */
export async function streamProjectChat(input: ProjectChatInput): Promise<ReadableStream<Uint8Array>> {
  return openProjectChatStream(
    {
      runTenantTransaction: withAuthorizedTenantTransaction,
      storage: getObjectStorage(),
      getProvider: getConfiguredProvider,
    },
    input,
  );
}
