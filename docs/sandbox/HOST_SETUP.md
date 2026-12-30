# Linux Host Setup

## Known Windows workstation
Lenovo 11VA004RUS; Intel Core i5-12500 (6 cores/12 threads); 16,853,753,856 bytes RAM (~16 GB); WD PC SN740 512 GB NVMe; C: reported ~328 GB free. PowerShell reported VirtualizationFirmwareEnabled=False.

This is suitable for development and cautious single-VM experiments, not assumed concurrent workloads. Do not repartition or install Linux before enabling/checking firmware virtualization and completing backup/recovery planning.

## Preflight
1. Back up Windows data and verify recovery media.
2. Enable Intel VT-x/Intel Virtualization Technology in UEFI if supported.
3. Reboot and verify in Task Manager or PowerShell.
4. Review storage layout and choose separate disk/dedicated host where possible.
5. Install supported Ubuntu Server LTS only after the above.

## Linux validation
Run uname -a, lscpu, egrep -c '(vmx|svm)' /proc/cpuinfo, ls -l /dev/kvm, and test -r /dev/kvm && test -w /dev/kvm. Do not integrate Firecracker until KVM access is confirmed. Install pinned Firecracker and use jailer for production-like tests.
