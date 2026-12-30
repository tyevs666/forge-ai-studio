# Sandbox Networking Design

## Zones
1. Management: workstation to host manager over private LAN/VPN and authenticated HTTPS/SSH.
2. Host control: manager to per-VM Firecracker API Unix sockets only.
3. Guest: per-VM TAP interface and isolated network namespace.
4. Egress gateway: policy-controlled outbound access.
5. Preview ingress: authenticated reverse proxy to assigned VM/port.

## Rules
Never bind Firecracker API sockets publicly. Use nftables default-deny. Block guest access to host management, private LAN, cloud metadata and other tenants. Deny inbound by default; allow egress only through approved gateway and DNS policy. Enforce bandwidth/connection limits. Use short-lived authenticated preview URLs. Remove TAP devices, namespaces, routes and firewall rules on teardown. Gateway failure must fail closed.
