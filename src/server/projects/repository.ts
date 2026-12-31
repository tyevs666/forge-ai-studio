import "server-only";
import { withAuthorizedTenantTransaction } from "../auth/tenant-authorization";
import { deleteProjectWithBlobCleanup } from "../storage/blob-cleanup-ops";
import { getObjectStorage } from "../storage/object-storage-service";
import {
  createProject as createProjectInTransaction,
  getProject as getProjectInTransaction,
  listProjects as listProjectsInTransaction,
  updateProject as updateProjectInTransaction,
  type ProjectRecord,
  type ProjectStatus,
} from "./project-store";

export type { ProjectRecord, ProjectStatus };

export type UpdateProjectInput = {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  name?: string;
  description?: string;
  status?: ProjectStatus;
};

export async function listProjects(organizationId: string, userId: string, limit = 50): Promise<ProjectRecord[]> {
  return withAuthorizedTenantTransaction(userId, organizationId, "project:read", (client) =>
    listProjectsInTransaction(client, { organizationId, limit }),
  );
}

export async function getProject(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
}): Promise<ProjectRecord | null> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "project:read", (client) =>
    getProjectInTransaction(client, { organizationId: input.organizationId, projectId: input.projectId }),
  );
}

export async function createProject(input: {
  organizationId: string;
  actorUserId: string;
  name: string;
  description?: string;
}): Promise<ProjectRecord> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "project:create", (client) =>
    createProjectInTransaction(client, input),
  );
}

export async function updateProject(input: UpdateProjectInput): Promise<ProjectRecord | null> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "project:update", (client) =>
    updateProjectInTransaction(client, {
      organizationId: input.organizationId,
      projectId: input.projectId,
      name: input.name,
      description: input.description,
      status: input.status,
    }),
  );
}

export async function deleteProject(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
}): Promise<boolean> {
  return deleteProjectWithBlobCleanup(
    { runTenantTransaction: withAuthorizedTenantTransaction, storage: getObjectStorage() },
    input,
  );
}
