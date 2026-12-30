# Universal AI Handoff Prompt

Continue Forge AI Studio using this repository as the source of truth; prior AI chat history is not required.

Read README.md, AGENTS.md, docs/handoff/CURRENT_STATE.md, NEXT_STEPS.md, PROJECT_OVERVIEW.md, SYSTEM_ARCHITECTURE.md, roadmap/ROADMAP.md, roadmap/TODO.md, relevant sandbox docs and ADRs. Inspect source tree, Git status, migrations, tests and infrastructure; report discrepancies before changes.

Non-negotiables: all-in-one studio for developers and nontechnical creators; Windows workstation and Linux/KVM Firecracker host; one self-operated host initially; Firecracker jailer and layered isolation; Rust host manager/guest agent; TypeScript product; never execute untrusted code in web/API process; no mandatory metered sandbox dependency without ADR; preserve user-owned portable code.

For each task define acceptance criteria, implement, test, document, update TODO, CHANGELOG, CURRENT_STATE and NEXT_STEPS. Never mark DONE without evidence. At session end list work, exact commands/tests, failures, changed files, blockers and next three tasks. Never invent completion.
