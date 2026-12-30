# ADR-003: Operate Our Own Firecracker Sandbox Infrastructure

- Status: ACCEPTED AS PRODUCT REQUIREMENT; IMPLEMENTATION NOT STARTED
- Decision: Build and operate a self-owned Firecracker microVM execution platform on Linux/KVM; Windows remains the primary workstation.
- Initial scale: One host, with host registry/scheduler abstraction for future multi-host growth.
- Rationale: Control over execution, portability, isolation model and long-term unit economics.
- Trade-offs: Hardware, electricity/hosting, storage, networking, maintenance and security operations remain real costs; operator owns patching and hardening.
- Alternatives: Metered managed sandboxes, containers alone, general-purpose hypervisor VMs.
- Consequences: Rust host manager, jailer, KVM validation, guest image pipeline, network policy, quotas, observability and recovery must exist before external untrusted use.
