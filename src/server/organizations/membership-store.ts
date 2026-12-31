import type { PoolClient } from "pg";
import type { OrganizationMembership, OrganizationRole } from "../auth/authorization";
import type { ManageableRole } from "../auth/organization-schema";

export type MembershipStatus = "invited" | "active" | "suspended";
export type OrganizationMember = {
  userId: string;
  email: string;
  displayName: string | null;
  role: OrganizationRole;
  status: MembershipStatus;
  createdAt: Date;
};
export type OrganizationSummary = { id: string; name: string; slug: string };
export type UserOrganization = OrganizationSummary & { role: OrganizationRole };

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "23505";
}

export async function lockOrganization(client: PoolClient, organizationId: string): Promise<void> {
  const result = await client.query("SELECT id FROM organizations WHERE id = $1 FOR UPDATE", [organizationId]);
  if (result.rowCount === 0) throw new Error("Organization not found.");
}

async function lockedMembership(
  client: PoolClient,
  organizationId: string,
  userId: string,
): Promise<(OrganizationMembership & { status: MembershipStatus }) | null> {
  const result = await client.query<{ organization_id: string; user_id: string; role: OrganizationRole; status: MembershipStatus }>(
    "SELECT organization_id, user_id, role, status FROM organization_memberships WHERE organization_id = $1 AND user_id = $2 FOR UPDATE",
    [organizationId, userId],
  );
  const row = result.rows[0];
  return row ? { organizationId: row.organization_id, userId: row.user_id, role: row.role, status: row.status } : null;
}

export async function createOrganizationWithOwner(
  client: PoolClient,
  input: { organizationId: string; ownerUserId: string; name: string; slug: string },
): Promise<OrganizationSummary> {
  try {
    const organization = await client.query<OrganizationSummary>(
      "INSERT INTO organizations(id, name, slug, created_by) VALUES ($1, $2, $3, $4) RETURNING id, name, slug",
      [input.organizationId, input.name, input.slug, input.ownerUserId],
    );
    await client.query(
      "INSERT INTO organization_memberships(organization_id, user_id, role, status) VALUES ($1, $2, 'owner', 'active')",
      [input.organizationId, input.ownerUserId],
    );
    return organization.rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) throw new Error("Organization slug is already in use.");
    throw error;
  }
}

export async function listOrganizationsForUser(client: PoolClient, userId: string): Promise<UserOrganization[]> {
  const result = await client.query<{ id: string; name: string; slug: string; role: OrganizationRole }>(
    `SELECT o.id, o.name, o.slug, m.role
     FROM organizations o
     JOIN organization_memberships m ON m.organization_id = o.id
     WHERE m.user_id = $1 AND m.status = 'active'
     ORDER BY o.name ASC, o.id ASC`,
    [userId],
  );
  return result.rows.map((row) => ({ id: row.id, name: row.name, slug: row.slug, role: row.role }));
}

export async function getOrganization(client: PoolClient, organizationId: string): Promise<OrganizationSummary | null> {
  const result = await client.query<OrganizationSummary>(
    "SELECT id, name, slug FROM organizations WHERE id = $1 LIMIT 1",
    [organizationId],
  );
  return result.rows[0] ?? null;
}

export async function updateOrganization(
  client: PoolClient,
  input: { organizationId: string; name: string; slug: string },
): Promise<OrganizationSummary> {
  await lockOrganization(client, input.organizationId);
  try {
    const result = await client.query<OrganizationSummary>(
      "UPDATE organizations SET name = $2, slug = $3, updated_at = now() WHERE id = $1 RETURNING id, name, slug",
      [input.organizationId, input.name, input.slug],
    );
    return result.rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) throw new Error("Organization slug is already in use.");
    throw error;
  }
}

export async function deleteOrganization(client: PoolClient, organizationId: string): Promise<boolean> {
  await lockOrganization(client, organizationId);
  const result = await client.query("DELETE FROM organizations WHERE id = $1", [organizationId]);
  return (result.rowCount ?? 0) > 0;
}

export async function findActiveUserIdByEmail(client: PoolClient, email: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const result = await client.query<{ id: string }>(
    "SELECT id FROM users WHERE lower(email) = $1 AND status = 'active' LIMIT 1",
    [normalized],
  );
  return result.rows[0]?.id ?? null;
}

