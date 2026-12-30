# Database Schema — Initial Implemented Foundation

PostgreSQL is the source of truth. Versioned migrations are in `migrations/` (`0001_identity_tenancy_projects.sql` and `0002_local_auth_sessions.sql`). Apply them with `npm run db:migrate` after configuring `MIGRATION_DATABASE_URL` (and `DATABASE_URL` for the runtime pool).

## Tables
- `users`: internal identity principals; email uniqueness is case-insensitive.
- `identity_accounts`: provider + provider subject mapping to an internal user.
- `organizations`: tenant records.
- `organization_memberships`: owner/admin/member roles and invited/active/suspended states.
- `projects`: tenant-owned project metadata.
- `project_files`: tenant/project-scoped object keys, SHA-256 hashes and sizes; file bodies are not stored in PostgreSQL.
- `audit_logs`: append-oriented organization audit events.

## Tenant isolation
RLS is enabled and forced on organizations, memberships, projects, project_files and audit_logs. Policies read transaction-local settings:
- `app.current_user_id` allows the current user to discover only their own membership rows.
- `app.current_organization_id` scopes tenant records and tenant writes.

Use `findActiveMembership` to resolve membership after authenticating the internal user, then use `withTenantTransaction` for tenant data access. Both user and organization IDs must be derived from trusted server-side state.

The application database role must not be a superuser, table owner or have BYPASSRLS. Use a separate migration owner and a least-privileged runtime role. RLS is defense in depth and does not replace application authorization.

## Migrations
The migration runner serializes concurrent runs with a PostgreSQL advisory lock and records SHA-256 checksums. Applied migrations are immutable; create a new numbered migration for changes. Migrations are transactional.

## Local verification (2026-12-30)
- Docker Compose runs `postgres:17-alpine` as `forge-ai-studio-postgres` on `127.0.0.1:55432` with migration owner `forge_migrator` and runtime role `forge_app` created by `docker/postgres/init/01-create-runtime-role.sh`.
- Both migrations are applied; rerunning `npm run db:migrate` reports `SKIP` for each with checksum verification.
- `forge_app` connects over TCP and is not a superuser and has no `BYPASSRLS`; querying `organizations` without tenant context returns 0 rows.
- Local Windows PostgreSQL 19 (port `5433`) and pgAdmin 4 are installed separately; the repository database remains the Docker instance on `55432`.

## Current limitations
Database-backed RLS integration tests (including cross-tenant negative cases) and an automated end-to-end auth flow against the live database have not been added yet. Project repository functions are server-side foundations and are not exposed through public API routes until authentication and route-level permission checks are complete.
