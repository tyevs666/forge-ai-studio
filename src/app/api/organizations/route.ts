import { organizationSchema } from "@/server/auth/organization-schema";
import { createOrganization, listOrganizationsForUser } from "@/server/organizations/membership-service";
import {
  authenticate,
  errorResponse,
  handleOrganizationError,
  jsonResponse,
  serializeOrganization,
  serializeUserOrganization,
} from "./_lib/http";

export async function GET(request: Request) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const organizations = await listOrganizationsForUser(principal.userId);
    return jsonResponse({ organizations: organizations.map(serializeUserOrganization) });
  } catch (error) {
    return handleOrganizationError(error);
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
    const parsed = organizationSchema.safeParse(body);
    if (!parsed.success) return errorResponse(400, "Invalid request.");

    const organization = await createOrganization({
      userId: principal.userId,
      name: parsed.data.name,
      slug: parsed.data.slug,
    });
    return jsonResponse({ organization: serializeOrganization(organization) }, 201);
  } catch (error) {
    return handleOrganizationError(error);
  }
}
