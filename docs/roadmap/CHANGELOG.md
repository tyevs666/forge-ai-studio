# Changelog

All entries distinguish documented intent from implemented functionality.

## 2026-12-30 — Identity and tenancy requirements draft
- Added provider-neutral requirements for organization tenancy, server-side authorization, session/credential safety and tenant-isolation verification.
- Recorded the initial product decision to support organization workspaces only; personal workspaces are out of scope.
- Recorded owner/admin/member roles, with ownership transfer and organization deletion restricted to owners.
- Merged the requirements draft in PR #2; P1-002 remains in progress because provider selection and other product/security policies are unresolved.

## 2026-12-30 — Application shell implementation
- Scaffolded the Next.js/React/TypeScript application foundation.
- Added a responsive Forge AI Studio workspace shell.
- Verified P1-001 with passing lint and production build checks.
- Added a local project-draft flow with explicit device-only persistence and failure feedback.
- Verified draft creation/reload and malformed-storage/save-failure behavior in the browser; no AI generation or server sync is claimed.
- Added a GitHub Actions workflow for lint and build on pushes and pull requests.
- Verified F0-006 through successful GitHub Actions run 52822576933.

## 2026-12-30 — Initial documentation baseline
- Established Forge AI Studio product scope and modular architecture.
- Selected self-operated Firecracker microVMs as a product requirement.
- Selected Windows workstation plus Linux/KVM host, initially single-host.
- Recorded workstation inventory and firmware virtualization blocker.
- Added portable AI handoff, roadmap, TODO and documentation-first workflow.
- Initialized repository documentation structure.

No application code, host installation, KVM validation, VM boot or production controls are claimed complete.
