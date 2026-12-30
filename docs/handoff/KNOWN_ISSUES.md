# Known Issues and Open Questions

- Firmware virtualization was reported disabled; enable Intel VT-x in UEFI and verify after reboot.
- Linux host installation path has not been selected.
- Nested virtualization/KVM availability is untested; WSL2 is not assumed to expose KVM.
- Workstation has approximately 16 GB RAM; begin with one small VM and benchmark.
- Ubuntu/Firecracker/kernel compatibility must be pinned and verified.
- Network addressing/router capabilities are unknown.
- Backup target and retention policy are undecided.
- Identity requirements are in progress; provider choice, detailed permission matrix, membership lifecycle, recovery/retention policy and control-plane/host-manager authentication remain undecided (`docs/IDENTITY_TENANCY_REQUIREMENTS.md`).
- Guest image build pipeline is not implemented.
- The app is a UI prototype only: no server-side identity, database integration, AI generation, sandbox infrastructure or automated test suite is implemented.
