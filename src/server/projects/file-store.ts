import type { PoolClient } from "pg";
import {
  validateCreateProjectFileMetadata,
  validateProjectFilePath,
  validateUpdateProjectFileMetadata,
  type ProjectFileRecord,
} from "./file-rules";

export type { ProjectFileRecord } from "./file-rules";

type ProjectFileRow = {
  id: string;
  organization_id: string;
  project_id: string;
  path: string;
  object_key: string;
  content_sha256: string;
  size_bytes: string | number;
  created_at: Date;
  updated_at: Date;
};

const PROJECT_FILE_COLUMNS =
  "id, organization_id, project_id, path, object_key, content_sha256, size_bytes, created_at, updated_at";

function errorDetails(error: unknown): { code?: string; constraint?: string } {
  if (typeof error !== "object" || error === null) return {};
  const candidate = error as { code?: unknown; constraint?: unknown };
  return {
    code: typeof candidate.code === "string" ? candidate.code : undefined,
    constraint: typeof candidate.constraint === "string" ? candidate.constraint : undefined,
  };
}

function translateWriteError(error: unknown): never {
  const { code, constraint } = errorDetails(error);
  if (code === "23505") {
    if (constraint === "project_files_project_id_path_key") {
      throw new Error("A file with this path already exists in this project.");
    }
    if (constraint === "project_files_organization_id_object_key_key") {
      throw new Error("Object key is already in use in this organization.");
    }
    throw new Error("Project file metadata violates a uniqueness constraint.");
  }
  if (code === "23503") throw new Error("Project not found in this organization.");
  if (code === "23514") throw new Error("Project file metadata violates a database constraint.");
  throw error;
}

function mapProjectFile(row: ProjectFileRow): ProjectFileRecord {
  const sizeBytes = typeof row.size_bytes === "number" ? row.size_bytes : Number(row.size_bytes);
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0) {
    throw new Error("Stored project file size is outside the supported range.");
  }
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    path: row.path,
    objectKey: row.object_key,
    contentSha256: row.content_sha256,
    sizeBytes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function assertProjectBelongsToOrganization(
  client: PoolClient,
  organizationId: string,
  projectId: string,
): Promise<void> {
  const result = await client.query("SELECT 1 FROM projects WHERE id = $1 AND organization_id = $2", [
    projectId,
    organizationId,
  ]);
  if (result.rowCount === 0) throw new Error("Project not found in this organization.");
}

function resolveProjectFileSelector(input: { fileId?: string; path?: string }): {
  column: "id" | "path";
  value: string;
} {
  const hasFileId = input.fileId !== undefined;
  const hasPath = input.path !== undefined;
  if (hasFileId === hasPath) {
    throw new Error("Provide exactly one of fileId or path to identify a project file.");
  }
  if (hasPath) return { column: "path", value: validateProjectFilePath(input.path) };
  if (typeof input.fileId !== "string" || input.fileId.trim().length === 0) {
    throw new Error("File id must be a non-empty string.");
  }
  return { column: "id", value: input.fileId };
}

export async function listProjectFiles(
  client: PoolClient,
  input: { organizationId: string; projectId: string },
): Promise<ProjectFileRecord[]> {
  await assertProjectBelongsToOrganization(client, input.organizationId, input.projectId);
  const result = await client.query<ProjectFileRow>(
    `SELECT ${PROJECT_FILE_COLUMNS} FROM project_files
     WHERE organization_id = $1 AND project_id = $2
     ORDER BY path ASC, id ASC`,
    [input.organizationId, input.projectId],
  );
  return result.rows.map(mapProjectFile);
}

export async function listProjectFileObjectKeys(
  client: PoolClient,
  input: { organizationId: string; projectId: string },
): Promise<string[]> {
  const result = await client.query<{ object_key: string }>(
    "SELECT object_key FROM project_files WHERE organization_id = $1 AND project_id = $2 ORDER BY id ASC",
    [input.organizationId, input.projectId],
  );
  return result.rows.map((row) => row.object_key);
}

