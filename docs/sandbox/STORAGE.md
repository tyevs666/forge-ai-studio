# Sandbox Storage Design

## Storage classes
- Immutable, versioned guest kernel and base root filesystem.
- Per-VM writable root disk or copy-on-write overlay.
- Durable project source/artifacts stored in Git and object storage.
- Temporary build cache and scratch space.
- Snapshots/backups on separate or remote storage.

## Controls
Use read-only pinned base images and per-VM overlays. Treat VM disks as disposable unless snapshotted; never make a VM snapshot the only copy of user work. Enforce disk quotas and I/O limits, verify image checksums/provenance, publish images atomically, track snapshot compatibility, define cleanup retention, alert on disk pressure and rehearse backup restoration.
