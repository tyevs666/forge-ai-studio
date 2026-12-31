# Next Steps

## Platform foundation
1. Resolve remaining identity provider, MFA, recovery, session and organization lifecycle policy decisions.
2. Verify register/login/logout end-to-end against the local Docker PostgreSQL instance and add an automated integration test.
3. Add HTTP routes/UI for organizations, membership management (including invitation flow) and ownership transfer using the membership service; wire project UI to `/api/projects`.
4. Start Code Studio UI (file explorer + editor) using the project-file metadata service; add object-storage body I/O; then terminal/preview broker only after sandbox prerequisites are proven.
5. Replace browser-only project drafts with organization-scoped server persistence after auth and authorization routes are complete.
6. Schedule `npm run db:cleanup-auth` (cron/host job) and document retention expectations.
7. Keep CI on `main` green; watch the next CI run for the new PostgreSQL service, runtime-role setup and integration-test steps (run 52865885063 passed lint, typecheck, test and build on `cf8f9d8`).

## Local database operations
- Docker PostgreSQL is running on `127.0.0.1:55432` (`forge-ai-studio-postgres`); confirm with `docker compose ps` and `npm run db:migrate`. For existing volumes missing the runtime role, run `npm run db:ensure-runtime-role`.
- Run DB integration tests with `npm run test:integration` (requires `.env` and the running Docker database).
- Run `npm run db:cleanup-auth` periodically (or before tests) to remove expired/revoked sessions and stale rate-limit rows.
- Local Windows PostgreSQL 19 (port 5433) and pgAdmin 4 are installed separately; pgAdmin connects to the Docker database using host `127.0.0.1`, port `55432`, database `forge_ai_studio`, and the `forge_app` or `forge_migrator` credentials from `.env`.

## Sandbox prerequisites
1. In WSL2 Ubuntu, add user `tyler` to the `kvm` group (`sudo usermod -aG kvm tyler`), restart WSL (`wsl --shutdown`), and verify `[ -r /dev/kvm ] && [ -w /dev/kvm ]`.
2. Close Docker Desktop and other memory consumers before VM tests; consider a `.wslconfig` memory cap suited to the 16 GB host.
3. Confirm backups/recovery media and review disk layout before OS or partition changes.
4. Choose the standalone Linux host path; prefer a separate physical drive or dedicated Linux host. WSL2 nested KVM is available for initial Firecracker validation but is not the production-like host.
5. Pin Firecracker, validate it, boot one minimal guest, and record RAM/CPU usage; then begin the Rust host-manager implementation.

Do not start public multi-tenant sandbox execution before security and isolation tests pass.
