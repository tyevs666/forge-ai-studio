# Forge AI Studio

An all-in-one AI development platform for professional developers and nontechnical creators.

## Current architecture
- Next.js, React and TypeScript modular monolith.
- Self-hosted PostgreSQL with versioned migrations and row-level security.
- Auth.js credentials authentication with bcrypt password hashing and revocable sessions.
- Internal user IDs remain canonical; organization membership and tenant authorization are enforced server-side.
- Rust host manager and Firecracker microVMs on Linux/KVM are planned; Windows remains the operator workstation.

## Getting started
1. Install Node.js and Docker Desktop with Compose support.
2. Run `npm ci`.
3. Copy `.env.example` to `.env` and replace all placeholders with strong, distinct secrets.
4. Generate `AUTH_SECRET` using `npx auth secret`.
5. Start PostgreSQL with `docker compose up -d`.
6. Apply schema migrations with `npm run db:migrate`.
7. Start Forge with `npm run dev`.
8. Create an account at `/register`, then sign in at `/login`.

The compose configuration binds PostgreSQL to localhost on host port **55432** (container port 5432). The non-default host port avoids a Windows port reservation conflict on 5432. It creates a dedicated non-superuser runtime role. Migrations use a separate owner connection. Never use the migration credentials for application traffic.

## Validation
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`

## Documentation
See `docs/PROJECT_OVERVIEW.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/IDENTITY_TENANCY_REQUIREMENTS.md`, `docs/DATABASE_SCHEMA.md`, `docs/roadmap/` and `docs/handoff/`.
