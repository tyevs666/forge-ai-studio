import { z } from "zod";
import { AI_REQUEST_MAX_BYTES } from "@/server/ai/ai-rules";
import { streamProjectChat } from "@/server/ai/ai-service";
import { authenticate, errorResponse } from "../../../_lib/http";
import { handleAiRouteError } from "../../../_lib/ai";
import { readJsonBodyWithLimit } from "../../../_lib/files";

type ProjectAiChatContext = { params: Promise<{ projectId: string }> };

const projectParamsSchema = z.object({ projectId: z.uuid() });
const organizationBodySchema = z.object({ organizationId: z.uuid() });

export async function POST(request: Request, context: ProjectAiChatContext) {
  try {
    const principal = await authenticate(request);
    if (!principal) return errorResponse(401, "Unauthorized.");

    const params = projectParamsSchema.safeParse(await context.params);
    if (!params.success) return errorResponse(400, "Invalid request.");

    const parsedBody = await readJsonBodyWithLimit(request, AI_REQUEST_MAX_BYTES);
    if (!parsedBody.ok) return parsedBody.response;
    const organization = organizationBodySchema.safeParse(parsedBody.body);
    if (!organization.success) return errorResponse(400, "Invalid request.");

    const stream = await streamProjectChat({
      organizationId: organization.data.organizationId,
      actorUserId: principal.userId,
      projectId: params.data.projectId,
      request: parsedBody.body,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleAiRouteError(error);
  }
}
