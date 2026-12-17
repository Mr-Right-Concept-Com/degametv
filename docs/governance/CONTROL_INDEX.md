# DeGame Governance Control Index

**Product identity:** DeGame  
**Primary domain:** `degame.tv`  
**Repository:** `Mr-Right-Concept-Com/degametv` (technical repository slug only).  
**Authority:** Product-specific governance entry point. DeGame does not inherit another portfolio product's architecture.

## Mandatory reading order before implementation

1. `../MASTER_PROMPT.md` — autonomous engineering execution contract.
2. Root `AGENTS.md` and applicable repository instructions.
3. `PRODUCT_CONSTITUTION.md` — product identity, mission, scope and invariants.
4. `ADR_REGISTER.md` — accepted decisions and decision process.
5. `../product/MASTER_PRODUCT_SPEC.md` — complete founder-approved product scope and E2E acceptance journeys.
6. `../product/DESIGN_SYSTEM_PREMIERE_NIGHT.md` — official UX and visual design baseline.
7. `../product/COMPETITOR_BENCHMARK.md` — capability parity targets and DeGame differentiation.
8. `../product/ARCHITECTURE_DOMAIN_CONTRACTS.md` — canonical domain boundaries and reconciliation rules.
9. `../product/PROVIDER_FABRIC_CONTRACT.md` — mandatory zero-hardcoded-provider, swappable adapter and routing architecture.
10. `../product/FRONTEND_BACKEND_BRIDGE.md` — independently deployable frontend/backend surfaces and CMS/API bridge.
11. `VERIFICATION_PROTOCOL.md` — evidence and release gates.
12. `ROADMAP.md` — strategic phases.
13. `QUEUE.md` — ordered execution and current cursor.
14. `STATE.md` — verified state, blockers and owner decisions.
15. `LEDGER.md` — append-only implementation and verification evidence.
16. `NAV_MAP.md` — verified current routes, modules, APIs, database objects, providers, tests and deployment topology.
17. `../audits/2026-12-15-degame-baseline-audit.md` — current connected GitHub/Supabase/CI baseline findings, limitations and hard stops.
16. Existing detailed product specifications, migrations, policies, build standards and tests remain authoritative in their domain unless explicitly superseded by an ADR.

## Authority and conflict resolution

The constitution defines identity and invariants; accepted ADRs define durable architectural choices; the master product specification defines intended product outcomes; the design system defines the user experience; architecture contracts define domain boundaries; detailed domain specifications define implementation contracts; roadmap defines strategic phases; queue defines execution order.

If documents, source, schema, migrations or external provider behavior conflict, stop the affected change, record the conflict in STATE and resolve it through an ADR. Do not silently overwrite existing product-specific contracts or create duplicate domain systems.

## Product naming

The canonical public product name is **DeGame**. The primary domain is **degame.tv**. Do not use “DeGame TV” as the public product name. The repository slug `degametv` and any existing database/project identifiers are technical identifiers and must not be renamed without dependency analysis and a migration plan.

## Change control

Classify each material idea as an in-scope enhancement, new capability, architectural change, scope change, external/legal dependency or out-of-scope proposal. Update affected specifications, ADRs, roadmap, queue, STATE and LEDGER. Preserve history. Founder-approved scope is not proof of implementation or external-provider readiness.

## Definition of done

A slice is complete only with a real user journey, canonical domain contract, persistence, server-side authorization, failure handling, observability, tests and exact-commit T1/T2 evidence. UI-only work, documentation-only work and unproven external integrations are not completion.

## AI execution entry points

- [Autonomous Engineering Master Prompt](../MASTER_PROMPT.md) — mandatory preflight, queue/refill, implementation, commit, T1/T2 and end-of-run procedure.
- [Master Product Specification](../product/MASTER_PRODUCT_SPEC.md) — complete target product.
- [Premiere Night Design System](../product/DESIGN_SYSTEM_PREMIERE_NIGHT.md) — UX and visual baseline.
- [Competitor Benchmark](../product/COMPETITOR_BENCHMARK.md) — parity and differentiation.
- [Architecture and Domain Contracts](../product/ARCHITECTURE_DOMAIN_CONTRACTS.md) — canonical system and integration boundaries.
- [Product Navigation and Implementation Map](NAV_MAP.md) — verified current topology.
- Root `AGENTS.md` — automatically discoverable agent entry point.

