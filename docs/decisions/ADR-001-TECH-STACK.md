# ADR-001: Primary Technology Stack

- Status: PROPOSED
- Decision: TypeScript-first application; Rust for privileged Linux host management.
- Context: Need broad AI/web ecosystem and low-level host reliability.
- Consequences: Shared TS types across product; Rust/Linux integration requires separate build and test pipeline. Python may be introduced for specialized workloads only with justification.
- Revisit when: Concrete performance, library or operational evidence warrants change.
