import { createHash } from "node:crypto";
import { PROJECT_FILE_SHA256_PATTERN, validateProjectFilePath } from "./file-rules";

export const MAX_PROJECT_FILE_BYTES = 512 * 1024;
export const MAX_PROJECT_TOTAL_BYTES = 8 * 1024 * 1024;
export const MAX_PROJECT_FILE_COUNT = 200;
/** Accommodates JSON escaping of a maximum-size file plus request metadata. */
export const MAX_PROJECT_FILE_REQUEST_BYTES = MAX_PROJECT_FILE_BYTES * 2 + 16 * 1024;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export class ProjectFileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectFileValidationError";
  }
}

export class ProjectFileQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectFileQuotaError";
  }
}

export class ProjectFileConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectFileConflictError";
  }
}

export class ProjectFileNotFoundError extends Error {
  constructor(message = "Project file not found.") {
    super(message);
    this.name = "ProjectFileNotFoundError";
  }
}

export function validateContentFilePath(value: unknown): string {
  try {
    return validateProjectFilePath(value);
  } catch (error) {
    throw new ProjectFileValidationError(error instanceof Error ? error.message : "Invalid file path.");
  }
}

export function validateProjectFileContent(value: unknown): string {
  if (typeof value !== "string") {
    throw new ProjectFileValidationError("File content must be a string.");
  }
  if (value.includes("\u0000")) {
    throw new ProjectFileValidationError("File content must be text and cannot contain NUL characters.");
  }
  const sizeBytes = Buffer.byteLength(value, "utf8");
  if (sizeBytes > MAX_PROJECT_FILE_BYTES) {
    throw new ProjectFileValidationError(`File content must not exceed ${MAX_PROJECT_FILE_BYTES} bytes.`);
  }
  return value;
}

export function contentByteLength(content: string): number {
  return Buffer.byteLength(content, "utf8");
}

export function sha256Hex(data: string | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

export function buildProjectFileObjectKey(input: {
  organizationId: string;
  projectId: string;
  fileId: string;
  sha256: string;
}): string {
  if (!UUID_PATTERN.test(input.organizationId)) throw new Error("Organization id is invalid.");
  if (!UUID_PATTERN.test(input.projectId)) throw new Error("Project id is invalid.");
  if (!UUID_PATTERN.test(input.fileId)) throw new Error("File id is invalid.");
  if (!PROJECT_FILE_SHA256_PATTERN.test(input.sha256)) throw new Error("Content SHA-256 is invalid.");
  return `org/${input.organizationId}/project/${input.projectId}/files/${input.fileId}/${input.sha256}`;
}
