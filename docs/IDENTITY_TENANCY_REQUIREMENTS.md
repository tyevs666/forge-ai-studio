# Identity and Tenancy Requirements

Status: IN PROGRESS; organizations-only tenancy and the initial role model are agreed, while provider and other product-policy decisions remain open.

This document defines the security and product requirements that an identity implementation must satisfy. It does not select an authentication provider or prescribe provider-specific APIs.

## Tenancy model

- An organization is the tenant and authorization boundary for shared workspaces, projects, files, conversations, agent runs, workflows, sandboxes, deployments, usage and audit data.
- The initial product supports organization workspaces only; users must be active members of an organization to access tenant-owned product data. Personal workspaces are out of initial scope.
- A user is an identity principal, not a tenant. A user may be a member of more than one organization.
- Organization membership must be checked on the server for every operation on tenant-owned data. A tenant identifier supplied by a browser or API caller is only a selector; it is never proof of access.
- Tenant-owned records must have an explicit organization relationship. Reads, writes, lists, background jobs and exports must be scoped to the authorized organization.
- Deny access by default when identity, membership, resource ownership or permission cannot be established. Do not infer access from an unguessable identifier.
- Cross-organization sharing is not part of the initial model. If introduced later, it requires explicit authorization semantics and tests.

## Identity and authorization requirements

- The initial organization roles are owner, admin and member. Owners control the organization, including ownership transfer and organization deletion. Admins may manage ordinary members and organization settings but may not transfer ownership or delete the organization. Members may use organization workspace resources but may not manage organization membership or settings.
- Ownership transfer and organization deletion are owner-only. The system must prevent removing or demoting the last active owner.
- Role names do not replace action-level authorization: the server must check the permission required for each operation, and permissions not explicitly granted are denied.
- Authentication must establish a stable user principal independently of the chosen provider. Provider-specific subject identifiers must map to an internal user identity without being treated as tenant identifiers.
- Authorization is separate from authentication: a valid session does not grant organization access unless the user has an active membership and the requested action is permitted.
- The server must resolve the effective user, organization membership and permissions from trusted session and server-side state. Never trust client-supplied roles, permissions or membership status.
- Membership changes and account deactivation must take effect for subsequent authorization checks; long-lived credentials must not preserve revoked access indefinitely.
- Privileged operations, including organization administration, credential management, sandbox lifecycle actions and deployment actions, must require explicit permissions and be auditable.
- Sandbox access must be organization-scoped and time-limited. Host-manager credentials, Firecracker sockets and platform secrets must never be exposed to users or guests.

## Data and session security

- Enforce tenant scope in application authorization on every request and background job. Use database constraints and Row Level Security as defense in depth where applicable; they do not replace server authorization.
- Prevent cross-tenant reads and mutations across direct lookups, search/list endpoints, nested resources, exports, asynchronous jobs and retry paths.
- Store only provider references or protected secret material for credentials; never store plaintext provider credentials in ordinary application records or logs.
- Session and recovery mechanisms must use secure, expiring credentials, protect against cross-site request forgery where relevant, and support revocation. Cookie-based sessions must use `HttpOnly`, `Secure` in production and an appropriate `SameSite` policy.
- Authentication failures and authorization denials must not reveal whether another tenant's private resource exists. Avoid logging tokens, passwords, recovery codes or other authentication secrets.
- Define account deletion, organization deletion, membership revocation, data retention and audit-event retention before production use.

## Required verification

Before identity and tenant persistence are considered complete:

- Test that an unauthenticated caller cannot access private tenant data.
- Test that a user cannot read, create, update, delete, list or export another organization's resources by changing identifiers or request context.
- Test that membership removal and account deactivation revoke access.
- Test authorization for administrative and other privileged operations, including sandbox and deployment controls.
- Test tenant isolation in database access paths and background jobs, including negative cases.
- Document the selected provider, account lifecycle, membership roles/permissions, session behavior, recovery flow and operational secret handling in an implementation ADR or equivalent.

## Decisions still required

- Authentication provider and supported sign-in methods.
- Organization creation, invitation, membership approval and removal flows.
- Detailed permission matrix for workspace actions, billing, credentials and security settings.
- Session lifetime, reauthentication requirements, MFA policy and account recovery policy.
- Account and organization deletion semantics, retention periods and audit access.
- Control-plane to Rust host-manager authentication and credential rotation.

These decisions must be resolved before selecting provider-specific implementation details or declaring P1-002 complete. Do not introduce a mandatory metered provider without an approved ADR.
