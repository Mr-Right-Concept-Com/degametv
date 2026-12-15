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
