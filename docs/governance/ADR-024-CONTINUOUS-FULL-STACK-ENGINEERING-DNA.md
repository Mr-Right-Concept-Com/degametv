# ADR-024 — DeGame Continuous Full-Stack Engineering DNA Until Launch

**Status:** Accepted — explicit founder direction, 2026-12-21.  
**Scope:** Every DeGame feature, defect, refactor, migration, integration, client, service, operational capability and release from acceptance of this ADR until the founder explicitly declares DeGame launched.  
**Applies to:** All human contributors, AI coding agents, automations, delegated tools and implementation workflows.  
**Execution authority:** Canonical DeGame repository `Mr-Right-Concept-Com/degametv`, branch `main`. The connected Lovable project is explicitly outside scope and must remain untouched.

## Context

DeGame must be engineered as one coherent, continuously reconciled product—not as disconnected frontend tickets, backend tickets, database tasks or visual prototypes. Features routinely cross routes, components, API contracts, domain services, persistence, authorization, events, providers, notifications, mobile clients and operations. Building these layers in isolation allows schema drift, dead controls, missing navigation, broken permissions, duplicated domain logic and incomplete user journeys to accumulate.

The founder requires the working method to be part of DeGame's permanent engineering DNA through launch: frontend and backend progress together; database changes are designed and reconciled with the feature; every surface is wired to canonical contracts; defects are repaired at their root; responsive product quality is continuous; and external providers remain replaceable and credential-independent until activation is authorized.

This ADR establishes an execution discipline. It does not claim that the discipline, any feature, migration, provider, environment or product journey is already implemented or verified.

## Decision

The binding engineering principle is:

**BUILD THE WHOLE FEATURE. RECONCILE CONTINUOUSLY. VERIFY THE REAL JOURNEY.**

### 1. Vertical full-stack feature slices

1. Plan and deliver work as user-outcome vertical slices, not isolated frontend/backend/database projects.
2. For each feature, inspect and reuse the canonical domain model, routes, components, APIs, services, persistence, policies, events, workers, providers and tests before creating anything.
3. Implement the frontend and backend together as one coordinated slice. Define or update the typed API/domain contract first; then wire the actual user interaction through server-side domain logic to persistence and back to the visible result.
4. Include all applicable loading, empty, success, pending, failure, timeout, retry, denied, recovery and lifecycle states. A visible control is not complete until its action is connected, authorized, observable and tested.
5. Trace the feature across every affected DeGame surface: public web, authenticated viewer, Studio, Admin, PWA, Expo/native clients, email/push/in-app notifications, playback/live surfaces and operational tooling. Implement only the surfaces relevant to the feature, but explicitly record parity gaps and excluded clients.
6. Do not create duplicate registries, APIs, identity stores, wallets, ledgers, ticket systems, entitlement systems, event buses, notification systems, provider control planes or business services. Extend and reuse the canonical system.

### 2. Continuous database and migration reconciliation

1. Treat schema, constraints, indexes, triggers, functions, grants, RLS/FORCE RLS, generated types and application contracts as one feature boundary.
2. Inspect the exact current schema, migration history and authorization model before designing a DB-dependent change. Never infer schema from stale generated types, old migrations, screenshots or an assumed baseline.
3. Design a reviewed, forward-only, reversible-where-possible migration alongside the feature code. Keep the migration and its matching application change in the same vertical slice; do not accumulate an unbounded backlog of unintegrated schema changes.
4. Validate migration ordering, naming, dependencies, idempotency, lock/availability impact, data preservation, rollback/recovery and compatibility with deployed application versions. Prefer safe expand/backfill/contract for breaking changes.
5. Exercise destructive, seeded, lifecycle and payment-sandbox tests only in approved isolated PostgreSQL/Supabase environments. Never use real customer, identity, ticket, wallet, payment, entitlement, creator or financial records as fixtures.
6. Production migration application remains subject to the current migration-history reconciliation, ADR-017/021/022/023, exact reviewed migration evidence, backup/recovery, release controls and any required explicit approval. This ADR does not authorize production DDL, migration repair, history mutation, reset, `db push` or data mutation. When production application is blocked, keep the feature's DB promotion BLOCKED; continue only independent work that does not assume the missing schema.
7. Immediately after any authorized schema promotion, read back the live schema, migration ledger, grants, RLS/policies and relevant non-destructive behavior. Never claim a migration ran based only on a file, generated type, CI result or dashboard status.

### 3. Continuous contract and integration reconciliation

For every slice, reconcile the complete chain:

**UI/route → typed client → versioned DeGame API/action → authorization → domain service → canonical persistence → event/worker/provider adapter → user-visible result.**

