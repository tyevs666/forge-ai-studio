# Rust Host Manager Design

## Responsibilities
Register host capabilities/heartbeats; validate requests; reserve CPU/RAM/disk; create per-VM jail identity, namespaces, TAP and firewall; create writable overlay; launch Firecracker through jailer; configure it through a private Unix socket; wait for guest readiness; emit lifecycle events/metrics; stop/snapshot/destroy; garbage-collect; reconcile actual host state after restart.

## Crate boundaries
host-manager-api, host-manager-core, firecracker-client, jailer, network-manager, storage-manager, scheduler, guest-protocol, telemetry.

## Lifecycle
REQUESTED -> VALIDATING -> RESERVED -> PREPARING -> STARTING -> READY -> STOPPING -> STOPPED -> DESTROYED. Any state may enter FAILED with structured reason and cleanup/reconciliation.

No tenant arbitrary shell, provider calls, unvalidated Firecracker config or platform-wide secrets. Test privileged OS operations behind narrow interfaces and fakes before host integration. Quarantine unknown processes/resources during reconciliation; never silently adopt them.
