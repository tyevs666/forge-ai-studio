import { z } from "zod";
import { MAX_PROJECT_FILE_REQUEST_BYTES } from "@/server/projects/file-content-rules";
import { createTextProjectFile } from "@/server/projects/file-content-service";
import { listProjectFiles } from "@/server/projects/file-service";
import { authenticate, errorResponse, jsonResponse } from "../../_lib/http";
import {
  handleFileRouteError,
  readJsonBodyWithLimit,
  serializeProjectFile,
} from "../../_lib/files";

type ProjectFilesContext = { params: Promise<{ projectId: string }> };

const projectParamsSchema = z.object({ projectId: z.uuid() });
const organizationQuerySchema = z.object({ organizationId: z.uuid() });
const createFileRequestSchema = z.object({
  organizationId: z.uuid(),
  path: z.string(),
  content: z.string(),
});

function organizationIdFromQuery(request: Request): string | null {
  const url = new URL(request.url);
  const parsed = organizationQuerySchema.safeParse({
    organizationId: url.searchParams.get("organizationId") ?? undefined,
  });
  return parsed.success ? parsed.data.organizationId : null;
}

export async function GET(request: Request, context: ProjectFilesContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = projectParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");
    const organizationId = organizationIdFromQuery(request);
    if (!organizationId) return errorResponse(400, "Invalid request.");

    const files = await listProjectFiles({
      organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
    });
    return jsonResponse({ files: files.map(serializeProjectFile) });
  } catch (error) {
    return handleFileRouteError(error);
  }
}

export async function POST(request: Request, context: ProjectFilesContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = projectParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    const parsedBody = await readJsonBodyWithLimit(request, MAX_PROJECT_FILE_REQUEST_BYTES);
    if (!parsedBody.ok) return parsedBody.response;
    const parsed = createFileRequestSchema.safeParse(parsedBody.body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const file = await createTextProjectFile({
      organizationId: parsed.data.organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
      path: parsed.data.path,
      content: parsed.data.content,
    });
    return jsonResponse({ file: serializeProjectFile(file) }, 201);
  } catch (error) {
    return handleFileRouteError(error);
  }
}
