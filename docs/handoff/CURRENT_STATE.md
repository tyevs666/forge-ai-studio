# Current State

Last updated: 2026-12-30
Stage: Next.js prototype plus initial PostgreSQL identity/tenancy/project persistence foundation.
Repository: https://github.com/tyevs777/forge-ai-studio (main)

## Confirmed requirements
All-in-one AI Development Studio for professional developers and nontechnical creators; production SaaS ambition; self-operated Firecracker microVMs; Windows operator workstation; one Linux/KVM host initially; portable docs and repository as canonical project memory.

## Architecture direction
Next.js/React/TypeScript modular monolith; PostgreSQL; optional Redis; provider-neutral identity adapter; Rust host manager/guest agent; Firecracker jailer. Windows is the operator workstation, not the native Firecracker host.

## Implemented and locally verified
- Next.js application shell and device-local project draft flow remain intact.
- PostgreSQL dependency and typed pool foundation.
- Versioned identity/tenancy/projects migration with users, provider identity mapping, organizations, memberships, projects, project-file metadata and audit logs.
- PostgreSQL RLS policies on tenant tables; membership self-discovery is scoped to the internal user context.
- Transaction-local tenant context helper and project repository functions.
- Initial owner/admin/member permission matrix and unit tests.
- Provider-neutral identity adapter contract; resolver fails closed because no provider has been approved or configured.
- Migration runner with advisory lock and checksum verification.

## Not yet implemented or verified
No authentication provider, sign-in UI, session issuance/revocation, organization onboarding/invitations, last-owner concurrency guard, public project API, PostgreSQL instance, live migration execution, database-backed RLS integration tests, AI generation, Linux host setup, KVM validation or Firecracker VM boot.

## Workstation / sandbox prerequisites
The prior inventory reported Intel VT-x disabled and approximately 16 GB RAM. Enable/verify virtualization and review backup/storage recovery before choosing a Linux host path. Do not install Linux or repartition based on this milestone.

## Current blockers
- Product decision: approve identity provider and sign-in/recovery/MFA/session policies.
- Infrastructure: provide a PostgreSQL instance and dedicated non-superuser runtime role for live migration/RLS tests.
- Hardware: enable/verify Intel VT-x and choose a safe Linux/KVM host path after backup review.
