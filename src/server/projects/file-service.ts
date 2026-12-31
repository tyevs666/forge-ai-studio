import "server-only";
import { withAuthorizedTenantTransaction } from "../auth/tenant-authorization";
import {
  createProjectFile as createFile,
  deleteProjectFile as deleteFile,
  getProjectFile as getFile,
  listProjectFiles as listFiles,
  updateProjectFileMetadata as updateFileMetadata,
} from "./file-store";
import {
  validateCreateProjectFileMetadata,
  validateUpdateProjectFileMetadata,
  type ProjectFileRecord,
} from "./file-rules";

export type { ProjectFileRecord } from "./file-rules";

export async function listProjectFiles(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
}): Promise<ProjectFileRecord[]> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "project:read", (client) =>
    listFiles(client, { organizationId: input.organizationId, projectId: input.projectId }),
  );
}

export async function getProjectFile(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  fileId?: string;
  path?: string;
}): Promise<ProjectFileRecord | null> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "project:read", (client) =>
    getFile(client, {
      organizationId: input.organizationId,
      projectId: input.projectId,
      fileId: input.fileId,
      path: input.path,
    }),
  );
}

export async function createProjectFile(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  path: string;
  objectKey: string;
  contentSha256: string;
  sizeBytes: number;
}): Promise<ProjectFileRecord> {
  const metadata = validateCreateProjectFileMetadata({
    path: input.path,
    objectKey: input.objectKey,
    contentSha256: input.contentSha256,
    sizeBytes: input.sizeBytes,
  });
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "project:create", (client) =>
    createFile(client, {
      organizationId: input.organizationId,
      projectId: input.projectId,
      ...metadata,
    }),
  );
}

export async function updateProjectFileMetadata(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  fileId: string;
  objectKey?: string;
  contentSha256?: string;
  sizeBytes?: number;
}): Promise<ProjectFileRecord> {
  const metadata = validateUpdateProjectFileMetadata({
    objectKey: input.objectKey,
    contentSha256: input.contentSha256,
    sizeBytes: input.sizeBytes,
  });
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "project:update", (client) =>
    updateFileMetadata(client, {
      organizationId: input.organizationId,
      projectId: input.projectId,
      fileId: input.fileId,
      ...metadata,
    }),
  );
}

export async function deleteProjectFile(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  fileId?: string;
  path?: string;
}): Promise<boolean> {
  return withAuthorizedTenantTransaction(input.actorUserId, input.organizationId, "project:update", (client) =>
    deleteFile(client, {
      organizationId: input.organizationId,
      projectId: input.projectId,
      fileId: input.fileId,
      path: input.path,
    }),
  );
}
