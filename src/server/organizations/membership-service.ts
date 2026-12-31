import "server-only";
import { randomUUID } from "node:crypto";
import { withAuthorizedTenantTransaction } from "../auth/tenant-authorization";
import { withTenantTransaction } from "../db/tenant-transaction";
import { manageableRoleSchema, organizationSchema, type ManageableRole } from "../auth/organization-schema";
import {
  addOrganizationMember as addMember,
  createOrganizationWithOwner,
  listOrganizationMembers as listMembers,
  removeOrganizationMember as removeMember,
  transferOrganizationOwnership as transferOwnership,
  updateOrganizationMemberRole as updateRole,
  type OrganizationMember,
  type OrganizationSummary,
} from "./membership-store";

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
