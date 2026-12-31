# ADR-022 — Build Real, Test Isolated, Promote and Verify Real

**Status:** Accepted — explicit founder direction, 2026-12-20.  
**Scope:** Every DeGame code, database, provider, infrastructure, mobile, content, operational and release change.  
**Supersedes:** Conflicting parts of ADR-021 and older workflow clauses that prohibit isolated testing or treat isolation as the final destination. ADR-021 protections against destructive production testing and unauthorized production data mutation remain in force.

## Context

DeGame must be built as the real product, tested safely away from real users and money, and then reconciled into the real live product. Isolation is a temporary safety and verification boundary, not a place where fixes may be left behind. A test fixture passing does not fix production. A production fix is not complete merely because it exists in source or staging.

## Decision

The permanent operating rule is:

**BUILD REAL. TEST ISOLATED. PROMOTE THE EXACT FIX. VERIFY REAL.**

1. **Build the real implementation.** Fix defects in DeGame's canonical source, domain services, APIs, migrations, provider adapters and clients. Never create fake production behavior, mock success paths, hardcoded provider assumptions or fixture-only fixes to satisfy a test.
2. **Test in isolation.** A dedicated, production-architecture-mirroring DeGame staging environment may be used for persistent pre-release acceptance, and short-lived isolated environments may be used for destructive, experimental, seeded-demo and lifecycle tests. Neither is a production runtime or deployment dependency. Isolation must have its own database, test identities/accounts, storage, payment sandbox/provider credentials, queues/events and demo content. It must not share production customer data, financial records, secrets or destructive resources.
3. **Test realistic contracts and journeys.** Mirror production schema, migration state, RLS/RBAC, roles/grants, provider capability contracts, configuration shape, API versions, event/worker behavior and web/mobile journeys. Seed only clearly labelled demo/test data in isolated environments. Mocks may be used only at explicit external boundaries when a real sandbox is unavailable; label the boundary and do not claim the journey is fully verified.
4. **Reconcile before promotion.** After an isolated test exposes a defect, apply the fix to the canonical DeGame source—not only to the fixture or isolated environment. Reconcile/unify the tested change with current main, remove duplicate or temporary implementations, and ensure the exact source artifact that passed testing is the artifact selected for promotion. If the fix was first prototyped in isolation, port it into canonical source, then rerun the required tests against that canonical commit before promotion.
5. **Promote promptly, not indefinitely.** Once the canonical-source commit passes the applicable amended ADR-017 risk-tier verification gates and release/safety checks, promote that exact commit/build and its reviewed forward-only migrations through the deployment process without leaving the fix stranded in staging. “Immediately” means the next eligible controlled promotion after verification—not bypassing approvals, security checks, migration safety, legal/rights gates, provider readiness, backup/recovery or release controls.
6. **Verify the real product after promotion.** Read back the deployed commit/build, live configuration, database schema/migration ledger, permissions and relevant runtime behavior. Exercise the real user journey with safe, non-destructive probes. Verify failure/denied paths where safe. Record production evidence separately from staging evidence. A staging pass or green CI alone never proves production completion.
7. **Close temporary isolation.** After evidence is captured and promotion disposition is recorded, destroy short-lived disposable environments, seeded demo records, temporary accounts, test secrets and temporary resources; revoke credentials and confirm cleanup. Retain only the evidence required for audit. Do not destroy the permanent staging environment: it is a durable, separately governed pre-production mirror.
8. **No stranded fixes.** A fix is not complete while it exists only in a local branch, temporary environment, fixture, staging deployment or mock. Track every tested fix through canonical-source reconciliation, promotion and live read-back. If promotion is blocked, record the exact blocker and keep the issue open; never label it production-fixed.
9. **No unsafe automatic production mutation.** This ADR does not authorize destructive production tests, real-money transactions, real customer communications, customer-data fixture mutation, provider activation, irreversible DDL or production data deletion. Those remain separately approval-gated. Use provider sandboxes and isolated test identities for financial and lifecycle acceptance.
10. **Staging is a roadmap requirement.** Establish a permanent DeGame staging environment that mirrors production architecture while remaining independently provisioned and isolated. Do not claim it exists until its database, auth/test accounts, storage, payment sandbox, queues/workers, provider configuration, demo catalogue, mobile endpoints, observability, access controls, backup/cleanup and deployment promotion path are implemented and verified.

