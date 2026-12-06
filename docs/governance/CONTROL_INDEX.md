# DeGameTV Governance Control Index

**Authority:** Product-specific governance entry point for DeGameTV. It does not import AEELATO's product architecture.

Read before implementation:
1. `PRODUCT_CONSTITUTION.md` — product identity, scope and invariants.
2. `ADR_REGISTER.md` — recorded decisions and decision process.
3. `VERIFICATION_PROTOCOL.md` — evidence and release gates.
4. `ROADMAP.md` — strategic phases.
5. `QUEUE.md` — ordered execution and current cursor.
6. `STATE.md` — verified state, blockers and owner decisions.
7. `LEDGER.md` — append-only implementation and verification evidence.
8. Existing detailed product specifications, migrations, policies and tests remain authoritative unless explicitly superseded by an ADR.

## Conflict resolution
Constitution defines identity and invariants; accepted ADRs define architectural choices; detailed specifications define domain contracts; roadmap defines strategic direction; queue defines execution order. If they conflict, stop the affected work, record the conflict in STATE and resolve through an ADR.

## Change control
Classify every material idea as an in-scope enhancement, new capability, architectural change, scope change, external/legal dependency or out-of-scope proposal. Update affected specifications, ADRs, roadmap, queue, STATE and LEDGER. Preserve history.

## Definition of done
A slice is complete only with real user journey, canonical domain contract, persistence, authorization, failure handling, observability, tests and exact-commit T1/T2 evidence. UI-only work and unproven external integrations are not completion.

## AI execution entry points
- [Autonomous Engineering Master Prompt](../MASTER_PROMPT.md) — mandatory preflight, queue/refill, implementation, commit, T1/T2 and end-of-run procedure for any AI coding agent.
- [Product Navigation and Implementation Map](NAV_MAP.md) — verified routes, modules, APIs, database objects, providers, tests and deployment topology.
- Root `AGENTS.md` — automatically discoverable agent entry point that directs coding agents to the master prompt and this control index.

Read the Master Prompt before any coding run. The product-specific governance documents below remain authoritative for this product's architecture, scope and verification gates.
