import type { PoolClient } from "pg";

export type AiUsageStatus = "completed" | "failed" | "cancelled";

export type AiUsageRecordInput = {
  organizationId: string;
  projectId: string;
  actorUserId: string;
  provider: string;
  model: string;
  status: AiUsageStatus;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  durationMs: number;
};

const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_MAX = 1_000_000_000;

function validateNonNegativeInteger(value: number, field: string, max = TOKEN_MAX): number {
  if (!Number.isSafeInteger(value) || value < 0 || value > max) {
    throw new Error(`AI usage ${field} is invalid.`);
  }
  return value;
}

function validateRequiredString(value: string, field: string, maxLength: number): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maxLength) {
    throw new Error(`AI usage ${field} is invalid.`);
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) throw new Error(`AI usage ${field} contains control characters.`);
  return value;
}

/** Records a metered AI request inside an authorized tenant transaction. */
export async function recordAiUsage(client: PoolClient, input: AiUsageRecordInput): Promise<void> {
  if (!ID_PATTERN.test(input.organizationId)) throw new Error("AI usage organizationId is invalid.");
  if (!ID_PATTERN.test(input.projectId)) throw new Error("AI usage projectId is invalid.");
  if (!ID_PATTERN.test(input.actorUserId)) throw new Error("AI usage actorUserId is invalid.");
  const provider = validateRequiredString(input.provider, "provider", 100);
  const model = validateRequiredString(input.model, "model", 200);
  if (input.status !== "completed" && input.status !== "failed" && input.status !== "cancelled") {
    throw new Error("AI usage status is invalid.");
  }
  const inputTokens = validateNonNegativeInteger(input.inputTokens, "inputTokens");
  const outputTokens = validateNonNegativeInteger(input.outputTokens, "outputTokens");
  const totalTokens = validateNonNegativeInteger(input.totalTokens, "totalTokens");
  const durationMs = validateNonNegativeInteger(input.durationMs, "durationMs", 24 * 60 * 60 * 1000);

  await client.query(
    `INSERT INTO ai_usage_events(
       organization_id, project_id, actor_user_id, provider, model, status,
       input_tokens, output_tokens, total_tokens, duration_ms
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      input.organizationId,
      input.projectId,
      input.actorUserId,
      provider,
      model,
      input.status,
      inputTokens,
      outputTokens,
      totalTokens,
      durationMs,
    ],
  );
}
