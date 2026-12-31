import { z } from "zod";
import { organizationSchema } from "@/server/auth/organization-schema";
import {
  deleteOrganization,
  getOrganization,
  updateOrganization,
} from "@/server/organizations/membership-service";
import {
  authenticate,
  errorResponse,
  handleOrganizationError,
  jsonResponse,
  serializeOrganization,
} from "../_lib/http";

type OrganizationRouteContext = { params: Promise<{ organizationId: string }> };

const organizationParamsSchema = z.object({ organizationId: z.uuid() });

export async function GET(request: Request, context: OrganizationRouteContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = organizationParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    const organization = await getOrganization({
      organizationId: params.data.organizationId,
      actorUserId: principal.userId,
    });
    if (!organization) return errorResponse(404, "Organization not found.");
    return jsonResponse({ organization: serializeOrganization(organization) });
  } catch (error) {
    return handleOrganizationError(error);
  }
}

export async function PATCH(request: Request, context: OrganizationRouteContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = organizationParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "Invalid request.");
    }
    const parsed = organizationSchema.safeParse(body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const organization = await updateOrganization({
      organizationId: params.data.organizationId,
      actorUserId: principal.userId,
      name: parsed.data.name,
      slug: parsed.data.slug,
    });
    return jsonResponse({ organization: serializeOrganization(organization) });
  } catch (error) {
    return handleOrganizationError(error);
  }
}

export async function DELETE(request: Request, context: OrganizationRouteContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = organizationParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    const deleted = await deleteOrganization({
      organizationId: params.data.organizationId,
      actorUserId: principal.userId,
    });
    if (!deleted) return errorResponse(404, "Organization not found.");
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleOrganizationError(error);
  }
}
