# Sandbox Security Model

Assume guest code, prompts, dependencies, repositories, build scripts and tool outputs are malicious. Threats include VM escape, host compromise, cross-tenant access, resource exhaustion, SSRF, credential theft, supply-chain compromise and data exfiltration.

Required controls: Firecracker jailer; retained seccomp defaults; per-VM namespaces/cgroups/least-privilege identities; unique resource ownership; host and guest patching; management/guest plane separation; default-deny ingress/egress; no secret-bearing host mounts or platform credentials in guests; short-lived scoped task credentials; signed/pinned images; CPU/RAM/disk/process/time limits; audit privileged actions; API rate limits; project backups independent of VM disks.

Require approval for deployment, destructive operations, secret access, external publication, privilege escalation and network-policy changes. Do not expose to untrusted external users until isolation, tenant-boundary, network-policy, resource-exhaustion, image-integrity and recovery tests pass.
