# Changelog

## 2026-12-30 — Platform foundation milestone
- Added PostgreSQL pool and transaction-local tenant context.
- Added versioned schema migration for internal users, provider identity mapping, organizations, memberships, projects, project-file metadata and audit events.
- Added tenant RLS policies and user-scoped membership discovery.
- Added project repository functions and owner/admin/member authorization matrix.
- Added provider-neutral identity adapter contract with fail-closed behavior pending provider approval.
- Added migration runner with advisory locking and SHA-256 migration checksums.
- Added automated authorization unit tests and updated handoff/roadmap documentation.
- Live PostgreSQL migration/RLS verification remains pending because no database endpoint is configured.
