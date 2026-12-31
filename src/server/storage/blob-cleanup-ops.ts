import type { PoolClient } from "pg";
import type { OrganizationAction } from "../auth/authorization";
import { deleteOrganization, lockOrganization } from "../organizations/membership-store";
import {
  listOrganizationProjectFileObjectKeys,
  listProjectFileObjectKeys,
} from "../projects/file-store";
import { deleteProject, lockProjectForDelete } from "../projects/project-store";
import type { ObjectStorage } from "./object-storage";

export type TenantTransactionRunner = <T>(
  userId: string,
  organizationId: string,
  action: OrganizationAction,
  operation: (client: PoolClient) => Promise<T>,
) => Promise<T>;

export type BlobCleanupDependencies = {
  runTenantTransaction: TenantTransactionRunner;
  storage: Pick<ObjectStorage, "delete">;
};

async function deleteBlobsBestEffort(
  storage: Pick<ObjectStorage, "delete">,
  objectKeys: string[],
): Promise<void> {
  if (objectKeys.length === 0) return;
  await Promise.allSettled(objectKeys.map((objectKey) => storage.delete(objectKey)));
}

/**
 * Deletes a project inside an authorized tenant transaction, collecting its project-file object keys
 * under a row lock, then removes those blobs best-effort after commit. Blob cleanup failures leave
 * orphan objects rather than failing the committed metadata deletion.
 */
export async function deleteProjectWithBlobCleanup(
  deps: BlobCleanupDependencies,
  input: { organizationId: string; actorUserId: string; projectId: string },
): Promise<boolean> {
  const objectKeys = await deps.runTenantTransaction(
    input.actorUserId,
    input.organizationId,
    "project:delete",
    async (client) => {
      const exists = await lockProjectForDelete(client, {
        organizationId: input.organizationId,
        projectId: input.projectId,
      });
      if (!exists) return null;
      const keys = await listProjectFileObjectKeys(client, {
        organizationId: input.organizationId,
        projectId: input.projectId,
      });
      const deleted = await deleteProject(client, {
        organizationId: input.organizationId,
        projectId: input.projectId,
      });
      return deleted ? keys : null;
    },
  );
  if (objectKeys === null) return false;
  await deleteBlobsBestEffort(deps.storage, objectKeys);
  return true;
}

/**
 * Deletes an organization inside an authorized tenant transaction, collecting all project-file
 * object keys under the organization row lock, then removes those blobs best-effort after commit.
 */
export async function deleteOrganizationWithBlobCleanup(
  deps: BlobCleanupDependencies,
  input: { organizationId: string; actorUserId: string },
): Promise<boolean> {
  const objectKeys = await deps.runTenantTransaction(
    input.actorUserId,
    input.organizationId,
    "organization:delete",
    async (client) => {
      await lockOrganization(client, input.organizationId);
      const keys = await listOrganizationProjectFileObjectKeys(client, input.organizationId);
      const deleted = await deleteOrganization(client, input.organizationId);
      return deleted ? keys : null;
    },
  );
  if (objectKeys === null) return false;
  await deleteBlobsBestEffort(deps.storage, objectKeys);
  return true;
}
