import { z } from "zod";
import { createProject, listProjects } from "@/server/projects/repository";
import { createProjectSchema } from "@/server/projects/project-store";
import { authenticate, errorResponse, handleRouteError, jsonResponse, serializeProject } from "./_lib/http";

const listProjectsQuerySchema = z.object({
  organizationId: z.uuid(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const createProjectRequestSchema = createProjectSchema.extend({
  organizationId: z.uuid(),
});

export async function GET(request: Request) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const url = new URL(request.url);
    const parsed = listProjectsQuerySchema.safeParse({
      organizationId: url.searchParams.get("organizationId") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
    });
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const projects = await listProjects(parsed.data.organizationId, principal.userId, parsed.data.limit ?? 50);
    return jsonResponse({ projects: projects.map(serializeProject) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "Invalid request.");
    }
    const parsed = createProjectRequestSchema.safeParse(body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const project = await createProject({
      organizationId: parsed.data.organizationId,
      actorUserId: principal.userId,
      name: parsed.data.name,
      description: parsed.data.description,
    });
    return jsonResponse({ project: serializeProject(project) }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
