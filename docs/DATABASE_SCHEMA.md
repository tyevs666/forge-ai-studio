# Database Schema — Initial Logical Model

PostgreSQL is the source of truth. Enforce organization/tenant scoping in server authorization and Row Level Security where applicable.

## Initial entities
users; organizations; memberships; workspaces; projects; project_files; project_versions; conversations; messages; model_configs; agent_definitions; agent_runs; tool_definitions; agent_tool_permissions; workflows; workflow_runs; sandbox_hosts; sandboxes; sandbox_events; deployments; usage_events; subscriptions; audit_logs.

## Important fields
Use UUID primary keys, created/updated timestamps, explicit status enums, tenant/org foreign keys and indexed lookup keys. Project files store object keys, hashes and sizes rather than large file bodies. Sandbox rows track host, VM ID, resource profile, lease expiry and destruction time. Model configuration stores secret references, never plaintext credentials.

## Data and migrations
Keep VM disks and large artifacts outside PostgreSQL. Use append-only audit/usage events where practical. Every schema change requires a versioned migration, recovery plan, updated docs and tenant-isolation tests. Define retention/deletion policy before production.