## Promotion evidence record

For every slice, record canonical source commit and exact files read back; isolated environment identity, architecture parity, seed/fixture identifiers and cleanup result; T1–T5 + PG evidence and any mocked external boundary; promotion artifact/build ID, migration identifiers and deployment result; live read-back of source/build, configuration, database and relevant runtime journey; residual blockers, rollback/recovery path and final status.

Use explicit states: **ISOLATED-TESTED**, **CANONICAL-SOURCE-RECONCILED**, **PROMOTED**, **LIVE-VERIFIED**, **CLEANED-UP**, or **BLOCKED**. A slice is production-complete only after LIVE-VERIFIED. ISOLATED-TESTED alone is never completion.

## Consequences

Temporary isolation becomes a controlled stage in the delivery pipeline, not an alternative product implementation. A permanent staging environment is a useful, separately governed verification capability, but it is not a prerequisite for production build, deployment, startup or runtime. Promotion work is part of every slice's acceptance criteria and must use the canonical production release path. Existing source, staging and production states must be reconciled without rewriting history or weakening existing security controls.

## Verification

Governance acceptance requires exact-commit read-back of this ADR and all linked control updates. Environment creation and production runtime behavior remain unverified until implemented and evidenced separately.


## Founder clarification — live DeGame is the sole operational source of truth; isolation is never a deployment dependency

**LIVE DeGame is canonical.** The real DeGame source repository on `main`, its approved production configuration and the existing canonical live DeGame database are the sole authoritative product/runtime source of truth. Test fixtures, PGlite, local databases, ephemeral databases, staging databases, mocks and isolated environments are never authoritative and must never become required dependencies of the live application or production deployment.

- Production build, deployment, startup, runtime, migrations and normal user journeys must not ask users/operators to connect an isolated test environment, require an isolation database, or depend on PGlite. No production runtime config, secret, connection string, schema, auth identity, storage, queue, payment or API dependency may point to an isolated test environment.
- **PGlite is not an application/runtime/production database and must never be a required deployment dependency.** It may be used only as an explicitly optional, test-only utility if its limitations are understood; it cannot replace PostgreSQL verification, canonical live DB truth or real runtime checks. Prefer the same PostgreSQL engine/contracts in isolated verification when database behavior matters.
- Isolation exists only to safely exercise tests and experiments. It is a consumer of the canonical source/contracts, not a provider or source of truth for production. It must not become a runtime service that DeGame needs to boot, deploy, authenticate, transact or serve customers.
- The production deployment artifact must be self-contained with respect to test isolation: it receives only approved production runtime configuration and connects only to the canonical production services/adapters. No staging/test URL, test key, fixture switch or isolation connection may leak into production configuration or bundles.
- A promotion moves the exact verified canonical source/build and reviewed forward-only changes through the deployment process. It does **not** promote an isolated database as the production database, import demo records into production, or make production depend on staging. Production data and live state remain canonical; schema changes are applied through the separately approved production migration path and immediately read back.
- Permanent staging, when established, is an independent optional pre-production verification environment. It may help prove a candidate, but its availability or connection must not be required to build, deploy, start or operate production. If staging is unavailable, production remains operational; release policy may hold a risky release pending evidence, but must never request a production connection to staging.
- Any deploy workflow that prompts to connect PGlite, local DB, staging DB or another isolation environment as a production dependency is a defect: stop, remove that dependency from the production path, and verify the real production configuration before continuing.
- Never use isolation to make an unimplemented production contract appear complete. Implement the real code in canonical source, test the same code/contracts in isolation, then verify the deployed live behavior. No fake production adapters or fixture-only fixes.

This clarification takes precedence over any wording in ADR-022, ADR-021, the master prompt, verification protocol, queue or deployment instructions that could imply that staging/isolation is the production source of truth or a required runtime/deployment connection. Existing protections against destructive production tests and unauthorized production mutations remain binding.