Continuously check and repair:
- schema/API/type drift, request/response validation and version compatibility;
- route registration, navigation links, deep links, redirects and not-found behavior;
- component state, forms, buttons, menus, dialogs and keyboard/accessibility behavior;
- authentication, session lifecycle, RBAC, RLS, tenant isolation and ownership checks;
- idempotency, concurrency, retries, timeouts, webhook verification/deduplication and recovery;
- event/worker delivery, notifications, receipts, email, push and in-app state;
- cross-client identity, entitlement, ticket, playback and lifecycle consistency;
- logging, auditability, metrics, error reporting and operator recovery.

A successful compile, rendered screen, HTTP 200, mocked response or present database object is not proof that the chain works. Missing links must be fixed or explicitly marked BLOCKED/UNVERIFIED with their exact dependency.

### 4. Immediate root-cause repair and bounded execution

1. When verification or integration exposes a defect, identify and fix the root cause in canonical DeGame source. Do not hide it with a UI workaround, weakened policy, fake success, duplicate adapter or test-only patch.
2. Re-run the narrow failing check and the relevant regression suite before advancing.
3. Use bounded diagnosis and repair attempts. After two materially different unsuccessful root-cause attempts, stop speculative retries, preserve evidence, state the blocker and choose a different independent slice or request the missing decision/access.
4. Do not repeatedly trigger expensive CI, deployments, provider calls or database operations without a specific hypothesis and a reason the next run can add evidence. Prefer focused local checks; use existing release workflows deliberately. Do not create workflow fan-out or spend GitHub Actions minutes merely to simulate progress.
5. Keep each slice small, single-file-per-commit as required by repository governance, and stop-the-line: record an evidence-backed disposition before starting the next dependent slice.

### 5. Experience and responsive quality

1. Follow the accepted DeGame Premiere Night design system and product identity. The founder's Monzo-inspired clarity and Bento-style modular composition are interaction/layout references, not permission to copy proprietary assets or abandon DeGame's approved visual identity.
2. Design each relevant journey as a coherent hierarchy of clear information, obvious next actions, restrained visual density, consistent spacing, typography, state and feedback.
3. Build mobile-first and adapt deliberately to narrow phones, large phones, tablets, laptops and wide desktop layouts. Avoid merely shrinking desktop screens.
4. Verify touch targets, keyboard navigation, focus, contrast, semantic structure, loading/empty/error states, reduced motion and accessible announcements. Responsive and accessibility checks are part of feature acceptance, not a later polish phase.
5. Use real catalogue, event, account and lifecycle data. Clearly label any isolated demo data; never present fixtures or fabricated metrics as live product truth.

### 6. Vendor and provider independence; credentials may arrive later

1. Product and domain behavior must remain vendor/provider-agnostic. Use DeGame-owned typed capability ports, the existing Provider Fabric/registry and existing Vault/secret-reference system.
2. Keep vendor SDKs, wire formats, webhook signatures, URLs, credentials and provider-specific logic inside isolated adapters. No vendor-specific branching in UI or domain logic, no hardcoded provider selection, and no provider-shaped public API.
3. Build the complete adapter, normalized outcomes, capability declaration, validation, health reporting, failure handling, idempotency and conformance tests before credentials are supplied wherever the provider's public contract permits.
4. Provider selection, credentials, secret references, account setup, legal/rights terms, quotas and activation are separate runtime configuration/operations steps. Ask the founder/operator to select or authorize a provider when a real choice is required; never silently choose or activate one.
5. Store secret values only in the approved server-side Vault/secret manager. Source and database business records may hold opaque references, never secret values. No secret in frontend bundles, logs, fixtures, commits or generated artifacts.
6. Missing credentials must block live activation and real provider E2E—not the implementation of a provider-neutral integration boundary. Report adapter implementation, configuration readiness, credentials, health and live certification as separate states.
7. A provider swap must not require rewriting feature/domain logic or rebuilding the frontend when the architecture contract permits runtime configuration.

### 7. Build, test, promote and verify

1. Canonical DeGame source on `main` is the implementation authority. Build real product behavior there.
2. Use realistic, isolated environments for destructive tests, seeded demos, lifecycle tests, provider sandboxes and real-money-adjacent scenarios, in accordance with ADR-022/023. Isolation is never a production runtime or deployment dependency.
3. Reconcile the exact tested fix into canonical source and rerun required checks against the exact commit before promotion.
4. Promote only the exact reviewed source/build and approved forward-only migration through controlled release gates. Do not strand fixes in staging or temporary environments.
5. After promotion, verify the actual live DeGame build, configuration, schema and relevant user journey with safe non-destructive probes. Production completion requires LIVE-VERIFIED evidence.
6. Temporary test environments, fixtures, accounts and credentials must be cleaned up and revoked after evidence capture. Permanent staging, if established, remains isolated and optional to production runtime.