export async function listOrganizationProjectFileObjectKeys(
  client: PoolClient,
  organizationId: string,
): Promise<string[]> {
  const result = await client.query<{ object_key: string }>(
    "SELECT object_key FROM project_files WHERE organization_id = $1 ORDER BY id ASC",
    [organizationId],
  );
  return result.rows.map((row) => row.object_key);
}

export async function getProjectFile(
  client: PoolClient,
  input: { organizationId: string; projectId: string; fileId?: string; path?: string },
): Promise<ProjectFileRecord | null> {
  const selector = resolveProjectFileSelector(input);
  await assertProjectBelongsToOrganization(client, input.organizationId, input.projectId);
  const result = await client.query<ProjectFileRow>(
    `SELECT ${PROJECT_FILE_COLUMNS} FROM project_files
     WHERE organization_id = $1 AND project_id = $2 AND ${selector.column} = $3
     LIMIT 1`,
    [input.organizationId, input.projectId, selector.value],
  );
  const row = result.rows[0];
  return row ? mapProjectFile(row) : null;
}

export async function createProjectFile(
  client: PoolClient,
  input: {
    id?: string;
    organizationId: string;
    projectId: string;
    path: string;
    objectKey: string;
    contentSha256: string;
    sizeBytes: number;
  },
): Promise<ProjectFileRecord> {
  const metadata = validateCreateProjectFileMetadata({
    path: input.path,
    objectKey: input.objectKey,
    contentSha256: input.contentSha256,
    sizeBytes: input.sizeBytes,
  });
  if (input.id !== undefined && (typeof input.id !== "string" || input.id.trim().length === 0)) {
    throw new Error("File id must be a non-empty string.");
  }
  await assertProjectBelongsToOrganization(client, input.organizationId, input.projectId);
  try {
    const result = await client.query<ProjectFileRow>(
      input.id === undefined
        ? `INSERT INTO project_files(organization_id, project_id, path, object_key, content_sha256, size_bytes)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING ${PROJECT_FILE_COLUMNS}`
        : `INSERT INTO project_files(id, organization_id, project_id, path, object_key, content_sha256, size_bytes)
           VALUES ($7, $1, $2, $3, $4, $5, $6)
           RETURNING ${PROJECT_FILE_COLUMNS}`,
      [
        input.organizationId,
        input.projectId,
        metadata.path,
        metadata.objectKey,
        metadata.contentSha256,
        metadata.sizeBytes,
        ...(input.id === undefined ? [] : [input.id]),
      ],
    );
    return mapProjectFile(result.rows[0]);
  } catch (error) {
    translateWriteError(error);
  }
}

export async function getProjectFileUsage(
  client: PoolClient,
  input: { organizationId: string; projectId: string },
): Promise<{ fileCount: number; totalBytes: number }> {
  await assertProjectBelongsToOrganization(client, input.organizationId, input.projectId);
  const result = await client.query<{ file_count: string | number; total_bytes: string | number }>(
    `SELECT COUNT(*)::int AS file_count, COALESCE(SUM(size_bytes), 0)::text AS total_bytes
     FROM project_files
     WHERE organization_id = $1 AND project_id = $2`,
    [input.organizationId, input.projectId],
  );
  const row = result.rows[0];
  const fileCount = typeof row.file_count === "number" ? row.file_count : Number(row.file_count);
  const totalBytes = typeof row.total_bytes === "number" ? row.total_bytes : Number(row.total_bytes);
  if (!Number.isSafeInteger(fileCount) || !Number.isSafeInteger(totalBytes)) {
    throw new Error("Stored project file usage is outside the supported range.");
  }
  return { fileCount, totalBytes };
}

