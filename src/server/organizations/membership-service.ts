import "server-only";
import { randomUUID } from "node:crypto";
import { withAuthorizedTenantTransaction } from "../auth/tenant-authorization";
import { withTenantTransaction, withUserTransaction } from "../db/tenant-transaction";
import { manageableRoleSchema, organizationSchema, type ManageableRole } from "../auth/organization-schema";
import { deleteOrganizationWithBlobCleanup } from "../storage/blob-cleanup-ops";
import { getObjectStorage } from "../storage/object-storage-service";
import {
  addOrganizationMember as addMember,
  createOrganizationWithOwner,
  findActiveUserIdByEmail,
  getOrganization as getOrganizationInStore,
  listOrganizationMembers as listMembers,
  listOrganizationsForUser as listOrganizationsForUserInStore,
  removeOrganizationMember as removeMember,
  transferOrganizationOwnership as transferOwnership,
  updateOrganization as updateOrganizationInStore,
  updateOrganizationMemberRole as updateRole,
  type OrganizationMember,
  type OrganizationSummary,
  type UserOrganization,
} from "./membership-store";

export type { OrganizationMember, OrganizationSummary, UserOrganization } from "./membership-store";

export async function createOrganization(input: { userId: string; name: string; slug: string }): Promise<OrganizationSummary> {
  if (!input.userId) throw new Error("Authenticated user is required.");
  const parsed = organizationSchema.parse({ name: input.name, slug: input.slug });
  const organizationId = randomUUID();
  // Bootstrap transaction: the creator becomes the first owner before membership exists.
  return withTenantTransaction(organizationId, input.userId, (client) =>
    createOrganizationWithOwner(client, {
      organizationId,
      ownerUserId: input.userId,
      name: parsed.name,
      slug: parsed.slug,
    }),
  );
}

export async function listOrganizationsForUser(userId: string): Promise<UserOrganization[]> {
  if (!userId) throw new Error("Authenticated user is required.");
  return withUserTransaction(userId, (client) => listOrganizationsForUserInStore(client, userId));
}

export async function getOrganization(input: {
  organizationId: string;
  actorUserId: string;
}): Promise<OrganizationSummary | null> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "organization:read", (client) =>
    getOrganizationInStore(client, input.organizationId),
  );
}

export async function updateOrganization(input: {
  organizationId: string;
  actorUserId: string;
  name: string;
  slug: string;
}): Promise<OrganizationSummary> {
  const parsed = organizationSchema.parse({ name: input.name, slug: input.slug });
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "organization:update", (client) =>
    updateOrganizationInStore(client, {
      organizationId: input.organizationId,
      name: parsed.name,
      slug: parsed.slug,
    }),
  );
}

export async function deleteOrganization(input: {
  organizationId: string;
  actorUserId: string;
}): Promise<boolean> {
  return deleteOrganizationWithBlobCleanup(
    { runTenantTransaction: withAuthorizedTenantTransaction, storage: getObjectStorage() },
    input,
  );
}

export async function listOrganizationMembers(organizationId: string, actorUserId: string): Promise<OrganizationMember[]> {
  return withAuthorizedTenantTransaction(actorUserId, organizationId, "organization:read", (client) =>
    listMembers(client, organizationId),
  );
}

export async function addOrganizationMember(input: {
  organizationId: string;
  actorUserId: string;
  userId: string;
  role: ManageableRole;
}): Promise<OrganizationMember> {
  const role = manageableRoleSchema.parse(input.role);
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "membership:manage", (client) =>
    addMember(client, { organizationId: input.organizationId, userId: input.userId, role }),
  );
}

export async function addOrganizationMemberByEmail(input: {
  organizationId: string;
  actorUserId: string;
  email: string;
  role: ManageableRole;
}): Promise<OrganizationMember> {
  const role = manageableRoleSchema.parse(input.role);
  if (typeof input.email !== "string" || input.email.trim().length === 0) {
    throw new Error("Email is required.");
  }
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "membership:manage", async (client) => {
    const userId = await findActiveUserIdByEmail(client, input.email);
    if (!userId) throw new Error("No active user found with that email.");
    return addMember(client, { organizationId: input.organizationId, userId, role });
  });
}

export async function updateOrganizationMemberRole(input: {
  organizationId: string;
  actorUserId: string;
  userId: string;
  role: ManageableRole;
}): Promise<void> {
  const role = manageableRoleSchema.parse(input.role);
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "membership:manage", (client) =>
    updateRole(client, { organizationId: input.organizationId, userId: input.userId, role }),
  );
}

export async function removeOrganizationMember(input: {
  organizationId: string;
  actorUserId: string;
  userId: string;
}): Promise<void> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "membership:manage", (client) =>
    removeMember(client, { organizationId: input.organizationId, userId: input.userId }),
  );
}

export async function transferOrganizationOwnership(input: {
  organizationId: string;
  actorUserId: string;
  targetUserId: string;
}): Promise<{ previousOwnerId: string; newOwnerId: string }> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "ownership:transfer", (client) =>
    transferOwnership(client, {
      organizationId: input.organizationId,
      actorUserId: input.actorUserId,
      targetUserId: input.targetUserId,
    }),
  );
}