Every coding agent must read the Master Prompt and the complete control set before acting.


## Founder execution rule (2026-12-15)

All future implementation is main-only: commit directly to `main`; do not create new branches or pull requests. Existing PRs/branches are legacy reconciliation inputs only. Frontend, backend and marketing surfaces must remain independently deployable through DeGame-owned API/event contracts. All external vendors are isolated behind the canonical Provider Fabric.


## Provider and migration reconciliation evidence

- [Provider, database and migration reconciliation — 2026-12-15](../audits/2026-12-15-provider-migration-reconciliation.md) — current-main provider-specific code and DB routine findings, 274-local/272-remote migration reconciliation status, connected project evidence and hard stops.
- [Migration Content-Hash Reconciliation — 2026-12-15](../audits/2026-12-15-migration-content-hash-reconciliation.md) — exact 274-local/272-remote SQL hash comparison, 245 exact local files, 29/29 unmatched content records and no-push safety decision.
- [Database Provider Adapter Boundary](../architecture/DATABASE_PROVIDER_ADAPTER_BOUNDARY.md) — four remaining provider-specific public routines, two legacy constraints, generic registry/Vault state and forward-only remediation plan.
- [Guest Payment Order SQL Proposal](../architecture/sql/DB-ADAPTER-001-create-guest-payment-order.sql) — review-only forward function replacement that validates opaque payment bindings; not a migration and not applied.
- [PR #2 Reconciliation — 2026-12-15](../audits/2026-12-15-pr-2-reconciliation.md) — 55-path feature disposition; PR #2 closed without merge.
- ADR-016 in `ADR_REGISTER.md` extends provider independence to persistence/database, Auth, Storage, Realtime, queues and Vault. The Provider Fabric contract now defines these adapter boundaries and documents current non-conformance.


## Founder visual benchmark
- [DeGame 17-Screen Reference Benchmark](../product/DEGAME_17_SCREEN_REFERENCE_BENCHMARK.md) — founder-approved mobile and desktop UI/interaction benchmark and acceptance checklist.

## 2026-12-16 — Current founder execution cursor

The live implementation cursor and remaining founder blueprint work are tracked in:
- LEDGER.md — append-only source commits, exact CI evidence, migration blockers and implementation disposition.
- QUEUE.md — ordered Creator, Page, badge, milestone, creator-level, referral and 17-screen work items with exit criteria.
- STATE.md — current CI, environment and migration status.
- ../production/REMEDIATION_LEDGER_AND_NEXT_BUILD_BRIEF.md — implementation remediation and next build dependencies.

Execution remains main-only. Preserve the existing creator verification, studio team, ticket, wallet and financial ledger domains. Do not create duplicate identity, team, wallet or financial journal systems. Production migrations and provider activation require explicit approval.


## Founder verification constitution — ADR-017 (mandatory until launch)

- [ADR-017 — Independent T1–T5 + PostgreSQL verification; CI is non-authoritative](ADR_REGISTER.md#adr-017--independent-t1t5--postgresql-verification-ci-is-non-authoritative) is a binding engineering rule for every slice and every agent until the founder explicitly declares launch and supersedes it with a new accepted ADR.
- [Verification Protocol](VERIFICATION_PROTOCOL.md) contains the mandatory stop-the-line gate, direct PostgreSQL evidence rules, exact-commit read-backs and T1–T5 evidence record.
- Root `AGENTS.md`, `agent.md` and `docs/MASTER_PROMPT.md` repeat the requirement so agents discover and apply it before work.
- External CI/deployment status is supplementary telemetry only; it never certifies acceptance.


- [ADR-017 — Independent T1–T5 + PostgreSQL verification](ADR-017-INDEPENDENT-VERIFICATION.md) — standalone accepted decision; mandatory stop-the-line gate until launch.\n- [ADR-018 — TanStack Start and Router migration](../architecture/ADR-018-TANSTACK-START-MIGRATION.md) — frontend runtime, SSR, file-route, PWA and compatibility-adapter decision.
