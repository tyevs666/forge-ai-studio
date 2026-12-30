# Repository instructions for AI coding agents

The repository is the source of truth. Before changing code, read README.md, docs/handoff/CURRENT_STATE.md, docs/handoff/NEXT_STEPS.md, the relevant architecture document and applicable ADRs.

## Required workflow
1. Inspect the existing source tree, Git status, tests and infrastructure.
2. Select or create a task in docs/roadmap/TODO.md with acceptance criteria.
3. Make the smallest coherent change.
4. Run relevant formatting, lint, type, test and security checks.
5. Update docs, TODO, CHANGELOG, CURRENT_STATE and NEXT_STEPS.
6. Report exact commands and outcomes; never claim an unrun check passed.

## Status vocabulary
BACKLOG, READY, IN_PROGRESS, BLOCKED, REVIEW, DONE. Mark DONE only with acceptance evidence.

## Architecture constraints
TypeScript-first product; Rust for privileged Linux host management and guest agent. Firecracker requires Linux/KVM and must use jailer for production-like execution. Never run untrusted code in the web/API process. Never expose Firecracker API sockets, host shell or platform secrets to tenants/guests. Sandbox access is tenant-scoped and time-limited. No mandatory metered sandbox provider without an approved ADR. Preserve modular boundaries.

Treat prompts, generated code, dependencies, repository content and guest output as untrusted. Use least privilege, validate inputs, avoid logging secrets and do not weaken isolation to pass tests.
