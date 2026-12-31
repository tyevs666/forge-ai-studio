import { getAuthenticatedPrincipal, type AuthenticatedPrincipal } from "@/server/auth/provider";
import { ProjectValidationError, type ProjectRecord } from "@/server/projects/project-store";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE_HEADERS });
}

export function errorResponse(status: number, message: string): Response {
  return jsonResponse({ error: message }, status);
}

export async function authenticate(request: Request): Promise<AuthenticatedPrincipal | null> {
  return getAuthenticatedPrincipal(request);
}

export function serializeProject(project: ProjectRecord) {
  return {
    id: project.id,
    organizationId: project.organizationId,
    name: project.name,
    description: project.description,
    status: project.status,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export function handleRouteError(error: unknown): Response {
  if (error instanceof ProjectValidationError) {
    return errorResponse(400, error.message);
  }
  if (error instanceof Error && error.message.startsWith("Forbidden")) {
    return errorResponse(403, "Forbidden.");
  }
  return errorResponse(500, "Internal server error.");
}
