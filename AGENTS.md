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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