export async function replaceProjectFileContent(
  client: PoolClient,
  input: {
    organizationId: string;
    projectId: string;
    fileId: string;
    objectKey: string;
    contentSha256: string;
    sizeBytes: number;
    expectedSha256?: string;
  },
): Promise<ProjectFileRecord> {
  if (typeof input.fileId !== "string" || input.fileId.trim().length === 0) {
    throw new Error("File id must be a non-empty string.");
  }
  const metadata = validateUpdateProjectFileMetadata({
    objectKey: input.objectKey,
    contentSha256: input.contentSha256,
    sizeBytes: input.sizeBytes,
  });
  if (input.expectedSha256 !== undefined) {
    try {
      validateUpdateProjectFileMetadata({ contentSha256: input.expectedSha256 });
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : "Expected content SHA-256 is invalid.");
    }
  }
  await assertProjectBelongsToOrganization(client, input.organizationId, input.projectId);
  const existing = await client.query<ProjectFileRow>(
    `SELECT ${PROJECT_FILE_COLUMNS} FROM project_files
     WHERE organization_id = $1 AND project_id = $2 AND id = $3
     FOR UPDATE`,
    [input.organizationId, input.projectId, input.fileId],
  );
  const row = existing.rows[0];
  if (!row) throw new Error("Project file not found.");
  if (input.expectedSha256 !== undefined && row.content_sha256 !== input.expectedSha256) {
    throw new Error("File has changed since it was loaded. Reload and try again.");
  }
  try {
    const result = await client.query<ProjectFileRow>(
      `UPDATE project_files
       SET object_key = $4, content_sha256 = $5, size_bytes = $6, updated_at = now()
       WHERE organization_id = $1 AND project_id = $2 AND id = $3
       RETURNING ${PROJECT_FILE_COLUMNS}`,
      [
        input.organizationId,
        input.projectId,
        input.fileId,
        metadata.objectKey,
        metadata.contentSha256,
        metadata.sizeBytes,
      ],
    );
    return mapProjectFile(result.rows[0]);
  } catch (error) {
    translateWriteError(error);
  }
}

export async function updateProjectFileMetadata(
  client: PoolClient,
  input: {
    organizationId: string;
    projectId: string;
    fileId: string;
    objectKey?: string;
    contentSha256?: string;
    sizeBytes?: number;
  },
): Promise<ProjectFileRecord> {
  if (typeof input.fileId !== "string" || input.fileId.trim().length === 0) {
    throw new Error("File id must be a non-empty string.");
  }
  const metadata = validateUpdateProjectFileMetadata({
    objectKey: input.objectKey,
    contentSha256: input.contentSha256,
    sizeBytes: input.sizeBytes,
  });
  await assertProjectBelongsToOrganization(client, input.organizationId, input.projectId);
  const assignments: string[] = [];
  const values: unknown[] = [input.organizationId, input.projectId, input.fileId];
  if (metadata.objectKey !== undefined) {
    values.push(metadata.objectKey);
    assignments.push(`object_key = $${values.length}`);
  }
  if (metadata.contentSha256 !== undefined) {
    values.push(metadata.contentSha256);
    assignments.push(`content_sha256 = $${values.length}`);
  }
  if (metadata.sizeBytes !== undefined) {
    values.push(metadata.sizeBytes);
    assignments.push(`size_bytes = $${values.length}`);
  }
  assignments.push("updated_at = now()");
  try {
    const result = await client.query<ProjectFileRow>(
      `UPDATE project_files
       SET ${assignments.join(", ")}
       WHERE organization_id = $1 AND project_id = $2 AND id = $3
       RETURNING ${PROJECT_FILE_COLUMNS}`,
      values,
    );
    const row = result.rows[0];
    if (!row) throw new Error("Project file not found.");
    return mapProjectFile(row);
  } catch (error) {
    translateWriteError(error);
  }
}

export async function deleteProjectFile(
  client: PoolClient,
  input: { organizationId: string; projectId: string; fileId?: string; path?: string },
): Promise<boolean> {
  const selector = resolveProjectFileSelector(input);
  await assertProjectBelongsToOrganization(client, input.organizationId, input.projectId);
  try {
    const result = await client.query(
      `DELETE FROM project_files
       WHERE organization_id = $1 AND project_id = $2 AND ${selector.column} = $3`,
      [input.organizationId, input.projectId, selector.value],
    );
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    translateWriteError(error);
  }
}