### 8. Mandatory verification and honest status

Amended ADR-017 remains binding. Every slice follows the risk-proportionate verification matrix in `VERIFICATION_PROTOCOL.md`; the applicable T1–T5/PG layers are selected by actual impact:
- **T1:** exact repository/source and commit read-back;
- **T2:** independently executed static, security, dependency, test and build checks;
- **T3/PG:** actual PostgreSQL schema, migration, grants, roles, RLS and behavior when the database contract is affected;
- **T4:** real functional, authenticated, denied, failure, retry, idempotency and cross-tenant tests as applicable;
- **T5:** actual local/authorized runtime and end-to-end observation.

CI, GitHub Actions, deployment dashboards, mocks and screenshots are supplementary evidence only. Record exact SHA, paths, commands, exit codes, test IDs, DB read-backs, runtime observations, skipped checks, limitations and next action in the governance ledger/state. Use DOCUMENTED, IMPLEMENTED, PARTIALLY IMPLEMENTED, BLOCKED, UNVERIFIED, VERIFIED and PRODUCTION-CERTIFIED accurately. Missing access is not a pass.

### 9. Scope isolation and non-interference

- This ADR applies to the DeGame repository and DeGame-controlled systems only.
- The connected Lovable project must not be opened, edited, built, deployed, configured, queried, integrated or used as a dependency under this ADR.
- DeGame may independently implement comparable engineering workflows and capabilities in its own source. Do not import Lovable branding, proprietary code, private project state or assumed APIs.
- No production payment, refund, payout, customer communication, provider activation, destructive operation or irreversible data/schema mutation is authorized by this ADR.

## Alternatives considered

- **Frontend-first or backend-first handoffs:** rejected because they allow contracts and user journeys to drift.
- **Big-bang integration at the end:** rejected because defects compound and become expensive to isolate.
- **Documentation-only process:** rejected because the discipline must govern actual code, schema, tests, release and operations.
- **Hardcoded provider now, abstraction later:** rejected because it creates avoidable lock-in and rebuild requirements.
- **Unbounded autonomous repair loops or CI fan-out:** rejected because they waste resources and can conceal unresolved root causes.
- **Using the Lovable project as a build/runtime dependency:** rejected; DeGame must remain independently owned and operable.

## Consequences

Every new feature is planned, implemented, tested and accepted as an integrated vertical slice. Frontend, backend, database, provider and operational work can proceed concurrently only when their contracts and dependencies are explicit; parallelism must not bypass the stop-the-line evidence gate. Database migrations are continuously prepared with features but production application remains approval- and evidence-controlled. Provider adapters can be implemented before credentials arrive, while activation remains gated. Responsive experience, accessibility, navigation and real user outcomes are continuous acceptance criteria.

Existing code is not retroactively certified by this ADR. Existing blockers, migration history, incomplete journeys and provider readiness remain governed by the latest source-of-truth overlay, QUEUE, STATE and LEDGER. This ADR does not supersede ADR-017, ADR-022 or ADR-023. It clarifies the continuous full-stack execution method and supersedes any older execution wording that encourages isolated frontend/backend delivery, deferred contract reconciliation or end-of-project integration.

## Migration and adoption plan

1. Add this ADR to the ADR register and Control Index and bind it into the repository's agent/master execution instructions.
2. Reconcile the current QUEUE into vertical feature slices without discarding its order, dependencies or historical statuses.
3. Apply this ADR to the next eligible slice after baseline/control preflight; do not use adoption as permission to bypass current migration, provider, production or verification blockers.
4. Update relevant product contracts incrementally as each vertical slice is implemented; avoid duplicating existing API, Provider Fabric, design or domain contracts.
5. Review compliance at each slice checkpoint and at release readiness. The founder may supersede or end the launch-duration mandate only through a later accepted ADR.

## Security and data implications

Preserve canonical identity, payment, ticket, entitlement, wallet, immutable ledger, settlement, RLS/RBAC, audit and tenant-isolation boundaries. Apply least privilege, server-side authorization, secret isolation, signed webhook verification, idempotency, safe retries and data minimization. Do not weaken controls to make tests pass. All live database verification defaults to read-only/non-destructive.

## Verification evidence

This ADR is a governance decision, not implementation or production evidence. Acceptance requires exact-commit read-back of this ADR and each linked control update. T1 documentation read-back is required; database/runtime checks are not applicable to the document-only decision. Product conformance must be demonstrated separately for every subsequent slice under ADR-017.
