import type { Pool, PoolClient } from "pg";

export type RateLimitResult = { allowed: boolean; remaining: number; retryAfterSeconds: number };

type Queryable = Pool | PoolClient;

export async function consumeRateLimit(
  db: Queryable,
  input: { key: string; limit: number; windowSeconds: number },
): Promise<RateLimitResult> {
  if (!input.key || input.limit < 1 || input.windowSeconds < 1) {
    throw new Error("Invalid rate limit configuration.");
  }
  const result = await db.query<{ attempts: number; window_start: Date }>(
    `INSERT INTO auth_rate_limits(key, window_start, attempts)
     VALUES ($1, now(), 1)
     ON CONFLICT (key) DO UPDATE SET
       attempts = CASE
         WHEN auth_rate_limits.window_start <= now() - make_interval(secs => $2) THEN 1
         ELSE auth_rate_limits.attempts + 1
       END,
       window_start = CASE
         WHEN auth_rate_limits.window_start <= now() - make_interval(secs => $2) THEN now()
         ELSE auth_rate_limits.window_start
       END
     RETURNING attempts, window_start`,
    [input.key, input.windowSeconds],
  );
  const row = result.rows[0];
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((row.window_start.getTime() + input.windowSeconds * 1000 - Date.now()) / 1000),
  );
  return {
    allowed: row.attempts <= input.limit,
    remaining: Math.max(0, input.limit - row.attempts),
    retryAfterSeconds: row.attempts <= input.limit ? 0 : retryAfterSeconds,
  };
}

export async function deleteExpiredAuthRecords(db: Queryable): Promise<{ sessionsDeleted: number; rateLimitsDeleted: number }> {
  const sessions = await db.query(
    "DELETE FROM auth_sessions WHERE expires_at <= now() OR revoked_at IS NOT NULL",
  );
  const rateLimits = await db.query(
    "DELETE FROM auth_rate_limits WHERE window_start < now() - interval '1 day'",
  );
  return {
    sessionsDeleted: sessions.rowCount ?? 0,
    rateLimitsDeleted: rateLimits.rowCount ?? 0,
  };
}
