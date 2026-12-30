# Known Issues and Open Questions

- Authentication provider roadmap, MFA, account recovery, organization lifecycle and session policy decisions remain open even though an initial Auth.js credentials foundation exists.
- No account/organization onboarding, invitations, membership management APIs or last-active-owner concurrency guard yet.
- Docker PostgreSQL is configured locally and migrations `0001`/`0002` apply, but database-backed RLS integration tests (including cross-tenant negative cases) and an end-to-end live auth test have not been added.
- Local Docker uses `postgres:17-alpine` on `127.0.0.1:55432` with `forge_migrator` (owner) and `forge_app` (least-privileged runtime role). Keep migration credentials out of application traffic.
- Local Windows PostgreSQL 17 and 19 services listen on `5432` and `5433`; the repository database is the Docker container on `55432`. Do not confuse them when connecting pgAdmin 4.
- RLS membership discovery relies on transaction-local internal user context set only after authentication.
- Project persistence functions are not exposed to public routes until route-level authorization is complete.
- Firmware VT-x is active through Hyper-V/VBS; direct `Win32_Processor` virtualization fields report False because the hypervisor is present, so use Hyper-V/WSL2 evidence rather than those fields for this machine.
- A standalone Linux host installation path has not been selected; WSL2 nested KVM is available for initial validation but is not the production-like host.
- WSL2 Ubuntu exposes `/dev/kvm` (root:kvm 660) with VMX, `kvm`/`kvm_intel` loaded and `nested=Y`, but the `tyler` user is not in the `kvm` group, so `/dev/kvm` read/write is currently denied.
- Workstation has 16 GB RAM; WSL2 defaults to ~7.7 GiB and 12 vCPUs, and host free memory was only ~2.1 GiB while Docker Desktop was running. Begin with one small VM after freeing memory and benchmark.
- Firecracker is not installed in WSL2 or elsewhere; Ubuntu/Firecracker/kernel compatibility must be pinned and verified.
- Network addressing/router capabilities are unknown; backup target and retention policy are undecided.
- Local project drafts are stored unencrypted in browser localStorage; they are device-local, persist independently of accounts, and are not organization-scoped.
- Automated coverage includes 8 node tests and 11 Vitest component tests; there are no database integration, RLS, API or end-to-end browser tests yet.
- Navigation entries other than Workspace and the project switcher/account/notification controls are disabled placeholders until their features exist.
