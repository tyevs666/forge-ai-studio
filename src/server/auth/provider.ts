import "server-only";
import { getToken } from "next-auth/jwt";
import { getDatabasePool } from "../db/pool";

export type AuthenticatedPrincipal = { userId: string; sessionId: string };
export interface IdentityProviderAdapter {
  getPrincipalFromRequest(request: Request): Promise<AuthenticatedPrincipal | null>;
  revokeSession(sessionId: string): Promise<void>;
}

/** Decrypts the Auth.js cookie and independently confirms its revocation record. */
export async function getAuthenticatedPrincipal(request: Request): Promise<AuthenticatedPrincipal | null> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  const token = await getToken({ req: request, secret });
  const userId = token?.sub;
  const sessionId = typeof token?.sessionId === "string" ? token.sessionId : null;
  if (!userId || !sessionId) return null;

  const active = await getDatabasePool().query(
    "SELECT s.id FROM auth_sessions s JOIN users u ON u.id = s.user_id WHERE s.id = $1 AND s.user_id = $2 AND s.revoked_at IS NULL AND s.expires_at > now() AND u.status = 'active' LIMIT 1",
    [sessionId, userId],
  );
  return active.rowCount ? { userId, sessionId } : null;
}

export async function revokeSession(sessionId: string): Promise<void> {
  await getDatabasePool().query(
    "UPDATE auth_sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL",
    [sessionId],
  );
}

export const identityProvider: IdentityProviderAdapter = {
  getPrincipalFromRequest: getAuthenticatedPrincipal,
  revokeSession,
};
