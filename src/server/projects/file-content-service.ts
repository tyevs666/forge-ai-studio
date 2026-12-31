import "server-only";
import path from "node:path";
import { withAuthorizedTenantTransaction } from "../auth/tenant-authorization";
import { createLocalObjectStorage } from "../storage/local-object-storage";
import type { ObjectStorage } from "../storage/object-storage";
import {
  createTextProjectFile as createTextFile,
  deleteProjectFileWithContent as deleteFileWithContent,
  readProjectFileContent as readFileContent,
  updateProjectFileContent as updateFileContent,
  type ProjectFileWithContent,
} from "./file-content-ops";
import type { ProjectFileRecord } from "./file-rules";

export type { ProjectFileWithContent } from "./file-content-ops";

let defaultStorage: ObjectStorage | null = null;

function getObjectStorage(): ObjectStorage {
  if (!defaultStorage) {
    const root = process.env.OBJECT_STORAGE_DIR?.trim() || path.join(process.cwd(), ".data", "object-storage");
    defaultStorage = createLocalObjectStorage(root);
  }
  return defaultStorage;
}

export async function readProjectFileContent(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  fileId: string;
}): Promise<ProjectFileWithContent | null> {
  return readFileContent(
    { runTenantTransaction: withAuthorizedTenantTransaction, storage: getObjectStorage() },
    input,
  );
}

export async function createTextProjectFile(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  path: string;
  content: string;
}): Promise<ProjectFileRecord> {
  return createTextFile(
    { runTenantTransaction: withAuthorizedTenantTransaction, storage: getObjectStorage() },
    input,
  );
}

export async function updateProjectFileContent(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  fileId: string;
  content: string;
  expectedSha256?: string;
}): Promise<ProjectFileRecord | null> {
  return updateFileContent(
    { runTenantTransaction: withAuthorizedTenantTransaction, storage: getObjectStorage() },
    input,
  );
}

export async function deleteProjectFileWithContent(input: {
  organizationId: string;
  actorUserId: string;
  projectId: string;
  fileId: string;
}): Promise<boolean> {
  return deleteFileWithContent(
    { runTenantTransaction: withAuthorizedTenantTransaction, storage: getObjectStorage() },
    input,
  );
}