export async function listOrganizationMembers(client: PoolClient, organizationId: string): Promise<OrganizationMember[]> {
  const result = await client.query<{
    user_id: string;
    email: string;
    display_name: string | null;
    role: OrganizationRole;
    status: MembershipStatus;
    created_at: Date;
  }>(
    `SELECT m.user_id, u.email, u.display_name, m.role, m.status, m.created_at
     FROM organization_memberships m
     JOIN users u ON u.id = m.user_id
     WHERE m.organization_id = $1
     ORDER BY m.created_at, m.user_id`,
    [organizationId],
  );
  return result.rows.map((row) => ({
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export async function addOrganizationMember(
  client: PoolClient,
  input: { organizationId: string; userId: string; role: ManageableRole },
): Promise<OrganizationMember> {
  await lockOrganization(client, input.organizationId);
  try {
    const result = await client.query<{
      user_id: string;
      email: string;
      display_name: string | null;
      role: OrganizationRole;
      status: MembershipStatus;
      created_at: Date;
    }>(
      `WITH inserted AS (
         INSERT INTO organization_memberships(organization_id, user_id, role, status)
         VALUES ($1, $2, $3, 'active')
         RETURNING user_id, role, status, created_at
       )
       SELECT i.user_id, u.email, u.display_name, i.role, i.status, i.created_at
       FROM inserted i JOIN users u ON u.id = i.user_id`,
      [input.organizationId, input.userId, input.role],
    );
    const row = result.rows[0];
    return {
      userId: row.user_id,
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      status: row.status,
      createdAt: row.created_at,
    };
  } catch (error) {
    if (isUniqueViolation(error)) throw new Error("User is already a member of this organization.");
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "23503") {
      throw new Error("User does not exist.");
    }
    throw error;
  }
}

export async function updateOrganizationMemberRole(
  client: PoolClient,
  input: { organizationId: string; userId: string; role: ManageableRole },
): Promise<void> {
  await lockOrganization(client, input.organizationId);
  const target = await lockedMembership(client, input.organizationId, input.userId);
  if (!target) throw new Error("Membership not found.");
  if (target.role === "owner") throw new Error("Cannot change an owner's role; transfer ownership first.");
  await client.query(
    "UPDATE organization_memberships SET role = $3, updated_at = now() WHERE organization_id = $1 AND user_id = $2",
    [input.organizationId, input.userId, input.role],
  );
}

export async function removeOrganizationMember(
  client: PoolClient,
  input: { organizationId: string; userId: string },
): Promise<void> {
  await lockOrganization(client, input.organizationId);
  const target = await lockedMembership(client, input.organizationId, input.userId);
  if (!target) throw new Error("Membership not found.");
  if (target.role === "owner") throw new Error("Cannot remove an organization owner; transfer ownership first.");
  await client.query("DELETE FROM organization_memberships WHERE organization_id = $1 AND user_id = $2", [
    input.organizationId,
    input.userId,
  ]);
}

export async function transferOrganizationOwnership(
  client: PoolClient,
  input: { organizationId: string; actorUserId: string; targetUserId: string },
): Promise<{ previousOwnerId: string; newOwnerId: string }> {
  await lockOrganization(client, input.organizationId);
  const actor = await lockedMembership(client, input.organizationId, input.actorUserId);
  if (!actor || actor.status !== "active" || actor.role !== "owner") {
    throw new Error("Forbidden: organization ownership required.");
  }
  if (input.targetUserId === input.actorUserId) throw new Error("Target user is already the owner.");
  const target = await lockedMembership(client, input.organizationId, input.targetUserId);
  if (!target || target.status !== "active") throw new Error("Target user must be an active organization member.");
  if (target.role === "owner") throw new Error("Target user is already an owner.");
  await client.query(
    "UPDATE organization_memberships SET role = 'owner', updated_at = now() WHERE organization_id = $1 AND user_id = $2",
    [input.organizationId, input.targetUserId],
  );
  await client.query(
    "UPDATE organization_memberships SET role = 'admin', updated_at = now() WHERE organization_id = $1 AND user_id = $2",
    [input.organizationId, input.actorUserId],
  );
  return { previousOwnerId: input.actorUserId, newOwnerId: input.targetUserId };
}
