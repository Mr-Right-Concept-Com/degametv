# DeGame Verification Protocol

**Product:** DeGame | **Domain:** `degame.tv`  
**Purpose:** Establish reproducible evidence for implementation, integration and release claims.

## 1. Evidence standard

A claim is verified only when reproducible evidence identifies the exact commit, command/test, result and limitations. Documentation, a green build, a successful HTTP response, a queued job, a UI screenshot or the presence of a route/table alone does not prove a production capability.

Use these distinct states:
- DOCUMENTED — target or policy exists in documentation.
- IMPLEMENTED — source implementation exists and has been inspected.
- PARTIALLY IMPLEMENTED — some but not all required journey/contract is present.
- BLOCKED — a named dependency or access restriction prevents completion.
- UNVERIFIED — evidence is incomplete or absent.
- VERIFIED — required exact-commit T1 and T2 checks pass.
- PRODUCTION-CERTIFIED — release gates, operational readiness, legal/commercial approvals and real-system evidence all pass.

## 2. T1 — Local/repository verification

- Run repository-documented install, lint, typecheck, unit/integration and build commands.
- Run focused tests for the changed domain and negative authorization/failure cases.
- Validate migrations, rollback/replay behavior and schema/type consistency.
- Inspect secrets, provider boundaries, RLS/RBAC, idempotency and logs as relevant.
- Verify accessibility and responsive behavior for UI changes.
- Verify design tokens and runtime branding; no hardcoded brand/provider assumptions.
- Record exact commands, exit codes, environment/toolchain and skipped checks.

## 3. T2 — Exact-commit verification

- Fetch changed files at their exact commit and verify content.
- Verify migrations and generated artifacts correspond to that commit.
- Verify CI results and relevant integration evidence.
- Run applicable browser/app E2E and real database/API/provider integration tests.
- Exercise the end-to-end user journey, including failure, denied, pending, retry, expiry and recovery paths.
- Verify runtime/deployment behavior when access exists.
- Record exact SHA, test IDs, logs/evidence references and unresolved limitations.

T2 is not satisfied by compilation, mocked responses, a queued job, HTTP 200 alone or a screenshot alone. If live credentials, database access, test accounts or external systems are unavailable, run the strongest safe substitute and mark the corresponding T2 gate BLOCKED/UNVERIFIED.

## 4. DeGame product-specific gates

- Canonical identity, catalogue, event, media, ticket, payment, entitlement, wallet, immutable ledger, settlement, notification and provider systems are reused; no duplicate domain systems.
- Guest-first checkout is possible for eligible products without mandatory registration; account claim is verified and does not duplicate tickets or silently merge identities.
- Payment-confirmed entitlements only; server-side pricing; idempotent payment and webhook reconciliation; refunds/reversals reconcile to immutable ledger.
- One canonical ticket/pass is consistent across email, event page, My Seats and supported mobile clients.
- Playback checks payment/entitlement, lifecycle, time window, territory, age, device/concurrency and revocation server-side.
- Creator/business Studio access follows application, required KYC/KYB, approval and permission grant.
- Provider-confirmed live lifecycle, signed webhook validation, deduplication, retry and recovery.
- Recording → replay → VOD → expiry transitions are tested, including scheduler/job failure.
- Chat and moderation permissions are enforced; public broadcast chat remains separate from support chat.
- One wallet, one immutable ledger, one settlement/payout engine and one universal gifting/tipping engine.
- Purchased coins are distinguished from promotional/earned rewards; financial balances are not silently mutated.
- External Twitch/Kick/YouTube metrics are distinguishable from DeGame-native metrics; external integrations are optional.
- Provider-backed capabilities remain disabled/unproven until credentials, terms, quotas, health and integration evidence exist.
- Branding, providers, domains, fees, policies and feature modules are runtime-configurable where specified; secrets remain server-side.
- Watching, Studio and Admin share one shell while enforcing mode entitlements and RBAC.
- The Premiere Night design system is verified across public Home, title/event microsites, checkout, ticket, screening room, channel, My Seats, Studio and Admin; lifecycle/countdown data is real and accessible.
- Relevant competitor capability parity is reported per capability with evidence; no blanket parity claim.
- Legal, rights, financial, privacy and owner approvals are explicit gates, not inferred from code.

## 5. Required E2E acceptance journeys

