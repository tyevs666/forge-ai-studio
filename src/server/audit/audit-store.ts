import type { PoolClient } from "pg";

export type AuditEventInput = {
  organizationId: string;
  actorUserId: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
};

/**
 * Appends an audit event inside an authorized tenant transaction. Callers must never include
 * file contents, tokens, credentials or other secrets in metadata.
 */
export async function writeAuditLog(client: PoolClient, input: AuditEventInput): Promise<void> {
  await client.query(
    `INSERT INTO audit_logs(organization_id, actor_user_id, action, resource_type, resource_id, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
    [
      input.organizationId,
      input.actorUserId,
      input.action,
      input.resourceType,
      input.resourceId ?? null,
      JSON.stringify(input.metadata ?? {}),
    ],
  );
}
