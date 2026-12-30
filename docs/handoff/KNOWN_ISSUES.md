# Known Issues and Open Questions

- Firmware virtualization was reported disabled; enable Intel VT-x in UEFI and verify after reboot.
- Linux host installation path has not been selected.
- Nested virtualization/KVM availability is untested; WSL2 is not assumed to expose KVM.
- Workstation has approximately 16 GB RAM; begin with one small VM and benchmark.
- Ubuntu/Firecracker/kernel compatibility must be pinned and verified.
- Network addressing/router capabilities are unknown.
- Backup target and retention policy are undecided.
- Control-plane/host-manager authentication needs an implementation ADR.
- Guest image build pipeline is not implemented.
- This is a documentation-only baseline; no app source, infrastructure or automated tests are present.
