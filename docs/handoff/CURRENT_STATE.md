# Current State

Last updated: 2026-12-31
Stage: Next.js prototype with hardened device-local drafts, initial Auth.js/PostgreSQL identity foundation, enforced tenant authorization, and verified DB-backed RLS integration tests.
Repository: https://github.com/tyevs777/forge-ai-studio (main)

## Confirmed requirements
All-in-one AI Development Studio for professional developers and nontechnical creators; production SaaS ambition; self-operated Firecracker microVMs; Windows operator workstation; one Linux/KVM host initially; portable docs and repository as canonical project memory.

## Workstation inventory and VM capability
Measured 2026-12-30: Lenovo 12LN000BUS; Intel 13th Gen Core i5-13420H (8 cores/12 logical processors); 16,805,761,024 bytes RAM (~16 GB); Samsung MZALQ512HBLU-00BL2 512 GB SSD; C: 510,859,931,648 bytes total (~476 GiB), 214,677,684,224 bytes free (~200 GiB); Windows 11 Pro 10.0.26300 (64-bit), UEFI firmware M4YKT1FA. At check time only ~2.1 GiB host RAM was free while Docker Desktop was running.

VM capability: `HypervisorPresent=True`; Hyper-V, HypervisorPlatform, VirtualMachinePlatform and WSL optional features are enabled; VBS is running. Direct `Win32_Processor` virtualization fields report False because the active Hyper-V/VBS hypervisor masks them (`systeminfo`: "A hypervisor has been detected"). WSL 3.0.5 (kernel 6.18.58.1-microsoft-standard-WSL2) has Ubuntu on WSL2 (stopped) and docker-desktop running. Inside WSL2 Ubuntu, `/dev/kvm` exists (root:kvm, 660), `/proc/cpuinfo` exposes `vmx`, `kvm`/`kvm_intel` are loaded with `nested=Y`, and defaults expose 12 vCPUs and ~7.7 GiB RAM with no `~/.wslconfig`. The WSL user `tyler` is not in the `kvm` group, so `/dev/kvm` read/write failed permission checks; Firecracker is not installed. WSL2 nested KVM is an early validation path, not a production-like host; the standalone Linux host path is still undecided.

## Local database verification
- `docker-compose.yml` runs `forge-ai-studio-postgres` (`postgres:17-alpine`) with a named volume, healthcheck, loopback port `55432->5432`, migration owner `forge_migrator`, and non-superuser runtime role `forge_app` created by `docker/postgres/init/01-create-runtime-role.sh`.
- Verified 2026-12-31: container healthy; migrations `0001` through `0004` applied; `npm run db:migrate` reports all as `SKIP`; `forge_app` connects over TCP with `rolsuper=f` and `rolbypassrls=f`; `organizations` returns 0 rows for `forge_app` without tenant context as expected under RLS.
- Local Windows PostgreSQL 19 service is installed and listens on `5433` (local PostgreSQL 17 listens on `5432`); the repository does not use either by default. pgAdmin 4 is installed at `C:\Program Files\pgAdmin 4`; connection guidance is in `README.md`.

## Architecture direction
Next.js/React/TypeScript modular monolith; PostgreSQL; optional Redis; provider-neutral identity adapter; Rust host manager/guest agent; Firecracker jailer. Windows is the operator workstation, not the native Firecracker host. Durable project source stays outside disposable VM disks.

## Implemented and locally verified
- Next.js application shell and device-local project draft flow hardened with delete/clear-all, 50-draft and 8,000-character caps, quota-specific errors, storage re-read before writes, UUID fallback, and disabled placeholder controls.
- Automated checks: `npm run lint`, `npm run typecheck` (works on a fresh clone without generated `.next/types`), `npm test` (23 Node authorization/authentication/schema/project-file tests plus 11 Vitest component tests), `npm run test:integration` (21 DB tests against `forge_app`), `npm run db:cleanup-auth`, and `npm run build` pass locally; CI run 52865885063 passed lint, typecheck, test and build on `cf8f9d8` (CI workflow now also provisions PostgreSQL 17 and runs role setup, migrations and integration tests; remote run pending).
- PostgreSQL dependency and typed pool foundation; versioned identity/tenancy/project schema; RLS policies; transaction-local tenant context; project repository functions.
- Tenant authorization wrapper (`authorizeOrganizationAction`, `withAuthorizedTenantTransaction`) enforces active membership and role permissions inside the same transaction as tenant data access; project repository uses it.
- Organization membership service: create organization with first owner, list/add/update/remove non-owner members, and transactional ownership transfer with per-organization row locking; deferred DB trigger blocks removing/demoting the last active owner.
- Authenticated project CRUD HTTP API (`/api/projects`, `/api/projects/[projectId]`) backed by `project-store.ts`/`repository.ts`.
- Code Studio kickoff: `docs/studio/CODE_STUDIO.md` architecture, UI mockups in `docs/studio/mockups/`, and project-file metadata service (`file-rules`/`file-store`/`file-service`) over `project_files`.
- Auth.js credentials provider, register/login/logout routes, bcrypt hashing, DB-backed session validation/revocation, per-email/per-IP rate limiting on login and registration, and expired-session/rate-limit cleanup (`db:cleanup-auth`) exist in source.
- Migration runner with advisory lock and checksum verification (CRLF normalized to LF for Windows checkouts), verified against the local Docker PostgreSQL instance; `db:ensure-runtime-role` idempotently creates/grants `forge_app` for CI and existing volumes.
- The committed `docs/forge-ai-studio-docs-v1.2.zip` archive was removed.

## Not yet implemented or verified
No automated end-to-end browser auth test against the live database; no HTTP routes/UI for organization creation, invitations, membership management or ownership transfer; project API routes exist but lack end-to-end route tests and there is no Code Studio editor/file explorer UI, file-body/object storage I/O, terminal/preview broker, or sandbox; no AI generation, standalone Linux host setup, Firecracker VM boot, or Rust host manager. Identity provider choice and detailed session/recovery/MFA/retention policies remain open.

## Blockers
- Product decision: approve identity provider and sign-in/recovery/MFA/session policies.
- Infrastructure: add organization lifecycle APIs and auth hardening (rate limiting, session cleanup, live auth e2e test); Docker PostgreSQL is available locally for integration tests.
- Hardware: add the WSL user to the `kvm` group and restart WSL to prove `/dev/kvm` read/write access; choose a standalone Linux/KVM host path after backup/storage review.
