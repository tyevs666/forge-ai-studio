import "server-only";
import type { PoolClient } from "pg";
import { assertMembershipAuthorizes, type OrganizationAction, type OrganizationMembership } from "./authorization";
import { findActiveMembership } from "./membership";
import { withTenantTransaction } from "../db/tenant-transaction";

/** Resolves active membership from the authenticated internal user ID and checks the action. */
export async function authorizeOrganizationAction(
  userId: string,
  organizationId: string,
  action: OrganizationAction,
): Promise<OrganizationMembership> {
  if (!userId || !organizationId) throw new Error("Authenticated user and organization context are required.");
  const membership = await findActiveMembership(userId, organizationId);
  assertMembershipAuthorizes(membership, { organizationId, userId }, action);
  return membership;
}

/** Authorizes membership and role before opening a tenant-scoped transaction. Use for all tenant data access. */
export async function withAuthorizedTenantTransaction<T>(
  userId: string,
  organizationId: string,
  action: OrganizationAction,
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const membership = await authorizeOrganizationAction(userId, organizationId, action);
  return withTenantTransaction(membership.organizationId, membership.userId, operation);
}
