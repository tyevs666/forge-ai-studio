# Database Schema — Initial Implemented Foundation

PostgreSQL is the source of truth. The first versioned migration is `migrations/0001_identity_tenancy_projects.sql`. Apply it with `npm run db:migrate` after configuring `DATABASE_URL`.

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

## Current limitations
No PostgreSQL server is configured in the repository environment, so migration execution and live RLS behavior have not yet been verified. No identity provider is wired. Project repository functions are server-side foundations and are not exposed through public API routes until authentication and permission checks are complete.
