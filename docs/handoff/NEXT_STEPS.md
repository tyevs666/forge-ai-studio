# Next Steps

1. Enter UEFI/BIOS and enable Intel VT-x / Intel Virtualization Technology if supported.
2. Reboot Windows and verify virtualization in Task Manager or PowerShell.
3. Confirm backups/recovery media and review disk layout before OS or partition changes.
4. Choose Linux host path; prefer separate physical drive or dedicated Linux host.
5. Install supported Linux only after checks above.
6. Verify /dev/kvm read/write access.
7. Pin Firecracker, validate environment and boot one minimal guest.
8. Then begin Rust host manager.

Do not start public multi-tenant sandbox execution before security and isolation tests pass.

## Next tracked product tasks
- P1-002: Resolve the remaining open decisions in `docs/IDENTITY_TENANCY_REQUIREMENTS.md`; then review and accept the requirements before choosing an auth provider.
- P1-003: Add PostgreSQL migrations and tenant-scoped project persistence.
- AI-001: Define the provider-neutral model gateway after server-side project foundations.

Hardware remains a separate user prerequisite: enable/verify Intel VT-x, then choose the Linux host path after backup and storage review. Do not install Linux until those checks are complete.
