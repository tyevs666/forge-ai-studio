# Current State

Last updated: 2026-12-31
Stage: Next.js prototype with hardened device-local drafts, Auth.js/PostgreSQL identity foundation, enforced tenant authorization, organization/project/file-content APIs, and a working Code Studio editor/explorer backed by local object storage.
Repository: https://github.com/tyevs777/forge-ai-studio (main)

## Confirmed requirements
All-in-one AI Development Studio for professional developers and nontechnical creators; production SaaS ambition; self-operated Firecracker microVMs; Windows operator workstation; one Linux/KVM host initially; portable docs and repository as canonical project memory.

## Workstation inventory and VM capability
Measured 2026-12-30: Lenovo 12LN000BUS; Intel 13th Gen Core i5-13420H (8 cores/12 logical processors); 16,805,761,024 bytes RAM (~16 GB); Samsung MZALQ512HBLU-00BL2 512 GB SSD; C: 510,859,931,648 bytes total (~476 GiB), 214,677,684,224 bytes free (~200 GiB); Windows 11 Pro 10.0.26300 (64-bit), UEFI firmware M4YKT1FA. At check time only ~2.1 GiB host RAM was free while Docker Desktop was running.

VM capability: `HypervisorPresent=True`; Hyper-V, HypervisorPlatform, VirtualMachinePlatform and WSL optional features are enabled; VBS is running. Direct `Win32_Processor` virtualization fields report False because the active Hyper-V/VBS hypervisor masks them (`systeminfo`: "A hypervisor has been detected"). WSL 3.0.5 (kernel 6.18.58.1-microsoft-standard-WSL2) has Ubuntu on WSL2 (stopped) and docker-desktop running. Inside WSL2 Ubuntu, `/dev/kvm` exists (root:kvm, 660), `/proc/cpuinfo` exposes `vmx`, `kvm`/`kvm_intel` are loaded with `nested=Y`, and defaults expose 12 vCPUs and ~7.7 GiB RAM with no `~/.wslconfig`. The WSL user `tyler` is not in the `kvm` group, so `/dev/kvm` read/write failed permission checks; Firecracker is not installed. WSL2 nested KVM is an early validation path, not a production-like host; the standalone Linux host path is still undecided.

## Local database verification
- `docker-compose.yml` runs `forge-ai-studio-postgres` (`postgres:17-alpine`) with a named volume, healthcheck, loopback port `55432->5432`, migration owner `forge_migrator`, and non-superuser runtime role `forge_app` created by `docker/postgres/init/01-create-runtime-role.sh`.
- Verified 2026-12-31: container healthy; migrations `0001` through `0005` applied; `npm run db:migrate` reports all as `SKIP`; `forge_app` connects over TCP with `rolsuper=f` and `rolbypassrls=f`; `organizations` returns 0 rows for `forge_app` without tenant context as expected under RLS (migration `0005` allows user-scoped reads only for organizations where `app.current_user_id` has an active membership).
- Local Windows PostgreSQL 19 service is installed and listens on `5433` (local PostgreSQL 17 listens on `5432`); the repository does not use either by default. pgAdmin 4 is installed at `C:\Program Files\pgAdmin 4`; connection guidance is in `README.md`.

## Architecture direction
Next.js/React/TypeScript modular monolith; PostgreSQL; optional Redis; provider-neutral identity adapter; Rust host manager/guest agent; Firecracker jailer. Windows is the operator workstation, not the native Firecracker host. Durable project source stays outside disposable VM disks.

## Implemented and locally verified
- Next.js application shell and device-local project draft flow hardened with delete/clear-all, 50-draft and 8,000-character caps, quota-specific errors, storage re-read before writes, UUID fallback, and disabled placeholder controls.
- Automated checks: `npm run lint`, `npm run typecheck` (works on a fresh clone without generated `.next/types`), `npm test` (30 Node authorization/authentication/schema/file-content/storage tests plus 14 Vitest component tests), `npm run test:integration` (29 DB tests against `forge_app`), `npm run db:cleanup-auth`, and `npm run build` pass locally; CI run 52865885063 passed lint, typecheck, test and build on `cf8f9d8` (CI workflow also provisions PostgreSQL 17 and runs role setup, migrations and integration tests; remote run pending).
- PostgreSQL dependency and typed pool foundation; versioned identity/tenancy/project schema (`0001`–`0005`); RLS policies; transaction-local tenant context; project repository functions.
- Tenant authorization wrapper (`authorizeOrganizationAction`, `withAuthorizedTenantTransaction`) enforces active membership and role permissions inside the same transaction as tenant data access; project repository, membership service and file-content operations use it.
- Organization lifecycle APIs: `/api/organizations` (list/create), `/api/organizations/[organizationId]` (GET/PATCH/DELETE), members list/add-by-email/role-change/remove, and ownership transfer; membership service keeps per-organization row locking and deferred last-owner guard; invitation tokens/pending invites are not implemented (existing active users are added by email).
- Authenticated project CRUD HTTP API (`/api/projects`, `/api/projects/[projectId]`) backed by `project-store.ts`/`repository.ts`.
- Code Studio: `/studio` UI (shared `AppShell` with Workspace/Code Studio nav, organization/project onboarding, file explorer, text editor, dirty/save state, conflict and quota error display, create/delete) wired to file-content APIs (`/api/projects/[projectId]/files`, `/api/projects/[projectId]/files/[fileId]`). Text files only (UTF-8, 512 KiB/file, 8 MiB/project, 200 files/project) with `expectedSha256` conflict detection, SHA-256 integrity verification, `audit_logs` entries and tenant/project/file-scoped content-addressed object keys. Local `ObjectStorage` adapter writes under `OBJECT_STORAGE_DIR` (default `.data/object-storage`, gitignored).
- Auth.js credentials provider, register/login/logout routes, bcrypt hashing, DB-backed session validation/revocation, per-email/per-IP rate limiting on login and registration, and expired-session/rate-limit cleanup (`db:cleanup-auth`) exist in source.
- Migration runner with advisory lock and checksum verification (CRLF normalized to LF for Windows checkouts), verified against the local Docker PostgreSQL instance; `db:ensure-runtime-role` idempotently creates/grants `forge_app` for CI and existing volumes.
- The committed `docs/forge-ai-studio-docs-v1.2.zip` archive was removed.

## Not yet implemented or verified
No automated end-to-end browser auth test against the live database; HTTP API routes (organizations, projects, file content) lack live route-level tests; membership management/ownership transfer have APIs but no browser UI, and invitation tokens/pending invites/self-leave are not implemented. Code Studio terminal broker, preview proxy, Git integration, debugging, and sandbox host/Rust host manager are not implemented (blocked by the sandbox track); file content is text-only and object-storage blobs orphaned by project/organization deletion are not yet garbage-collected. No AI core gateway/streaming/project-context/metering, standalone Linux host setup, or Firecracker VM boot. Identity provider choice and detailed session/recovery/MFA/retention policies remain open.

## Blockers
- Product decision: approve identity provider and sign-in/recovery/MFA/session policies; decide Code Studio permission mapping for sandbox actions.
- Sandbox prerequisites: add the WSL user to the `kvm` group and restart WSL to prove `/dev/kvm` read/write access; choose a standalone Linux/KVM host path after backup/storage review; install/pin Firecracker; then implement S1–S3 before terminal/preview/Git (IDE-002/IDE-003).
- Infrastructure: schedule `db:cleanup-auth`, add live HTTP/auth e2e tests, and add object-storage blob garbage collection for deleted projects/organizations.
