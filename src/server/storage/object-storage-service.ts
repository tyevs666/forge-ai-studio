import "server-only";
import path from "node:path";
import { createLocalObjectStorage } from "./local-object-storage";
import type { ObjectStorage } from "./object-storage";

let defaultStorage: ObjectStorage | null = null;

/** Lazily builds the configured local object storage adapter for server-side services. */
export function getObjectStorage(): ObjectStorage {
  if (!defaultStorage) {
    const root = process.env.OBJECT_STORAGE_DIR?.trim() || path.join(process.cwd(), ".data", "object-storage");
    defaultStorage = createLocalObjectStorage(root);
  }
  return defaultStorage;
}
