# Changelog

## 2026-12-30 — Local PostgreSQL verification, draft hardening, tests and hardware check
- Verified local Docker Compose PostgreSQL 17 (`forge-ai-studio-postgres`) on `127.0.0.1:55432`: healthy container, migrations `0001`/`0002` applied, migration runner idempotent, `forge_app` non-superuser without `BYPASSRLS`, and RLS default visibility checked.
- Documented local Windows PostgreSQL 19 on port `5433`, local PostgreSQL 17 on `5432`, and pgAdmin 4 connection details for the Docker instance.
- Hardened local project drafts with delete/clear-all, 50-draft and 8,000-character caps, quota-specific errors, storage re-read before writes, UUID fallback, and disabled placeholder controls.
- Added 11 Vitest component tests alongside the 8 existing node tests; CI now runs lint, typecheck, test and build.
- Recorded measured hardware (Lenovo 12LN000BUS, i5-13420H, 16 GB RAM, 512 GB Samsung SSD, Windows 11 Pro) and VM capability: Hyper-V/VBS active, WSL2 Ubuntu exposes VMX and `/dev/kvm` with nested KVM enabled, but current WSL user lacks `kvm` group access.
- Removed the committed `docs/forge-ai-studio-docs-v1.2.zip` archive and aligned handoff docs.
- Fixed fresh-clone typecheck by typing `RootLayout` children with `ReactNode` instead of Next-generated `LayoutProps`; updated the universal AI handoff prompt with the current local database/hardware state and next priorities.
- Confirmed CI passes lint, typecheck, test and build on `main` (GitHub Actions run `52865885063`).

## 2026-12-30 — Platform foundation milestone
- Added PostgreSQL pool and transaction-local tenant context.
- Added versioned schema migration for internal users, provider identity mapping, organizations, memberships, projects, project-file metadata and audit events.
- Added tenant RLS policies and user-scoped membership discovery.
- Added project repository functions and owner/admin/member authorization matrix.
- Added provider-neutral identity adapter contract with fail-closed behavior pending provider approval.
- Added migration runner with advisory locking and SHA-256 migration checksums.
- Added automated authorization unit tests and updated handoff/roadmap documentation.
- Live PostgreSQL migration/RLS verification remains pending because no database endpoint is configured.