Use `docs/product/MASTER_PRODUCT_SPEC.md` section 23 as the canonical journey list. At minimum cover guest and registered purchase, account claim, ticket email failure, pending/duplicate/refund payment, protected playback denial, Creator/Business verification, content creation/publishing, browser and encoder live, reconnect, recording/replay, chat/moderation, follows/discovery, memberships/gifts/settlements, external integrations, Admin governance and cross-device continuity.

## 6. Release decision

Release is GO only when all critical gates pass and no unresolved P0/P1 blocker remains. Provider credentials, legal/rights approvals, financial reconciliation, security, backup/restore, incident response, performance and operational runbooks must be evidenced. Otherwise record NO-GO with reasons. Never claim production readiness from documentation alone.


## 7. Founder-mandated independent verification rule — ADR-017 (mandatory until launch)

This section is binding for every implementation slice, every contributor and every AI agent. It remains active until the founder explicitly declares DeGame launched and supersedes it through a new accepted ADR. This rule is stricter than any abbreviated T1/T2 checklist elsewhere; where they conflict, ADR-017 and this section prevail.

### 7.1 Required independent layers (T1–T5 + PG)

- **T1 — Exact source/repository:** establish repo/branch/HEAD/working tree; inspect baseline; read back every changed file at the exact commit SHA; inspect diff, imports, route wiring, contracts, secrets and architecture boundaries.
- **T2 — Static/release:** execute applicable repository-local lint, typecheck, unit/integration test, production build, security/dependency/license, accessibility and architecture checks. Record exact commands, environment, exit codes and outputs. Do not treat a remote CI result as execution evidence.
- **T3 — PostgreSQL/database (PG):** for any DB-affecting slice, independently inspect actual target schema and migration history; verify roles, grants, RLS and FORCE RLS, policies, constraints, indexes, triggers, functions, ownership and relevant data shape; execute safe behavioural tests for allowed/denied and cross-tenant paths; read back persisted results. A SQL file, generated types or claimed migration application is not proof. If no database contract is affected, state why PG is not applicable. Never mutate production without explicit founder approval.
- **T4 — Functional:** execute focused unit/integration/API and real authenticated browser journeys as applicable, including success, invalid, denied, pending, retry, duplicate/idempotency, expiry and recovery cases. Test actual server-side authorization; UI visibility is not authorization.
- **T5 — Runtime:** launch and exercise the changed application/service in an available local or authorized runtime. Verify real route/API/database connectivity, observable outcomes and relevant logs. If runtime access is unavailable, mark BLOCKED/UNVERIFIED; do not substitute a compile, screenshot or HTTP 200.
- **PG — direct PostgreSQL evidence:** identify the actual database/project/environment and access mode; run read-only inspection and behavioural probes appropriate to the slice; record query intent, result counts/essential values, and independent read-back. Separate local disposable DB evidence from staging/production evidence.

### 7.2 CI and deployment status are not acceptance authority

GitHub Actions, GitHub OIDC bootstrap, Vercel checks/builds/deployments, and other third-party CI/deployment statuses are supplementary telemetry only. They do not establish acceptance and must not replace independent T1–T5/PG evidence. A failed external check does not, by itself, prove source is defective; a green external check does not, by itself, prove the slice works. Diagnose the underlying source, environment, database and runtime directly. Report external statuses only as context.

### 7.3 Stop-the-line slice gate

Do not begin another implementation slice until the current slice has an explicit evidence-backed disposition. A slice may be marked VERIFIED only when every applicable T1–T5/PG gate passes. Otherwise mark PARTIALLY IMPLEMENTED, BLOCKED, UNVERIFIED or NOT TESTED and list the exact missing evidence. No assumed pass, no skipped layer hidden in a summary, no false runtime/database claim, and no weakening security/migration controls to manufacture success.

### 7.4 Mandatory evidence record

For every slice, record:
- slice ID, scope, risk and affected surfaces;
- repository, branch, exact commit SHA and exact-commit source read-back;
- changed paths and concise diff disposition;
- T1–T5 and PG applicability, commands/queries, environment, exit codes, test IDs, logs and results;
- direct DB schema/migration/RLS/grant and behavioural read-back when applicable;
- authenticated/negative-path and runtime results;
- CI/deployment telemetry separately labelled non-authoritative;
- skipped/blocked checks, precise reason, unresolved risks and next action.

Use only honest labels: [SUPABASE-VERIFIED], [STATIC-VERIFIED], [RUNTIME-LOCAL], [UNVERIFIED], BLOCKED and NOT TESTED. This protocol is an acceptance gate, not an aspirational checklist.


