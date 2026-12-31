import {
  ProjectFileConflictError,
  ProjectFileQuotaError,
  ProjectFileValidationError,
} from "@/server/projects/file-content-rules";
import type { ProjectFileRecord } from "@/server/projects/file-rules";
import { errorResponse } from "./http";

export function serializeProjectFile(file: ProjectFileRecord) {
  return {
    id: file.id,
    organizationId: file.organizationId,
    projectId: file.projectId,
    path: file.path,
    contentSha256: file.contentSha256,
    sizeBytes: file.sizeBytes,
    createdAt: file.createdAt.toISOString(),
    updatedAt: file.updatedAt.toISOString(),
  };
}

export function handleFileRouteError(error: unknown): Response {
  if (error instanceof ProjectFileValidationError) return errorResponse(400, error.message);
  if (error instanceof ProjectFileQuotaError) return errorResponse(413, error.message);
  if (error instanceof ProjectFileConflictError) return errorResponse(409, error.message);
  if (error instanceof Error) {
    if (error.message.startsWith("Forbidden")) return errorResponse(403, "Forbidden.");
    if (/already exists|already in use/i.test(error.message)) return errorResponse(409, error.message);
    if (/not found/i.test(error.message)) return errorResponse(404, error.message);
    if (/File content|File path|File id|Object key|Content SHA|File size|Project file metadata/i.test(error.message)) {
      return errorResponse(400, error.message);
    }
  }
  return errorResponse(500, "Internal server error.");
}

export async function readJsonBodyWithLimit(request: Request, maxBytes: number): Promise<
  | { ok: true; body: unknown }
  | { ok: false; response: Response }
> {
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    const declaredBytes = Number(declared);
    if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
      return { ok: false, response: errorResponse(413, "Request body is too large.") };
    }
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, response: errorResponse(400, "Invalid request.") };
  }
  if (Buffer.byteLength(text, "utf8") > maxBytes) {
    return { ok: false, response: errorResponse(413, "Request body is too large.") };
  }
  try {
    return { ok: true, body: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: errorResponse(400, "Invalid request.") };
  }
}
