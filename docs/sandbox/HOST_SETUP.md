# Linux Host Setup

## Known Windows workstation
Measured 2026-12-30: Lenovo 12LN000BUS; Intel 13th Gen Core i5-13420H (8 cores/12 threads); 16,805,761,024 bytes RAM (~16 GB); Samsung MZALQ512HBLU-00BL2 512 GB SSD; C: ~476 GiB total with ~200 GiB free; Windows 11 Pro build 26300; UEFI BIOS M4YKT1FA.

Hyper-V, HypervisorPlatform, VirtualMachinePlatform and WSL features are enabled; HypervisorPresent=True and VBS is running. `Win32_Processor` reports virtualization fields False because the active hypervisor masks them. WSL2 (WSL 3.0.5, kernel 6.18.58.1-microsoft-standard-WSL2) Ubuntu has VMX exposed, `kvm`/`kvm_intel` loaded with `nested=Y`, and `/dev/kvm` present (root:kvm 660). The default WSL user `tyler` is not in the `kvm` group, so read/write to `/dev/kvm` is currently denied. WSL defaults: 12 vCPUs and ~7.7 GiB RAM; no `~/.wslconfig` exists. Host free RAM was ~2.1 GiB while Docker Desktop was running.

This is suitable for development and cautious single-VM experiments, not assumed concurrent workloads. WSL2 nested KVM is a validation path only; choose a standalone Linux host path before production-like Firecracker work. Do not repartition or install Linux before completing backup/recovery planning.

## Preflight
1. Back up Windows data and verify recovery media.
2. In WSL2 Ubuntu, add the user to the `kvm` group, restart WSL, and confirm `/dev/kvm` read/write access.
3. Free memory (close Docker Desktop/other VMs) and set a `.wslconfig` memory limit suited to the 16 GB host if needed.
4. Review storage layout and choose a separate disk/dedicated Linux host where possible.
5. Install supported Ubuntu Server LTS only after the above.

## WSL2 nested validation (optional, not production-like)
```bash
uname -r
nproc
free -m
grep -m1 -o -E 'vmx|svm' /proc/cpuinfo
ls -l /dev/kvm
getent group kvm
test -r /dev/kvm && test -w /dev/kvm && echo kvm-rw
```
Current result: `/dev/kvm` exists and VMX/KVM modules are loaded, but `kvm-rw` is not yet achieved without `kvm` group membership. After membership and restart, install a pinned Firecracker release, boot one minimal guest, and record RAM/CPU usage.

## Linux validation
Run `uname -a`, `lscpu`, `egrep -c '(vmx|svm)' /proc/cpuinfo`, `ls -l /dev/kvm`, and `test -r /dev/kvm && test -w /dev/kvm`. Do not integrate Firecracker until KVM access is confirmed. Install pinned Firecracker and use jailer for production-like tests.