## Founder mandate — canonical Supabase runtime, replaceable provider adapter

- DeGame already has its canonical Supabase project and authentication. Reuse the existing project and existing Supabase Auth; do not create a second cloud Supabase project, paid branch, duplicate identity store, or replacement auth system as a prerequisite for development or ordinary authenticated verification.
- Current canonical runtime project is `dxijsbbdtwtbwdaajiyn` (Supabase project `degametv`, ACTIVE_HEALTHY, PostgreSQL 17). Treat this identifier as deployment/configuration metadata only; never hardcode project IDs, URLs, keys, vendor names or credentials in product/domain logic.
- Supabase is the current configured implementation behind the database/auth provider boundary. Keep provider-specific SDKs and configuration confined to the adapter/integration layer; domain features consume stable application ports/contracts. Preserve the existing Supabase Auth user/session lifecycle and existing database/RLS contracts. A future self-hosted PostgreSQL or another provider must be swappable by replacing adapter/configuration, not rewriting product modules.
- Runtime app configuration must be injected through environment/configuration and secret adapters. Public publishable keys may be client-side; service-role/database credentials remain server-side only. Never commit secrets or place privileged credentials in browser bundles.
- Verification policy: use the existing canonical Supabase project for read-only schema/auth/config inspection and explicitly non-destructive integration smoke tests. Run migration replay, SQL security suites and destructive/lifecycle fixtures against the repository's ephemeral local Supabase/PostgreSQL stack (the same Supabase engine and migration contracts), not against production and not against a newly provisioned paid cloud project. Authenticated browser fixtures should use Supabase Auth in that isolated local stack unless a separately approved non-production fixture on the canonical project is available. Do not mutate real user, wallet, payment, ticket, identity or creator data to satisfy tests.
- The GitHub OIDC remote-test-environment control plane and `DEGAME_CI_CONTROL_*` variables are not prerequisites for the normal local-Supabase verification path. Do not configure them to point tests at the canonical production project: the existing `ci-test-environment` function explicitly rejects using its own project as the disposable test target. Reconcile/remove that unnecessary remote-target dependency only after local migration replay and equivalent verification are working; do not weaken safety checks.
- No new Supabase project/branch, database migration, production setting change, or auth mutation is authorized by this mandate. This is an architecture and verification direction, not permission to alter production data.

## Unified live-platform verification additions

For each applicable slice, use ADR-017 T1–T5 + PG and verify:
1. Event lifecycle: draft/publish/schedule/pre-show/live-open/live-gated/ended/processing/VOD-ready/archive plus cancel/postpone/failure, invalid/replayed commands and scheduler failures.
2. Commerce: capacity/seat race, guest and signed-in checkout, reservation expiry, pending/failure/timeout, duplicate/out-of-order webhook, idempotent pass, receipt failure, claim, refund/chargeback/reversal and ledger reconciliation.
3. Playback: allowed/denied, expiry/revocation, territory/age/device, concurrent sessions, stale lease, cache failure, signed-token expiry, network reconnect and background/foreground.
4. Simulcast: OAuth scope, connect, bounded retry/backoff, quota/revocation, teaser cutoff and destination-failure isolation.
5. VOD: recording finalization, transcode/QC failure, rights hold, delayed ready state, included replay, standalone purchase and expiry.
6. Engagement/settlement: role-scoped moderation, abuse/rate limits, truthful metrics, gifts ledger, split snapshot, fees/taxes/refunds/chargebacks/payout.
7. Native: physical iOS/Android purchase return/deep links, protected player, remote push, session revocation, OTA compatibility/rollback and binary upgrade.

Illustrative table names/status enums, Redis scripts, heartbeat values, 4K/DRM claims and provider availability are not acceptance contracts. A mock stream, static QR, client gate, redirect or source-only test cannot pass T4/T5.


## 8. Founder-approved live-database-first verification override — ADR-021

This section supersedes any earlier section of this protocol that directs ordinary verification, migration replay or destructive fixtures to an isolated/disposable/ephemeral database. Do not create or use a separate disposable database as the normal workflow.

