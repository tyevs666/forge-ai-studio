import "server-only";
import { createHash } from "node:crypto";
import { getDatabasePool } from "../db/pool";
import { consumeRateLimit, type RateLimitResult } from "../db/rate-limit-store";

export const LOGIN_EMAIL_LIMIT = { limit: 10, windowSeconds: 15 * 60 };
export const LOGIN_IP_LIMIT = { limit: 30, windowSeconds: 15 * 60 };
export const REGISTRATION_EMAIL_LIMIT = { limit: 3, windowSeconds: 60 * 60 };
export const REGISTRATION_IP_LIMIT = { limit: 5, windowSeconds: 60 * 60 };

export function hashRateLimitKey(scope: string, subject: string): string {
  const digest = createHash("sha256").update(subject.trim().toLowerCase()).digest("hex");
  return `${scope}:${digest}`;
}

export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

export async function enforceRateLimit(input: { key: string; limit: number; windowSeconds: number }): Promise<RateLimitResult> {
  return consumeRateLimit(getDatabasePool(), input);
}
