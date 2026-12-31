import { z } from "zod";
import { MAX_PROJECT_FILE_REQUEST_BYTES } from "@/server/projects/file-content-rules";
import {
  deleteProjectFileWithContent,
  readProjectFileContent,
  updateProjectFileContent,
} from "@/server/projects/file-content-service";
import { authenticate, errorResponse, jsonResponse } from "../../../_lib/http";
import {
  handleFileRouteError,
  readJsonBodyWithLimit,
  serializeProjectFile,
} from "../../../_lib/files";

type ProjectFileContext = { params: Promise<{ projectId: string; fileId: string }> };

const fileParamsSchema = z.object({ projectId: z.uuid(), fileId: z.uuid() });
const organizationQuerySchema = z.object({ organizationId: z.uuid() });
const updateFileRequestSchema = z.object({
  organizationId: z.uuid(),
  content: z.string(),
  expectedSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/, "Expected content SHA-256 must be 64 lowercase hexadecimal characters.")
    .optional(),
});

function organizationIdFromQuery(request: Request): string | null {
  const url = new URL(request.url);
  const parsed = organizationQuerySchema.safeParse({
    organizationId: url.searchParams.get("organizationId") ?? undefined,
  });
  return parsed.success ? parsed.data.organizationId : null;
}

export async function GET(request: Request, context: ProjectFileContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = fileParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");
    const organizationId = organizationIdFromQuery(request);
    if (!organizationId) return errorResponse(400, "Invalid request.");

    const result = await readProjectFileContent({
      organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
      fileId: params.data.fileId,
    });
    if (!result) return errorResponse(404, "File not found.");
    return jsonResponse({ file: serializeProjectFile(result.file), content: result.content });
  } catch (error) {
    return handleFileRouteError(error);
  }
}

export async function PUT(request: Request, context: ProjectFileContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = fileParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    const parsedBody = await readJsonBodyWithLimit(request, MAX_PROJECT_FILE_REQUEST_BYTES);
    if (!parsedBody.ok) return parsedBody.response;
    const parsed = updateFileRequestSchema.safeParse(parsedBody.body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const file = await updateProjectFileContent({
      organizationId: parsed.data.organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
      fileId: params.data.fileId,
      content: parsed.data.content,
      expectedSha256: parsed.data.expectedSha256,
    });
    if (!file) return errorResponse(404, "File not found.");
    return jsonResponse({ file: serializeProjectFile(file) });
  } catch (error) {
    return handleFileRouteError(error);
  }
}

export async function DELETE(request: Request, context: ProjectFileContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = fileParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");
    const organizationId = organizationIdFromQuery(request);
    if (!organizationId) return errorResponse(400, "Invalid request.");

    const deleted = await deleteProjectFileWithContent({
      organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
      fileId: params.data.fileId,
    });
    if (!deleted) return errorResponse(404, "File not found.");
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleFileRouteError(error);
  }
}
