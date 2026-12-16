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
