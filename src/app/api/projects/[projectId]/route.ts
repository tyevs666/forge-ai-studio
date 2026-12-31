import { z } from "zod";
import { deleteProject, getProject, updateProject } from "@/server/projects/repository";
import { updateProjectFieldsSchema } from "@/server/projects/project-store";
import { authenticate, errorResponse, handleRouteError, jsonResponse, serializeProject } from "../_lib/http";

type ProjectRouteContext = { params: Promise<{ projectId: string }> };

const projectParamsSchema = z.object({ projectId: z.uuid() });
const organizationQuerySchema = z.object({ organizationId: z.uuid() });

const updateProjectRequestSchema = updateProjectFieldsSchema
  .extend({ organizationId: z.uuid() })
  .refine((value) => value.name !== undefined || value.description !== undefined || value.status !== undefined, {
    message: "At least one project field must be provided.",
  });

function organizationIdFromQuery(request: Request): string | null {
  const url = new URL(request.url);
  const parsed = organizationQuerySchema.safeParse({
    organizationId: url.searchParams.get("organizationId") ?? undefined,
  });
  return parsed.success ? parsed.data.organizationId : null;
}

export async function GET(request: Request, context: ProjectRouteContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = projectParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");
    const organizationId = organizationIdFromQuery(request);
    if (!organizationId) return errorResponse(400, "Invalid request.");

    const project = await getProject({
      organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
    });
    if (!project) return errorResponse(404, "Project not found.");
    return jsonResponse({ project: serializeProject(project) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, context: ProjectRouteContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = projectParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "Invalid request.");
    }
    const parsed = updateProjectRequestSchema.safeParse(body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const project = await updateProject({
      organizationId: parsed.data.organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
      name: parsed.data.name,
      description: parsed.data.description,
      status: parsed.data.status,
    });
    if (!project) return errorResponse(404, "Project not found.");
    return jsonResponse({ project: serializeProject(project) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request, context: ProjectRouteContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = projectParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");
    const organizationId = organizationIdFromQuery(request);
    if (!organizationId) return errorResponse(400, "Invalid request.");

    const deleted = await deleteProject({
      organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
    });
    if (!deleted) return errorResponse(404, "Project not found.");
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleRouteError(error);
  }
}
