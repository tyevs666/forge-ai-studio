# Self-Operated Firecracker Sandbox

## Decision
Operate our own Firecracker microVM infrastructure. Initial scale is one Linux/KVM host; Windows remains the operator workstation. Self-hosting avoids mandatory metered sandbox-provider dependency, but compute, power, storage, network, maintenance and security remain real costs.

## Requirements
Linux host with hardware virtualization and accessible /dev/kvm; supported x86_64 or aarch64; adequate RAM and SSD/NVMe; separate management and guest networks; backups and monitoring.

## Capacity policy
Do not promise concurrency before benchmarking. Begin with one small VM at a time on the current workstation-class hardware. Reserve host memory and disk headroom; enforce per-VM and per-tenant limits; reject starts when capacity thresholds are exceeded.

## Host OS
Use a supported Ubuntu Server LTS release pinned against the Firecracker/kernel combination. WSL2 or nested virtualization is experimental and acceptable only after proving /dev/kvm and passing Firecracker environment checks.
