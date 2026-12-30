# ADR-004: Single Linux/KVM Host Initially

- Status: PROPOSED
- Decision: Start with one Linux/KVM host, but model hosts as registered schedulable resources.
- Context: Existing Windows PC is available; initial concurrency and capacity are unknown.
- Consequences: Single-host failure is an accepted early-stage availability limitation. Persist project source/artifacts outside disposable VM disks. Keep host API/database multi-host-capable without implementing a cluster prematurely.
- Revisit when: Measured demand, availability needs or resource pressure require another host.
