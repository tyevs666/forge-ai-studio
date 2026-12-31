import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { writeAuditLog } from "../audit/audit-store";
import type { OrganizationAction } from "../auth/authorization";
import type { ObjectStorage } from "../storage/object-storage";
import {
  MAX_PROJECT_FILE_COUNT,
  MAX_PROJECT_TOTAL_BYTES,
  ProjectFileConflictError,
  ProjectFileQuotaError,
  ProjectFileValidationError,
  buildProjectFileObjectKey,
  contentByteLength,
  sha256Hex,
  validateContentFilePath,
  validateProjectFileContent,
} from "./file-content-rules";
import {
  createProjectFile,
  deleteProjectFile,
  getProjectFile,
  getProjectFileUsage,
  replaceProjectFileContent,
  type ProjectFileRecord,
} from "./file-store";

export type TenantTransactionRunner = <T>(
  userId: string,
  organizationId: string,
  action: OrganizationAction,
  operation: (client: PoolClient) => Promise<T>,
) => Promise<T>;

export type FileContentDependencies = {
  runTenantTransaction: TenantTransactionRunner;
  storage: ObjectStorage;
};

export type ProjectFileWithContent = {
  file: ProjectFileRecord;
  content: string;
};

function validateSha256(value: unknown): string {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) {
    throw new ProjectFileValidationError("Expected content SHA-256 must be 64 lowercase hexadecimal characters.");
  }
  return value;
}

function validateFileId(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)) {
    throw new ProjectFileValidationError("File id is invalid.");
  }
  return value;
}

export async function readProjectFileContent(
  deps: FileContentDependencies,
  input: { organizationId: string; actorUserId: string; projectId: string; fileId: string },
): Promise<ProjectFileWithContent | null> {
  const fileId = validateFileId(input.fileId);
  const file = await deps.runTenantTransaction(input.actorUserId, input.organizationId, "project:read", (client) =>
    getProjectFile(client, {
      organizationId: input.organizationId,
      projectId: input.projectId,
      fileId,
    }),
  );
  if (!file) return null;
  const data = await deps.storage.get(file.objectKey);
  if (!data) throw new Error("Project file content is missing from storage.");
  if (data.byteLength !== file.sizeBytes || sha256Hex(data) !== file.contentSha256) {
    throw new Error("Project file content failed integrity verification.");
  }
  return { file, content: data.toString("utf8") };
}

export async function createTextProjectFile(
  deps: FileContentDependencies,
  input: {
    organizationId: string;
    actorUserId: string;
    projectId: string;
    path: string;
    content: string;
  },
): Promise<ProjectFileRecord> {
  const path = validateContentFilePath(input.path);
  const content = validateProjectFileContent(input.content);
  const sizeBytes = contentByteLength(content);
  const contentSha256 = sha256Hex(content);
  const fileId = randomUUID();
  const objectKey = buildProjectFileObjectKey({
    organizationId: input.organizationId,
    projectId: input.projectId,
    fileId,
    sha256: contentSha256,
  });
  await deps.storage.put(objectKey, Buffer.from(content, "utf8"));
  try {
    return await deps.runTenantTransaction(
      input.actorUserId,
      input.organizationId,
      "project:create",
      async (client) => {
        const usage = await getProjectFileUsage(client, {
          organizationId: input.organizationId,
          projectId: input.projectId,
        });
        if (usage.fileCount >= MAX_PROJECT_FILE_COUNT) {
          throw new ProjectFileQuotaError(`Projects can contain at most ${MAX_PROJECT_FILE_COUNT} files.`);
        }
        if (usage.totalBytes + sizeBytes > MAX_PROJECT_TOTAL_BYTES) {
          throw new ProjectFileQuotaError("Project storage quota exceeded.");
        }
        const record = await createProjectFile(client, {
          id: fileId,
          organizationId: input.organizationId,
          projectId: input.projectId,
          path,
          objectKey,
          contentSha256,
          sizeBytes,
        });
        await writeAuditLog(client, {
          organizationId: input.organizationId,
          actorUserId: input.actorUserId,
          action: "project_file.created",
          resourceType: "project_file",
          resourceId: record.id,
          metadata: { projectId: record.projectId, path: record.path, sizeBytes: record.sizeBytes },
        });
        return record;
      },
    );
  } catch (error) {
    await deps.storage.delete(objectKey).catch(() => undefined);
    throw error;
  }
}

