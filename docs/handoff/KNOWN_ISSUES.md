# Known Issues and Open Questions

- Authentication provider, sign-in methods, MFA, recovery and session policy are not selected. Identity resolver deliberately fails closed.
- No account/organization onboarding, invitations, membership management APIs or last-active-owner concurrency guard yet.
- PostgreSQL schema and repository foundation exist, but no database endpoint is configured; live migrations and RLS policies have not been exercised.
- Runtime database role must be non-superuser, not table owner and without BYPASSRLS; provision a separate migration role.
- RLS membership discovery relies on transaction-local internal user context set only after authentication.
- Project persistence functions are not exposed to public routes until provider integration and route-level authorization are complete.
- Firmware virtualization was reported disabled; enable Intel VT-x in UEFI and verify after reboot.
- Linux host path, backup target, network configuration and Firecracker compatibility remain open.
- Workstation has approximately 16 GB RAM; begin with one small VM after KVM validation.
