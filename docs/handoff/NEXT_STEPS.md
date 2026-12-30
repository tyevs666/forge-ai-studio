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

## Next three tracked tasks
- F0-002: Enable and verify UEFI Intel VT-x.
- F0-003: Select Linux host path after backup/storage review.
- S1-001: Install Linux host (blocked until F0-003).
