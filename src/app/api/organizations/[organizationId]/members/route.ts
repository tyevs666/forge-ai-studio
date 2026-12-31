import { z } from "zod";
import { manageableRoleSchema } from "@/server/auth/organization-schema";
import {
  addOrganizationMemberByEmail,
  listOrganizationMembers,
} from "@/server/organizations/membership-service";
import {
  authenticate,
  errorResponse,
  handleOrganizationError,
  jsonResponse,
  serializeMember,
} from "../../_lib/http";

type OrganizationMembersContext = { params: Promise<{ organizationId: string }> };

const organizationParamsSchema = z.object({ organizationId: z.uuid() });
const addMemberRequestSchema = z.object({
  email: z.email(),
  role: manageableRoleSchema,
});

export async function GET(request: Request, context: OrganizationMembersContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = organizationParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    const members = await listOrganizationMembers(params.data.organizationId, principal.userId);
    return jsonResponse({ members: members.map(serializeMember) });
  } catch (error) {
    return handleOrganizationError(error);
  }
}

export async function POST(request: Request, context: OrganizationMembersContext) {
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
    const parsed = addMemberRequestSchema.safeParse(body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const member = await addOrganizationMemberByEmail({
      organizationId: params.data.organizationId,
      actorUserId: principal.userId,
      email: parsed.data.email,
      role: parsed.data.role,
    });
    return jsonResponse({ member: serializeMember(member) }, 201);
  } catch (error) {
    return handleOrganizationError(error);
  }
}
