# ADR-002: Modular Monolith First

- Status: PROPOSED
- Decision: Begin with a modular monolith for product domains and separate the sandbox host manager/worker due to privilege and security boundaries.
- Context: Early product has limited team capacity; premature microservices add complexity.
- Consequences: Domain interfaces and module boundaries are mandatory. Split services when independent scaling, security or deployment needs are demonstrated.
