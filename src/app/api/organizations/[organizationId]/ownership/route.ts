import { z } from "zod";
import { transferOrganizationOwnership } from "@/server/organizations/membership-service";
import {
  authenticate,
  errorResponse,
  handleOrganizationError,
  jsonResponse,
} from "../../_lib/http";

type OwnershipRouteContext = { params: Promise<{ organizationId: string }> };

const ownershipParamsSchema = z.object({ organizationId: z.uuid() });
const transferOwnershipRequestSchema = z.object({ targetUserId: z.uuid() });

export async function POST(request: Request, context: OwnershipRouteContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = ownershipParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "Invalid request.");
    }
    const parsed = transferOwnershipRequestSchema.safeParse(body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const result = await transferOrganizationOwnership({
      organizationId: params.data.organizationId,
      actorUserId: principal.userId,
      targetUserId: parsed.data.targetUserId,
    });
    return jsonResponse(result);
  } catch (error) {
    return handleOrganizationError(error);
  }
}
