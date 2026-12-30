# Forge AI Studio

An all-in-one AI development platform for professional developers and nontechnical creators. The platform combines AI-assisted coding, visual app building, agents, workflows, model routing, isolated project execution, and deployment management.

## Current architectural direction
- Primary application: Next.js, React and TypeScript.
- Backend: TypeScript modular monolith initially.
- Data: PostgreSQL; Supabase services may be used selectively.
- AI: provider-neutral gateway with streaming, tool calling, usage metering and project context.
- Durable work: Temporal or an equivalent durable workflow engine.
- Sandbox: self-operated Firecracker microVMs on Linux/KVM.
- Host manager and guest agent: Rust.
- Initial operator environment: Windows workstation; initial sandbox target: one Linux/KVM host.

## Critical platform constraint
Firecracker requires a Linux host with KVM and access to `/dev/kvm`. Windows is the operator workstation, not the native Firecracker host. Do not repartition or install Linux until firmware virtualization, storage, backups and recovery options are checked. See `docs/sandbox/HOST_SETUP.md`.

## Documentation map
- `AGENTS.md` — mandatory instructions for coding agents.
- `docs/PROJECT_OVERVIEW.md` — vision, capabilities and principles.
- `docs/SYSTEM_ARCHITECTURE.md` — system boundaries and deployment topology.
- `docs/IDENTITY_TENANCY_REQUIREMENTS.md` — provider-neutral identity, authorization and tenant-isolation requirements.
- `docs/DATABASE_SCHEMA.md` — initial logical data model.
- `docs/sandbox/` — Firecracker overview, host setup, networking, storage, Rust host manager, provisioning API and security.
- `docs/roadmap/` — roadmap, task backlog and changelog.
- `docs/decisions/` — architecture decision records.
- `docs/handoff/` — current state, next steps, known issues and universal AI handoff prompt.

## Immediate priorities
1. Enable and verify Intel VT-x in UEFI/BIOS.
2. Confirm backups and choose a safe Linux/KVM host path.
3. Prove `/dev/kvm` access.
4. Validate a pinned Firecracker release and boot one small guest.
5. Begin Rust host-manager implementation only after the host prerequisites pass.

The current workstation has an Intel i5-12500 (6 cores/12 threads), approximately 16 GB RAM and a 512 GB NVMe SSD; firmware virtualization was reported disabled. Start with one small VM and benchmark before making concurrency assumptions.

## Project status
This repository currently establishes the architecture and documentation baseline. It does not claim that the application, Linux host, KVM, Firecracker lifecycle, or production security controls are implemented. The canonical task list is `docs/roadmap/TODO.md`.

## Existing technology evaluation notes
- Test Firecracker v1.19.0 against the host-manager design.
- Build repeatable model benchmarks before choosing provider defaults.
- Test pgvector index correctness before adoption.
- Add OpenTelemetry-compatible agent and sandbox telemetry.
- Keep provider-specific persistent environments behind adapters.
- Evaluate vLLM only when suitable GPU hardware is available.