export async function updateProjectFileContent(
  deps: FileContentDependencies,
  input: {
    organizationId: string;
    actorUserId: string;
    projectId: string;
    fileId: string;
    content: string;
    expectedSha256?: string;
  },
): Promise<ProjectFileRecord | null> {
  const fileId = validateFileId(input.fileId);
  const content = validateProjectFileContent(input.content);
  const expectedSha256 = input.expectedSha256 === undefined ? undefined : validateSha256(input.expectedSha256);
  const sizeBytes = contentByteLength(content);
  const contentSha256 = sha256Hex(content);

  const existing = await deps.runTenantTransaction(input.actorUserId, input.organizationId, "project:read", (client) =>
    getProjectFile(client, { organizationId: input.organizationId, projectId: input.projectId, fileId }),
  );
  if (!existing) return null;
  if (expectedSha256 !== undefined && expectedSha256 !== existing.contentSha256) {
    throw new ProjectFileConflictError("File has changed since it was loaded. Reload and try again.");
  }

  const newObjectKey = buildProjectFileObjectKey({
    organizationId: input.organizationId,
    projectId: input.projectId,
    fileId,
    sha256: contentSha256,
  });
  await deps.storage.put(newObjectKey, Buffer.from(content, "utf8"));
  let updated: ProjectFileRecord;
  try {
    updated = await deps.runTenantTransaction(
      input.actorUserId,
      input.organizationId,
      "project:update",
      async (client) => {
        const usage = await getProjectFileUsage(client, {
          organizationId: input.organizationId,
          projectId: input.projectId,
        });
        const nextTotal = usage.totalBytes - existing.sizeBytes + sizeBytes;
        if (nextTotal > MAX_PROJECT_TOTAL_BYTES) {
          throw new ProjectFileQuotaError("Project storage quota exceeded.");
        }
        let record: ProjectFileRecord;
        try {
          record = await replaceProjectFileContent(client, {
            organizationId: input.organizationId,
            projectId: input.projectId,
            fileId,
            objectKey: newObjectKey,
            contentSha256,
            sizeBytes,
            expectedSha256,
          });
        } catch (error) {
          if (error instanceof Error && error.message.includes("File has changed since it was loaded")) {
            throw new ProjectFileConflictError(error.message);
          }
          throw error;
        }
        await writeAuditLog(client, {
          organizationId: input.organizationId,
          actorUserId: input.actorUserId,
          action: "project_file.updated",
          resourceType: "project_file",
          resourceId: record.id,
          metadata: { projectId: record.projectId, path: record.path, sizeBytes: record.sizeBytes },
        });
        return record;
      },
    );
  } catch (error) {
    await deps.storage.delete(newObjectKey).catch(() => undefined);
    throw error;
  }

  if (existing.objectKey !== newObjectKey) {
    await deps.storage.delete(existing.objectKey).catch(() => undefined);
  }
  return updated;
}

export async function deleteProjectFileWithContent(
  deps: FileContentDependencies,
  input: { organizationId: string; actorUserId: string; projectId: string; fileId: string },
): Promise<boolean> {
  const fileId = validateFileId(input.fileId);
  const existing = await deps.runTenantTransaction(input.actorUserId, input.organizationId, "project:read", (client) =>
    getProjectFile(client, { organizationId: input.organizationId, projectId: input.projectId, fileId }),
  );
  if (!existing) return false;
  const deleted = await deps.runTenantTransaction(
    input.actorUserId,
    input.organizationId,
    "project:update",
    async (client) => {
      const removed = await deleteProjectFile(client, {
        organizationId: input.organizationId,
        projectId: input.projectId,
        fileId,
      });
      if (removed) {
        await writeAuditLog(client, {
          organizationId: input.organizationId,
          actorUserId: input.actorUserId,
          action: "project_file.deleted",
          resourceType: "project_file",
          resourceId: existing.id,
          metadata: { projectId: existing.projectId, path: existing.path },
        });
      }
      return removed;
    },
  );
  if (deleted) {
    await deps.storage.delete(existing.objectKey).catch(() => undefined);
  }
  return deleted;
}
