import type { Buffer } from "node:buffer";

export const OBJECT_STORAGE_KEY_MAX_LENGTH = 1024;
const OBJECT_STORAGE_KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

export interface ObjectStorage {
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
}

/** Storage keys are server-generated, relative, slash-separated and cannot escape the storage root. */
export function validateStorageKey(value: unknown): string {
  if (typeof value !== "string") throw new Error("Object storage key must be a string.");
  const length = Array.from(value).length;
  if (length < 1 || length > OBJECT_STORAGE_KEY_MAX_LENGTH) {
    throw new Error(`Object storage key must contain between 1 and ${OBJECT_STORAGE_KEY_MAX_LENGTH} characters.`);
  }
  if (value.startsWith("/") || value.includes("\\")) {
    throw new Error("Object storage key must be a relative slash-separated path.");
  }
  if (!OBJECT_STORAGE_KEY_PATTERN.test(value)) {
    throw new Error("Object storage key contains unsupported characters.");
  }
  const segments = value.split("/");
  if (segments.some((segment) => segment.length === 0 || segment === "." || segment === "..")) {
    throw new Error("Object storage key must not contain empty, '.' or '..' segments.");
  }
  return value;
}
