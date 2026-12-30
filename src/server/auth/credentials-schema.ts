import { z } from "zod";
export const credentialsSchema=z.object({
  email:z.string().trim().email().max(254).transform(v=>v.toLowerCase()),
  password:z.string().min(12).max(72).refine(v=>Buffer.byteLength(v,"utf8")<=72),
});
export const registrationSchema=credentialsSchema.extend({displayName:z.string().trim().min(1).max(120)});