- T3/PG database inspection and verification use the existing canonical live DeGame database, primarily through read-only PostgreSQL inspection and safe, non-destructive behavior probes.
- Each DB-affecting feature slice must include its forward-only migration in GitHub with the feature code, apply that migration to the canonical live database during the same slice, then immediately read back schema, migration ledger, roles, grants, RLS, constraints, indexes, routines and relevant behavior.
- Never mutate real customer, identity, wallet, payment, ticket, entitlement, creator or financial records to create test fixtures. Do not reset production, rewrite migration history, weaken security or run destructive tests against live data.
- If a verification case requires destructive fixture semantics, redesign it as a non-destructive contract/read-back proof where possible; otherwise record that exact test as NOT TESTED/BLOCKED. Do not move it to a disposable database.
- Destructive or irreversible live changes remain separately approval-gated with a specific recovery plan. An unsafe migration blocks only the affected DB-dependent slice; independent UI/API work continues.
- ADR-017 T1–T5 + PG, exact-commit read-back and honest evidence states remain mandatory. This override changes the target database/workflow, not the proof standard.


## 9. Build real, test isolated, promote and verify real — ADR-022

This section supersedes ADR-021's conflicting ban on isolated testing. ADR-021's prohibition on destructive production tests and unauthorized live data mutation remains binding.

1. Build the fix in canonical DeGame source; tests must not conceal or replace the production implementation.
2. Test in a realistic isolated environment with separate test identities, database, storage, queues, demo content and payment sandbox. Verify schema, RLS/RBAC, provider contracts and end-to-end web/mobile journeys. Label mocks and untested external boundaries.
3. Reconcile the exact tested fix into current main. If prototyped elsewhere, port it into canonical source and rerun the relevant T1–T5 + PG checks against that exact source commit.
4. Promote that exact tested artifact through controlled release gates as soon as it is eligible. Do not bypass security, migration, backup/recovery, legal/rights, provider, financial or approval gates.
5. Verify after promotion by independent deployed-build/source read-back, live configuration and database read-back, and safe real user-journey probes. Staging/CI evidence is not live production proof.
6. Destroy temporary isolation and clean demo data, test accounts, credentials and resources after evidence capture. Retain audit evidence. Permanent DeGame staging is retained, separately isolated and governed.
7. Track each slice as ISOLATED-TESTED, CANONICAL-SOURCE-RECONCILED, PROMOTED, LIVE-VERIFIED, CLEANED-UP or BLOCKED. Production completion requires LIVE-VERIFIED. A fix left only in fixtures, mocks, temporary environments or staging is not complete.

Permanent production-architecture-mirroring staging is a required capability: separate database, test auth/accounts, storage, payment sandbox, queues/workers, provider configuration, demo catalogue, mobile endpoints, observability, access controls, cleanup and promotion path. Its existence must not be claimed until verified. This rule does not authorize real-money transactions, customer-data fixtures, destructive production tests, irreversible DDL or production deletion.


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

## 2026-12-21 — Cost-aware CI execution guard

- The full repository suite in `.github/workflows/verify-all.yml` is manual-dispatch-only. It is a 90-minute maximum job that starts local Supabase, installs Chromium and runs lint, typecheck, build, Deno tests, Playwright, migration lint and pgTAP.
- Do not trigger it for each small commit. Dispatch once against the final candidate after the changed migration baseline and code are ready. Do not rerun unless a code/config change or an independently reproducible test failure justifies it.
- This policy does not lower thresholds or turn skipped checks into PASS. No release certification without a successful exact-commit run.
- Edge Function deploy workflow remains push/path-scoped; group all related Edge Function edits in one commit to avoid sequential deployment churn.


## 8. Founder execution and workflow budget rule — 2026-12-25

- Continue using the established T1, T2, T3, T4, T5 and PG layers above; do not collapse them into a single workflow or treat Actions as a substitute.
- Do not dispatch GitHub Actions for routine implementation, intermediate validation or exploratory debugging. Run .github/workflows/degame-source-verification.yml only once the exact release candidate is ready for the final production-certification checkpoint, then review every gate and artifact. It is manual-dispatch only.
- Do not add push-triggered or broad recurring workflows without a separate documented cost/trigger review. Keep CI minutes and infrastructure usage controlled.
- GitHub API read/write and Supabase SQL access do not constitute local source execution, browser testing or runtime evidence. When no executable checkout/runtime is available, mark the applicable T2/T4/T5 gates BLOCKED or UNVERIFIED and continue only with safe, bounded source/control reconciliation.
- Finalization scope and closure checklist are governed by [FINALIZATION_MANDATE_2026-12-25.md](./FINALIZATION_MANDATE_2026-12-25.md).
