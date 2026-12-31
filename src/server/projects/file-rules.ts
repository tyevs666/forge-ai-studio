export const PROJECT_FILE_PATH_MAX_LENGTH = 1024;
export const PROJECT_FILE_OBJECT_KEY_MAX_LENGTH = 1024;
export const PROJECT_FILE_SHA256_PATTERN = /^[a-f0-9]{64}$/;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;

export type ProjectFileRecord = {
  id: string;
  organizationId: string;
  projectId: string;
  path: string;
  objectKey: string;
  contentSha256: string;
  sizeBytes: number;
  createdAt: Date;
  updatedAt: Date;
};

export type ProjectFileMetadata = {
  objectKey: string;
  contentSha256: string;
  sizeBytes: number;
};

export type CreateProjectFileMetadata = ProjectFileMetadata & {
  path: string;
};

export type UpdateProjectFileMetadata = Partial<ProjectFileMetadata>;

function characterLength(value: string): number {
  return Array.from(value).length;
}

/**
 * Validates a project-relative file path. Mirrors the `project_files.path` database constraint
 * and additionally rejects non-canonical paths (empty segments, trailing slash, backslashes).
 */
export function validateProjectFilePath(value: unknown): string {
  if (typeof value !== "string") throw new Error("File path must be a string.");
  const length = characterLength(value);
  if (length < 1 || length > PROJECT_FILE_PATH_MAX_LENGTH) {
    throw new Error(`File path must contain between 1 and ${PROJECT_FILE_PATH_MAX_LENGTH} characters.`);
  }
  if (value.startsWith("/")) throw new Error("File path must be relative and must not start with '/'.");
  if (value.endsWith("/")) throw new Error("File path must not end with '/'.");
  if (CONTROL_CHARACTER_PATTERN.test(value) || value.includes("\\")) {
    throw new Error("File path contains unsupported characters.");
  }
  if (value.trim().length === 0) throw new Error("File path must not be blank.");
  const segments = value.split("/");
  if (segments.some((segment) => segment.length === 0)) {
    throw new Error("File path must not contain empty segments.");
  }
  if (segments.some((segment) => segment === "..")) {
    throw new Error("File path must not contain '..' segments.");
  }
  if (segments.some((segment) => segment === ".")) {
    throw new Error("File path must not contain '.' segments.");
  }
  return value;
}

export function isValidProjectFilePath(value: unknown): boolean {
  try {
    validateProjectFilePath(value);
    return true;
  } catch {
    return false;
  }
}

export function validateContentSha256(value: unknown): string {
  if (typeof value !== "string" || !PROJECT_FILE_SHA256_PATTERN.test(value)) {
    throw new Error("Content SHA-256 must be 64 lowercase hexadecimal characters.");
  }
  return value;
}

export function isValidContentSha256(value: unknown): boolean {
  return typeof value === "string" && PROJECT_FILE_SHA256_PATTERN.test(value);
}

export function validateSizeBytes(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error("File size must be a non-negative integer.");
  }
  return value;
}

export function isValidSizeBytes(value: unknown): boolean {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function validateObjectKey(value: unknown): string {
  if (typeof value !== "string") throw new Error("Object key must be a string.");
  const length = characterLength(value);
  if (length < 1 || length > PROJECT_FILE_OBJECT_KEY_MAX_LENGTH) {
    throw new Error(`Object key must contain between 1 and ${PROJECT_FILE_OBJECT_KEY_MAX_LENGTH} characters.`);
  }
  if (value.trim().length === 0) throw new Error("Object key must not be blank.");
  if (CONTROL_CHARACTER_PATTERN.test(value)) throw new Error("Object key contains unsupported characters.");
  if (value !== value.trim()) throw new Error("Object key must not have leading or trailing whitespace.");
  return value;
}

export function isValidObjectKey(value: unknown): boolean {
  try {
    validateObjectKey(value);
    return true;
  } catch {
    return false;
  }
}

export function validateCreateProjectFileMetadata(input: {
  path: unknown;
  objectKey: unknown;
  contentSha256: unknown;
  sizeBytes: unknown;
}): CreateProjectFileMetadata {
  if (typeof input !== "object" || input === null) throw new Error("Project file metadata is required.");
  return {
    path: validateProjectFilePath(input.path),
    objectKey: validateObjectKey(input.objectKey),
    contentSha256: validateContentSha256(input.contentSha256),
    sizeBytes: validateSizeBytes(input.sizeBytes),
  };
}

export function validateUpdateProjectFileMetadata(input: {
  objectKey?: unknown;
  contentSha256?: unknown;
  sizeBytes?: unknown;
}): UpdateProjectFileMetadata {
  if (typeof input !== "object" || input === null) throw new Error("Project file metadata is required.");
  const metadata: UpdateProjectFileMetadata = {};
  if (input.objectKey !== undefined) metadata.objectKey = validateObjectKey(input.objectKey);
  if (input.contentSha256 !== undefined) metadata.contentSha256 = validateContentSha256(input.contentSha256);
  if (input.sizeBytes !== undefined) metadata.sizeBytes = validateSizeBytes(input.sizeBytes);
  if (Object.keys(metadata).length === 0) {
    throw new Error("At least one project file metadata field is required.");
  }
  return metadata;
}
