# Master TODO

Statuses: BACKLOG, READY, IN_PROGRESS, BLOCKED, REVIEW, DONE. Mark DONE only with acceptance evidence.

## F0 — Discovery/repository
- [x] F0-001 Collect workstation inventory (DONE; user supplied PowerShell output).
- [ ] F0-002 Enable and verify UEFI Intel VT-x (BLOCKED; firmware reported disabled).
- [ ] F0-003 Choose safe Linux host path (BLOCKED by F0-002 and backup/storage review).
- [x] F0-004 Create GitHub repo and main branch (DONE).
- [x] F0-005 Commit documentation baseline (DONE).
- [x] F0-006 Add CI lint and build workflow (DONE).

## S1 — Linux/KVM/Firecracker
- [ ] S1-001 Install supported Linux host (BLOCKED by F0-003).
- [ ] S1-002 Verify /dev/kvm access (BLOCKED by S1-001).
- [ ] S1-003 Pin Firecracker and validate environment.
- [ ] S1-004 Build/obtain minimal guest kernel and rootfs.
- [ ] S1-005 Boot one microVM.
- [ ] S1-006 Run through jailer with least privilege.
- [ ] S1-007 Validate CPU/RAM limits and seccomp.

## S2 — Host manager
- [ ] S2-001 Create Rust workspace/crates.
- [ ] S2-002 Typed lifecycle state machine.
- [ ] S2-003 Firecracker Unix-socket client.
- [ ] S2-004 Storage manager/overlays.
- [ ] S2-005 Network namespace/TAP manager.
- [ ] S2-006 Heartbeat and reconciliation.
- [ ] S2-007 Internal provisioning API.

## S3 — Security/operations
- [ ] S3-001 Default-deny nftables.
- [ ] S3-002 Block guest access to host/private LAN.
- [ ] S3-003 Authenticated preview proxy.
- [ ] S3-004 Resource quotas/disk-pressure guard.
- [ ] S3-005 Logs, metrics and audit.
- [ ] S3-006 Crash cleanup and backup recovery tests.
- [ ] S3-007 Isolation/adversarial tests.

## Product tracks
- [x] P1-001 Next.js application shell (lint/build pass).
- [x] P1-001a Local project drafts (browser interaction verified).
- [ ] P1-002 Identity and multi-tenancy (IN_PROGRESS; provider and lifecycle policy remain open).
  - [x] Define organization tenant boundary and owner/admin/member roles.
  - [x] Add provider-neutral identity adapter contract and fail-closed resolver.
  - [x] Add initial permission matrix and unit tests.
  - [x] Add PostgreSQL identity, organization, membership and tenant data schema.
  - [x] Add RLS policies and tenant transaction helpers.
  - [ ] Select and implement identity provider/session lifecycle.
  - [ ] Verify migration and RLS with PostgreSQL runtime role.
  - [ ] Add last-owner guard and organization lifecycle APIs.
- [ ] P1-003 PostgreSQL schema/migrations and tenant-scoped project persistence (IN_PROGRESS; schema and repository foundation added, live database verification pending).
- [ ] AI-001 Provider-neutral model gateway.
- [ ] AI-002 Streaming chat/tool calling.
- [ ] IDE-001 Editor and file explorer.
- [ ] IDE-002 Sandbox terminal and preview.
- [ ] AG-001 Agent definitions and scoped tools.
- [ ] WF-001 Durable workflow execution.
- [ ] APP-001 Visual app builder.
- [ ] DEP-001 Deployment and rollback.

## Hardware note
Workstation inventory and virtualization prerequisites are documented in docs/handoff/CURRENT_STATE.md.
