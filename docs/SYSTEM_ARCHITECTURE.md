# System Architecture

## Initial topology
- Windows workstation: editor, Git, browser, SSH and PowerShell.
- Linux/KVM host: Ubuntu Server LTS pinned after compatibility checks; KVM, Firecracker, jailer, Rust host manager and guest images.
- Product control plane: Next.js/React/TypeScript modular monolith, PostgreSQL, optional Redis for cache/leases/rate limits, durable workflow engine, object storage.
- Sandbox worker/host manager: separately deployed due to privilege and security boundary.

## Domains
Identity/tenancy; organizations; workspaces/projects; source control; AI gateway; agents/tools; sandbox control; workflows; deployment; usage/billing/audit.

Identity and tenant authorization requirements are defined in [`IDENTITY_TENANCY_REQUIREMENTS.md`](IDENTITY_TENANCY_REQUIREMENTS.md). Organizations are the tenant boundary; authentication provider selection remains open.

## Sandbox request path
Control plane authenticates and authorizes request, scheduler selects host, Rust manager provisions isolated storage/network/jail and launches Firecracker through jailer. Guest agent reports readiness. Terminal and preview traffic pass through brokers; Firecracker API sockets remain private.

## Failure handling
Use idempotency keys, explicit lifecycle state, health checks and reconciliation. Preserve artifacts on VM failure. Reject provisioning before disk or memory exhaustion. Egress gateway failure is fail-closed. Start modular; split services only for demonstrated scaling/security needs.
