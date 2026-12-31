import { z } from "zod";
import { manageableRoleSchema } from "@/server/auth/organization-schema";
import {
  removeOrganizationMember,
  updateOrganizationMemberRole,
} from "@/server/organizations/membership-service";
import {
  authenticate,
  errorResponse,
  handleOrganizationError,
  jsonResponse,
} from "../../../_lib/http";

type OrganizationMemberContext = { params: Promise<{ organizationId: string; userId: string }> };

const memberParamsSchema = z.object({ organizationId: z.uuid(), userId: z.uuid() });
const updateMemberRequestSchema = z.object({ role: manageableRoleSchema });

export async function PATCH(request: Request, context: OrganizationMemberContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = memberParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "Invalid request.");
    }
    const parsed = updateMemberRequestSchema.safeParse(body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    await updateOrganizationMemberRole({
      organizationId: params.data.organizationId,
      actorUserId: principal.userId,
      userId: params.data.userId,
      role: parsed.data.role,
    });
    return jsonResponse({ ok: true });
  } catch (error) {
    return handleOrganizationError(error);
  }
}

export async function DELETE(request: Request, context: OrganizationMemberContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = memberParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    await removeOrganizationMember({
      organizationId: params.data.organizationId,
      actorUserId: principal.userId,
      userId: params.data.userId,
    });
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleOrganizationError(error);
  }
}
