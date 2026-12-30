# Next Steps

## Platform foundation
1. Select and approve an identity provider plus sign-in, MFA, session, recovery and revocation policy.
2. Implement the provider adapter and secure session lifecycle; keep the internal user ID stable across provider changes.
3. Provision PostgreSQL with separate migration-owner and least-privileged runtime roles.
4. Run `npm run db:migrate`; verify schema and migration checksum behavior.
5. Add database-backed tests for RLS using the actual runtime role, including cross-tenant negative cases.
6. Add last-active-owner protection and transactional ownership transfer.
7. Implement organization creation/invitation flows and authenticated project API routes.
8. Replace browser-only project drafts with organization-scoped server persistence after auth is live.

## Sandbox prerequisites
1. Enable and verify Intel VT-x in UEFI/BIOS.
2. Confirm backups/recovery media and review disk layout before OS or partition changes.
3. Choose Linux host path; prefer separate physical drive or dedicated Linux host.
4. Verify `/dev/kvm` access, pin Firecracker and boot one minimal guest through jailer.
5. Then begin Rust host-manager implementation.

Do not start public multi-tenant sandbox execution before security and isolation tests pass.
