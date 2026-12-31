export type AiProvider = "openai-compatible";

export type AiProviderConfig = {
  provider: AiProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
};

export type AiProviderConfigResult =
  | { ok: true; config: AiProviderConfig }
  | { ok: false; reason: string };

export const DEFAULT_AI_TIMEOUT_MS = 60_000;
export const MIN_AI_TIMEOUT_MS = 1_000;
export const MAX_AI_TIMEOUT_MS = 600_000;

/**
 * Reads provider configuration from environment variables. Returns a fail-closed result when
 * configuration is missing or invalid; the API key is never included in reasons or logs.
 */
export function resolveAiProviderConfig(env: Record<string, string | undefined>): AiProviderConfigResult {
  const provider = env.AI_PROVIDER?.trim();
  if (!provider) return { ok: false, reason: "AI_PROVIDER is not configured." };
  if (provider !== "openai-compatible") {
    return { ok: false, reason: "AI_PROVIDER must be 'openai-compatible'." };
  }

  const rawBaseUrl = env.AI_BASE_URL?.trim();
  if (!rawBaseUrl) return { ok: false, reason: "AI_BASE_URL is not configured." };
  let baseUrl: URL;
  try {
    baseUrl = new URL(rawBaseUrl);
  } catch {
    return { ok: false, reason: "AI_BASE_URL must be a valid URL." };
  }
  if (baseUrl.protocol !== "https:" && baseUrl.protocol !== "http:") {
    return { ok: false, reason: "AI_BASE_URL must use http or https." };
  }
  if (baseUrl.username || baseUrl.password) {
    return { ok: false, reason: "AI_BASE_URL must not embed credentials." };
  }
  if (baseUrl.search || baseUrl.hash) {
    return { ok: false, reason: "AI_BASE_URL must not include query parameters or a fragment." };
  }
  const normalizedBaseUrl = baseUrl.toString().replace(/\/+$/, "");
  if (!normalizedBaseUrl) return { ok: false, reason: "AI_BASE_URL is invalid." };

  const apiKey = env.AI_API_KEY?.trim();
  if (!apiKey) return { ok: false, reason: "AI_API_KEY is not configured." };
  if (apiKey.length > 4096 || /[\u0000-\u001f\u007f]/.test(apiKey)) {
    return { ok: false, reason: "AI_API_KEY is invalid." };
  }

  const model = env.AI_MODEL?.trim();
  if (!model) return { ok: false, reason: "AI_MODEL is not configured." };
  if (model.length > 200 || /[\u0000-\u001f\u007f]/.test(model)) {
    return { ok: false, reason: "AI_MODEL is invalid." };
  }

  let timeoutMs = DEFAULT_AI_TIMEOUT_MS;
  if (env.AI_TIMEOUT_MS !== undefined && env.AI_TIMEOUT_MS.trim() !== "") {
    const parsed = Number(env.AI_TIMEOUT_MS);
    if (!Number.isInteger(parsed) || parsed < MIN_AI_TIMEOUT_MS || parsed > MAX_AI_TIMEOUT_MS) {
      return {
        ok: false,
        reason: `AI_TIMEOUT_MS must be an integer between ${MIN_AI_TIMEOUT_MS} and ${MAX_AI_TIMEOUT_MS}.`,
      };
    }
    timeoutMs = parsed;
  }

  return {
    ok: true,
    config: {
      provider: "openai-compatible",
      baseUrl: normalizedBaseUrl,
      apiKey,
      model,
      timeoutMs,
    },
  };
}
