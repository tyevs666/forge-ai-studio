import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { randomUUID } from "node:crypto";
import { compare } from "bcryptjs";
import { getDatabasePool } from "@/server/db/pool";
import { credentialsSchema } from "@/server/auth/credentials-schema";
import { clientIpFromHeaders, enforceRateLimit, hashRateLimitKey, LOGIN_EMAIL_LIMIT, LOGIN_IP_LIMIT } from "@/server/auth/rate-limit";

const DUMMY_PASSWORD_HASH = "$2b$12$NXUg9wA7E97l6P6ENchLeO1adr.6gljsH0UoDFijmWGuXWWoeacWS";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET, trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [Credentials({
    name: "Email and password",
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(raw, request) {
      const parsed = credentialsSchema.safeParse(raw);
      if (!parsed.success) return null;
      const ip = clientIpFromHeaders(request.headers);
      const [emailLimit, ipLimit] = await Promise.all([
        enforceRateLimit({ key: hashRateLimitKey("login-email", parsed.data.email), ...LOGIN_EMAIL_LIMIT }),
        enforceRateLimit({ key: hashRateLimitKey("login-ip", ip), ...LOGIN_IP_LIMIT }),
      ]);
      if (!emailLimit.allowed || !ipLimit.allowed) return null;
      const result = await getDatabasePool().query<{id:string;email:string;display_name:string|null;password_hash:string|null}>(
        "SELECT id,email,display_name,password_hash FROM users WHERE lower(email)=$1 AND status='active' LIMIT 1",
        [parsed.data.email],
      );
      const row = result.rows[0];
      const passwordMatches = await compare(parsed.data.password, row?.password_hash ?? DUMMY_PASSWORD_HASH);
      if (!row?.password_hash || !passwordMatches) return null;
      const sessionId = randomUUID();
      await getDatabasePool().query("INSERT INTO auth_sessions(id,user_id,expires_at) VALUES($1,$2,now()+interval '30 days')",[sessionId,row.id]);
      return { id:row.id,email:row.email,name:row.display_name,sessionId };
    },
  })],
  callbacks: {
    async jwt({token,user}) {
      if (user) { token.sub=user.id; token.sessionId="sessionId" in user && typeof user.sessionId==="string" ? user.sessionId : undefined; }
      if (!token.sub || !token.sessionId) { delete token.sub; delete token.sessionId; return token; }
      const active=await getDatabasePool().query("SELECT s.id FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.user_id=$2 AND s.revoked_at IS NULL AND s.expires_at>now() AND u.status='active' LIMIT 1",[token.sessionId,token.sub]);
      if (active.rowCount===0) { delete token.sub; delete token.sessionId; }
      return token;
    },
    async session({session,token}) {
      if (session.user && token.sub && token.sessionId) { session.user.id=token.sub; session.user.sessionId=token.sessionId; }
      return session;
    },
  },
  events: {
    async signOut(message) {
      const token="token" in message ? message.token : undefined;
      if (token?.sessionId) await getDatabasePool().query("UPDATE auth_sessions SET revoked_at=now() WHERE id=$1 AND revoked_at IS NULL",[token.sessionId]);
    },
  },
});
