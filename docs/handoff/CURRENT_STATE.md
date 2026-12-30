# Current State

Last updated: 2026-12-30
Stage: Application prototype with device-local project drafts; P1-002 requirements merged, product decisions still in progress.
Repository: https://github.com/tyevs777/forge-ai-studio (main)

## Confirmed requirements
All-in-one AI Development Studio for professional developers and nontechnical creators; production SaaS ambition; self-operated Firecracker microVMs; Windows operator workstation; one Linux/KVM host initially; portable docs and repository as canonical project memory.

## Workstation inventory
Lenovo 11VA004RUS; Intel 12th Gen Core i5-12500 (6 cores/12 threads); 16,853,753,856 bytes RAM (~16 GB); WD PC SN740 512 GB NVMe; C: approximately 328 GB free. VirtualizationFirmwareEnabled reported False.

Hardware is appropriate for development and cautious experimentation, but memory constrains concurrency. Start with one small VM only after KVM is proven. Do not repartition/install Linux before firmware checks and backup/recovery planning.

## Architecture direction
Next.js/React/TypeScript modular monolith; PostgreSQL; optional Supabase services; Rust host manager/guest agent; Firecracker jailer; namespaces, TAP and nftables. Durable project source stays outside disposable VM disks.

## Verified
GitHub repository and documentation files exist. P1-001 and P1-001a are complete. The Next.js shell supports project-draft creation saved to browser local storage; create/reload, malformed saved data, and failed storage writes were exercised in the browser. Drafts are not account-synced and do not trigger AI generation. `npm run lint` and `npm run build` pass locally, and GitHub Actions run 52822711577 passed. F0-006 is complete. No Linux host setup, KVM validation, Firecracker VM boot, host manager API, authentication, PostgreSQL integration, or AI generation have been implemented or verified.

P1-002 has a provider-neutral requirements draft in `docs/IDENTITY_TENANCY_REQUIREMENTS.md`: organizations are the agreed initial tenant boundary, personal workspaces are out of scope, and owner/admin/member roles are defined with ownership transfer and organization deletion restricted to owners. Authorization must be server-side and deny by default, with cross-tenant negative tests. Provider choice, detailed permissions, membership lifecycle, account recovery, retention and host-manager authentication remain unresolved; no identity implementation is claimed.

The P1-002 requirements were merged to `main` in pull request #2. The latest observed CI `lint-and-build` check was still queued; recheck it before treating that run as complete.

## Blockers
Enable/verify Intel VT-x; select safe Linux host path after backup/storage review; prove /dev/kvm; implement and test platform components.
