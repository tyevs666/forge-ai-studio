import { z } from "zod";
export const organizationSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
});
export const manageableRoleSchema = z.enum(["admin", "member"]);
export type ManageableRole = z.infer<typeof manageableRoleSchema>;
