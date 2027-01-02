# DeGame Execution Queue — Obi 22-step vertical implementation

**Repository:** `Mr-Right-Concept-Com/degametv` · **Branch:** `main`  
**Execution mode:** founder-authorized source implementation on `main`, one file per commit, read-back after each write.  
**Obi acceptance authority:** `docs/product/OBI_END_TO_END_CREATOR_CASE_STUDY.md`.  
**Status:** ACTIVE — source implementation is incremental; no 22-step completion claim.

## Active journey map

| Obi step | Capability slice | Source baseline / next proof |
|---|---|---|
| 1 | Discover DeGame | Homepage/catalogue foundations; complete discovery/API/browser/runtime proof |
| 2 | Profile, verification, preferences | Auth/Start/dashboard foundations; verify contact, privacy and notification persistence |
| 3 | Creator/Pages follow and watch | Canonical Page public read + RLS-backed follow/unfollow now source-wired; catalogue association, notification preferences and playback proof remain |
| 4 | Community and multi-guest | RLS-first reaction persistence and reconnect/backoff + visible recovery committed (`1316b5f`, `3c6058f`, `ca55834`); RLS, moderation, reports, rate limits, guest roles and multi-guest runtime proof remain |
| 5 | Purchase/claim pass | Canonical entitlement view and pass API; provider confirmation, receipt, guest claim and native pass proof remain |
| 6 | Ticketed live/replay | Guest claim now offers verified-email magic-link sign-in and preserves the one-time claim across callback tabs; server claim/playback, delivery, rights/expiry and replay runtime proof remain |
| 7 | Gifts and tips | Contribution/gift foundations; distinct product receipts and immutable-ledger reconciliation remain |
| 8 | Membership/subscriptions | Billing/entitlement contract and renewal/cancel/reversal E2E remain |
| 9 | Creator application | Existing onboarding/review; identity and case lifecycle proof remains |
| 10 | Authorized Studio access | Server grants/RBAC; positive, denied, revocation and tenant isolation proof remain |
| 11 | Short-form and VOD publishing | Shared media ingestion/rights/QC/catalogue; full publish/readback proof remains |
| 12 | Vertical/mobile IRL live | Shared broadcast lifecycle; mobile ingest, guests, chat, moderation and reconnect remain |
| 13 | Paid VOD | Canonical checkout/entitlement/playback; provider and rights proof remain |
| 14 | Recurring shows/faith programming | Scheduling/outbox/replay integration and delivery proof remain |
| 15 | Ticketed premiere | Sale windows, tiers, seat/pass, claim and protected playback proof remain |
| 16 | Challenge/competition production | Collaborator, event-control, moderation and settlement proof remain |
| 17 | Artist/performance event | Rights-cleared music use by exact surface/territory/term; no publishing scope |
| 18 | Page/team/org | Live migration `20261220010000` is applied; Studio can create/connect a canonical Page and public handle/follow are source-wired. Page metadata editing, ownership transfer, invitations, Page-scoped roles/revocation and runtime proof remain |
| 19 | Analytics | Earnings view now labels server wallet projection provenance (`3d81856`); product-specific analytics and fee/reserve/refund source breakdown remain |
| 20 | Financial closeout/payout | `wallet_balance_by_currency` remains the sole displayed balance source; payout eligibility explanation added (`3d81856`); server-side eligibility evidence, fee/refund reconciliation and provider settlement tests remain |
| 21 | Creator organisation operations | Recurring catalogue/events/team/audience continuity remains |
| 22 | Web/PWA/native continuity | Read-only source harness added (`a268ef3`, `97b6966`); Expo/PWA parity, native checkout/deep links/push/OTA/playback and physical-device proof remain |

## Execution rules
- Implement connected vertical slices; inspect and reuse existing contracts before adding code.
- No duplicate identity, Page, catalogue, media, ticket, entitlement, wallet, ledger, notification or provider system.
- Provider/host/storage/DNS/media/payment vendors remain replaceable behind capability adapters. No hardcoded credentials, hosts, provider endpoints or project IDs in domain logic.
- Do not fabricate data, payment success, health status, entitlements, metrics, rights or identity verification.
- Do not mutate production migration history, perform destructive DB operations, activate providers, move funds or deploy functions without their specific approval and safe verification plan.
- No unnecessary broad CI/workflow dispatches. One file per commit and exact-main read-back after every write.

## Hard external gates (not blanket blockers for independent source slices)
- Migration-history/hash reconciliation remains governed by the current source-of-truth overlay; no reset/repair/db push.
- Real payment/email/media/push provider credentials and operation tests remain external dependencies. Existing invalid test credentials are not usable.
- Guest live authorization, live chat/moderation, Page backend, canonical finance/payout and native OTA/device acceptance require real contracts and/or approved environment readiness.
- No production deployment, customer communications, payment/refund/payout, provider activation or device release is authorized by this queue.

## Current source-sweep checkpoint (2026-12-21)

- Community realtime reconnect/recovery source is committed and read back; it is not a live RLS or multi-guest certification.
- Earnings provenance/payout wording is committed; the numeric wallet projection remains server-derived and no browser-side balance or parallel ledger was introduced.
- `scripts/verify-obi-22-e2e.mjs` is a read-only source gate, exposed as `npm run verify:obi`. It has been committed and read back but NOT EXECUTED. Its PASS_* checks are source-presence assertions, not API/SQL/runtime tests.
- Canonical Page migration is present in the live ledger (301 migrations; latest `20261220157000`). Public storefront reads `pages`, published titles from `public_content_catalog`, and follows/unfollows through existing RLS policies. Studio Organization now creates, connects and edits a Page; create/connect are restricted to the Studio owner. Zero Page records currently exist in production. This is source implementation, not E2E certification.
- Payment product convergence, Studio capability enforcement, complete rights/media lifecycle, Page-team invitations/revocation and native runtime parity are not closed by this sweep.
- Paystack remains disabled and not live. No provider, production database, customer funds, Edge Function deployment or physical device was changed.

## Verification ledger
For every slice record exact source SHA, T1 read-back, applicable T2 checks, T3/PG schema/RLS evidence, T4 positive/denied/failure/retry/idempotency/recovery tests and T5 runtime/device evidence. Missing evidence is NOT TESTED or BLOCKED, never PASS.

## Current implementation checkpoint — 2026-12-21

- **Public Page:** `src/routes/creator/$slug.tsx` now reads canonical Page metadata from the live `pages` contract and supports follow/unfollow using the existing `follows` table and RLS. No follower counts are fabricated.
- **Studio Page:** `src/components/studio/CanonicalPageManager.tsx` creates a Page linked to the approved Studio account or connects an existing unlinked Page. The database owner trigger creates the initial Page owner membership. `StudioOrganizationPage` now mounts this manager.
- **My Seats:** current API and dashboard source already use `user_ticket_entitlements`, the live security-invoker projection for screening and live passes. This source defect is corrected; guest claim/playback continuity remains open.
- **Least privilege:** live grants are broader than intended despite RLS. Forward migration `20261221100000_harden_page_and_entitlement_grants.sql` was added and hardened to revoke anonymous execution of the SECURITY DEFINER Page-role helper while preserving anonymous public Page reads; NOT applied. Staging test and approval are required before applying.
- **Obi harness:** added source assertions for Page wiring, viewer entitlements and privilege migration; Flutter preservation now compares all 207 tracked files under `native/` against the audited baseline. Harness NOT EXECUTED.
- **No runtime claims:** no build/typecheck, authenticated E2E, pgTAP, migration application, Edge redeploy, provider activation, payments, payouts, production deploy or device release was performed.

- Studio Page management now supports owner-controlled metadata updates; verification remains review-controlled and cannot be self-assigned. Public storefront hides suspended Pages and offers follow-status retry.
- Supabase advisor returned no critical findings; warning set includes disabled leaked-password protection, other SECURITY DEFINER exposure notices, RLS initplan performance and GraphQL visibility. Do not blanket-revoke functions used by legitimate public RLS policies; review each contract.
- The public Page now lists published content from the canonical catalogue and links to existing content routes. It does not fabricate follower counts or Page-owned content.
- Page manager now supports metadata edits and owner-gated create/connect. Page verification remains exclusively controlled by the existing review workflow.
- Guest live claim now offers a passwordless verified-email sign-in/create-account path using the purchase email, then resumes the one-time claim RPC after auth. The one-time token is kept out of the URL and cleared from browser storage after claim. This is source-only; Supabase Auth email delivery and live claim acceptance are not yet tested.


## 2026-12-21 — P0 migration unblock and next dependency gate

- **DB-BRIDGE-001 — FIXED at migration layer:** malformed PL/pgSQL function terminator corrected; canonical event/payment-intent/ledger schema and deferred ledger integrity migrations applied and read back from the live database. Evidence: `docs/governance/LEDGER.md`, section DB-BRIDGE-001.
- **DB-BRIDGE-002 — OPEN / P0:** map existing `guest_payment_orders`, `live_payment_orders`, `payment_webhook_events`, `payment_reconciliation_jobs`, `wallet_ledger`, `personal_wallet_ledger` and `event_settlement_holds` to the new payment-intent and journal contracts. Preserve current order fulfilment and wallet truth; no parallel source of truth. Acceptance: idempotent source reconciliation, ordered/out-of-order webhook handling, amount/currency verification, exact ledger bridge, compensating reversal, and read-only reconciliation proving zero unexplained difference.
- **EVT-001 — OPEN / P0:** backfill/bridge existing screenings and live_streams to canonical events only after ownership, uniqueness, lifecycle and rollback mapping are proven. No duplicate event records.
- **STUDIO-001 — OPEN / P0:** six-step Studio draft/publish workflow must reuse existing Studio identity, approval, content, screening/live stream, Page, provider and design-system contracts. Build only after source/route inventory and API contract review.
- **Do not advance to P1/P2** until DB-BRIDGE-002 and the current Stage 1/2 acceptance gates are closed with ADR-017 evidence. Redis/CDN/DRM/simulcast and payout/reminder work are dependency-gated, not represented as complete.
- **Vercel:** retain post-quota deployment hold; do not trigger a build/deployment during rate limiting.


- **DB-SEC-002 — FIXED at database grant layer:** internal ledger trigger functions no longer have PUBLIC/anon/authenticated EXECUTE. Service-role execution and trigger behavior were rechecked after migration `20261221051057`; see LEDGER entry DB-SEC-002.
- **Current gate:** do not advance to dependent payment integration until the database slice receives local T2 migration replay/lint and exact-main read-back is reconciled with the live migration ledger. The new journal remains isolated from live payment fulfilment until DB-BRIDGE-002 is complete.

## 2026-12-21 — BUILD STANDARDS next-build brief (authoritative continuation)

**Release gate: STOP before P1/P2 implementation until both P0 finance and P0 event/Studio gates have evidence-backed closure.** This is a build-ready specification, not a completion claim.

### P0-A — One-source payment reconciliation bridge

**Goal:** Make the existing payment-order lifecycle authoritative and connect the new journal only as a derived accounting projection in the same database transaction. Do not create a second order, ticket, wallet or entitlement system.

**Reuse:** `guest_payment_orders`, `live_payment_orders`, `payment_webhook_events`, `payment_reconciliation_jobs`, `complete_guest_payment_order`, `complete_live_payment_order`, `screening_tickets`, `tickets`, `event_settlement_holds`, `wallet_ledger`, `personal_wallet_ledger`, the existing payment provider registry/Vault, and the new `payment_intents`/double-entry journal only after a deterministic mapping is approved.

**Required implementation:**
1. Define a source resolver for each existing order kind. Resolve by immutable order UUID and provider reference; never infer a source from an untrusted webhook payload.
2. Store a unique, immutable mapping from (source kind, source order UUID) to one payment intent. The mapping must include expected minor-unit amount, ISO currency, provider key/reference, environment/mode, tenant and the canonical event. Enforce unique source mapping and idempotency in PostgreSQL.
3. Reconciliation worker must verify provider status through the registered adapter, compare exact amount/currency/reference/mode, then invoke one atomic database operation that locks the source order and lease, calls the existing completion contract (or an equivalent shared internal routine), ensures exactly one ticket/entitlement, ensures exactly one hold and wallet-ledger sale, transitions the payment intent, and writes the balanced journal entry. A job must not be marked completed before all source fulfilment and accounting effects commit.
4. Repeated, delayed and out-of-order webhook events must converge on the same order result. Replayed events cannot create a second ticket, wallet credit, hold, payment intent or journal entry.
5. Failed, reversed, refunded and disputed transactions need explicit compensating entries and source status transitions. Never mutate/delete historical postings.
6. Produce an idempotent read-only reconciliation report grouped by source order, provider transaction, currency and tenant: expected order amount, provider-confirmed amount, ticket count, hold amount, wallet-ledger net, journal debit/credit and unexplained difference. Block closeout when any difference is non-zero.
7. Preserve current provider-neutral ports, Vault credentials, Zod input validation, UUID identifiers, service-role-only execution, RLS, tenant checks, audit and rate limits. No provider identifier in domain tables beyond mapping/adapter registry contracts.

**Acceptance tests (all required):**
- same successful webhook delivered repeatedly;
- two distinct webhook IDs for one transaction;
- webhook before/after browser return and reconciliation worker race;
- worker lease expiry, reclaim, stale lease and concurrent workers;
- pending → paid exactly once for guest and authenticated live order;
- exact amount/currency pass; amount mismatch, currency mismatch, wrong reference and wrong mode fail closed;
- provider unavailable/pending schedules retry without issuing access;
- already-paid order does not issue another ticket or wallet credit;
- cancelled, refunded, reversed and chargeback paths produce one immutable compensating entry;
- guest email claim and authenticated entitlement remain the same ticket identity;
- DB assertion: one source mapping, one order completion, one ticket, one hold, one sale ledger row, one payment intent, one settlement journal entry; journal balances by currency; unexplained difference equals zero;
- tenant/RBAC/service-role positive and negative tests; no client role can execute privileged routines;
- provider swap/removal contract test using a second adapter in isolated test mode.

**Dependencies:** finance accounting policy, exact current SQL function contracts, existing payment provider test credentials, disposable database fixture or rollback-only transaction harness. Production provider activation and customer-fund tests remain prohibited until explicit release approval.

### P0-B — Canonical event mapping

**Goal:** Reuse the existing `events` entity as the canonical event projection while preserving existing screening/live-stream identifiers and behavior. No duplicate event or screening/live entity.

**Required implementation:**
- Inventory every source record and ownership field. Map each screening to at most one event through `legacy_screening_id`; map each live stream to at most one event through `legacy_live_stream_id`. Resolve the canonical relationship where a stream already references a screening; never create two event records for one product event.
- Use tenant and creator ownership from the source record and approved Page/Studio membership; reject cross-tenant, ambiguous, orphaned and conflicting ownership.
- Map schedule/timezone, visibility, sales windows, lifecycle, publish/rollback, cancellation, recording/VOD readiness, concurrency policy and entitlement references with explicit precedence and reversible migration.
- Preserve all existing screening/live-stream routes and identifiers during staged compatibility; dual-read only during migration and converge to one canonical write contract.
- Add database uniqueness/foreign-key constraints only after duplicate/orphan preflight and a reversible expand/contract migration. Backfill in bounded, resumable batches with audit evidence.
- Reconcile counts and source hashes before/after; rollback must restore the previous read/write behavior without deleting customer entitlements.

**Acceptance tests:** duplicate source mapping; one screening plus linked live stream; orphan and cross-tenant records; owner transfer/permission denial; draft/publish/cancel/rollback; schedule/timezone; sale open/close; replay/VOD transition; concurrency and entitlement preservation; migration replay on a disposable production-derived database.

### P0-C — Six-step Studio draft-to-approved-publish journey

**Goal:** A complete persisted Studio lifecycle, built on the existing Studio identity, creator verification, Page ownership, approval/review, catalogue, screening/live-stream, provider and design-system primitives.

**Six lifecycle steps:**
1. Draft creation — authenticated owner, tenant and canonical Page binding; UUID and resumable draft.
2. Content and rights — metadata/media references, ownership/rights declarations, territory/term/surface scope and validation.
3. Event setup — canonical event mapping, schedule/timezone, ticket/VOD options and existing pricing/risk policy.
4. Preview and readiness — real persisted preview, provider/rights/config health, validation errors and actionable recovery; no fabricated readiness.
5. Submit and review — immutable submission version, reviewer assignment, separation of duties, approval/rejection reasons, audit trail and revision loop.
6. Publish and rollback — atomic publish gate, catalogue/event visibility, notification outbox and reversible rollback with preserved history.

**Acceptance tests:** unauthorized create/edit/submit/publish; cross-tenant and Page-role denial; draft save/resume after refresh; concurrent edit/version conflict; invalid rights/media; provider outage; review/revision/approval; no self-approval; publish only after all gates; rollback; UI/API/DB readback parity; WCAG 2.2 AA and low-end mobile visual checks.

### P1 — Unified access and media delivery (blocked by P0)

- **P1-A Unified ticket/VOD entitlement:** reuse the existing entitlement projection and guest claim. Acceptance: purchase, claim, expiry, refund, revocation, account merge and playback authorization across screening/live/VOD, no duplicate ticket or access projection.
- **P1-B Playback concurrency/revocation:** one shared lease/heartbeat/reconnect/session-close contract. Acceptance: concurrent race, stale lease, expiry, reconnect, heartbeat timeout, revocation during playback, logout and tenant isolation.
- **P1-C Media delivery:** provider-neutral signing, DRM and watermark ports; provider credentials in Vault and policies in signed/versioned config. Acceptance: signature expiry/tampering, rights policy, key rotation, watermark payload privacy, provider swap/removal and failover.
- **P1-D Simulcast:** normalized destination and relay lifecycle using existing media/provider fabric. Acceptance: destination isolation, credential revocation, retry/backoff, partial failure, relay shutdown, teaser cutoff and audit trail.
- **P1-E Route consolidation:** preserve every public/authenticated/deep-link route and authorization parity while consolidating through the canonical router/API contract. Acceptance: route inventory, redirect/deep-link parity, API contract diff, SSR/SEO, auth and browser E2E.

### P2 — Financial closeout and notifications (blocked by P0-A)

- **P2-A Reserve releases:** derive release eligibility from existing settlement holds, delivery evidence and rights/risk policy. Acceptance: early/late release, hold extension, duplicate job, cancellation and immutable audit.
- **P2-B Payout batches/reversal:** build on canonical wallet/ledger and provider payout adapters; separate maker/checker, immutable batch snapshots, idempotent retries and compensating reversal. Acceptance: eligibility, insufficient/held funds, FX, partial provider result, retry, reversal, reconciliation and separation of duties.
- **P2-C NotifyPort reminders:** reuse existing notification orchestration and user preferences; transactional outbox, idempotency key, retry and delivery state. Acceptance: no duplicate reminder, schedule changes, cancellation, opt-out, provider failover, localization and user-visible recovery.

### Required permanent guards

- SQL and source tests enforce one canonical order-to-intent mapping and prohibit parallel ticket/wallet writes.
- Reconciliation jobs cannot reach `completed` unless the atomic fulfilment/accounting transaction has committed.
- Static boundary checks reject provider SDKs/endpoints outside adapters and provider identifiers in domain SQL.
- A no-hardcoded-config scan, schema validation at every API/worker boundary, tenant/RBAC regression suite, immutable-ledger tests and migration replay gate are mandatory.
- Stale Quality Bar Register, Competitor and Primitive Register, Capability Registry and Ownership Register block category certification; refresh with dated public evidence before making parity or quality claims.

### Human sign-offs

Finance/accounting policy for revenue recognition, fee/FX treatment, reserves, refunds and chargebacks; security review of privileged worker/SQL execution and tenant isolation; legal/rights approval for DRM/watermark/territory policy; compliance review of payout and identity controls. No AI or source review substitutes for these approvals.

## 2026-12-21 execution status overlay — P0 payment bridge

### PAY-001 — payment reconciliation fulfilment order
- **Status:** PARTIAL SOURCE FIX; deployed; E2E NOT TESTED; database guard OPEN.
- Worker now invokes existing guest/live order, event contribution and wallet top-up completion contracts after provider verification and before marking a reconciliation job completed.
- Worker checks ticket integrity and retries email delivery failures. It preserves existing ticket and wallet ledger paths; no second wallet or ticket table was introduced.
- A regression Playwright spec checks order paid state, single ticket/credit/hold and an independent replay job.
- **Evidence:** SOURCE commit `467f62549299280a47f9f31f1052e60c6d527056`; test commit `4a0fcd1b09e1d72e7d9b265b91b2702a01c81608`; RUN/HTTP deployed source parity exact, Edge deploy run `50734563551` SUCCESS.
- **Not closed:** no isolated provider test transaction; no E2E run; no database guard; no payment-intent/journal integration; guest email claim crash recovery needs durable lease/outbox.

### PAY-003 — one-source accounting journal
- **Status:** OPEN — P0.
- Existing source orders, webhook inbox, reconciliation jobs, holds and wallet ledgers remain authoritative. `payment_intents` and the double-entry journal are not populated or connected.
- No events, split rules, payment orders or intents exist in the live snapshot; no financial test data was created.
- Required: unique source-order mapping, exact provider reference/amount/currency/mode/tenant checks, atomic fulfilment plus journal projection, immutable reversal, and reconciliation report with zero unexplained financial difference. Do not activate live settlement through the journal before finance review.

### EVT-001 — canonical event mapping
- **Status:** OPEN — P0; ownership foundation required.
- Live snapshot has 5 screenings, 0 live streams and 0 canonical events. The five screenings have deterministic fixture-style UUIDs, shared tenant, null creator association, past scheduled timestamps but published/upcoming flags. They are not safe evidence of real owner-approved event records.
- Existing `events` schema has unique legacy screening/live-stream links but no first-class tenant/creator/Page ownership fields. Do not auto-create events from ambiguous fixture-like records.
- Required: define canonical owner/Page membership and source precedence, reconcile real screening/live-stream ownership, add reversible unique mappings, then backfill only approved real records and verify lifecycle parity.

### STUDIO-001 — six-step Studio lifecycle
- **Status:** OPEN — P0. No six-step end-to-end authenticated draft → rights → event setup → preview/readiness → review/approval → publish/rollback journey is certified. Reuse existing Studio identity, Page ownership, rights/QC, approval and Provider Fabric; no parallel workflow.


## DeGame Live Master Execution — 2026-12-21

- [x] P0 audit existing Studio, media-provider-control, authorize-live-playback and stream_configs contracts.
- [x] P0 restore the stop_live stream-ID lookup and add regression coverage for stream-ID, screening-ID and creator ownership paths.
- [x] P0 fail closed on new third-party live-provider provisioning until the first-party media plane is deployed; preserve existing stop/reconciliation behavior.
- [x] P0 define first-party media capability ports and plane boundaries.
- [x] P1 route native Studio entry and add camera/mic/screen local preview lifecycle.
- [x] P1 show honest eight-point preflight status with media-plane checks blocked until real services exist.
- [ ] P2 implement Broadcast API and persisted session lifecycle/entitlement transitions.
- [ ] P3 implement and run DeGame SFU and self-hosted TURN relay.
- [ ] P4 implement private room test, ICE recovery and real stream telemetry.
- [ ] P5 implement WebRTC/HLS playback, concurrency leases and signed CDN delivery.
- [ ] P6 implement recorder/transcoder and verified playable replay/VOD.
- [ ] P7 integrate guests, moderation, scheduling, notifications and canonical ledger.
- [ ] P8 deploy dedicated media nodes and run concurrent publisher/viewer/eviction/load tests.


## DEG-LIVE-P3 — HMAC attestation, SFU and relay source implementation (2026-12-22)

- **Status:** PARTIALLY_COMPLETED — canonical source committed; service runtime and P2 lifecycle verification remain NOT TESTED.
- **Implemented source:** HMAC-SHA256 SFU attestation verifier and control-plane Edge Function; strict claim schema, 10s future / 60s past issuance skew, expiry and <=60s TTL, room/session binding, timing-safe signature comparison; service-role RPC invoked only after verification; DB RPC's unique nonce insert is the atomic replay guard.
- **Contract tests added:** expired token, >60s TTL, nonce replay, room mismatch, session mismatch, invalid signature, malformed claims, clock skew, HTTP 401 missing signature and 403 invalid signature.
- **SFU source:** Go/Pion WebRTC publisher and subscriber offer/answer endpoints, HS256 signaling JWT checks, RTP forwarding without transcoding, authenticated health endpoint and signed readiness emission.
- **Relay source:** Go RelayCredentialPort and ephemeral TURN REST HMAC credential issuer. This is a credential service only; no STUN/TURN packet daemon is included.
- **Public LIVE:** NO-GO. Existing fail-closed live creation guard remains in place.
- **Not tested:** repository package test command, Go build/test, Edge Function runtime, real WebRTC browser media, TURN daemon interoperability, T1–T5/PG end-to-end and P2 authenticated Studio lifecycle.
- **Next gates:** isolated Supabase/PostgreSQL + authenticated Studio fixture; working repository checkout with Go module access; Docker/TURN daemon and WebRTC browser runner; deploy/control-plane secret provisioning only after explicit approval; founder confirms public site loads.


### DEG-LIVE-P3 verification refinement — 2026-12-22
- Relay module: `go test ./...` PASS and `go build ./...` PASS on Go 1.23.2 using exact GitHub-read-back blobs materialized into a temporary local module (blob hashes matched committed source).
- HMAC suite logic: standalone Node v22.16.0 harness PASS 8/8; repository npm script remains NOT RUN.
- SFU Go compile: NOT RUN because Pion v4.0.13 is not cached and module network access is unavailable. Docker absent; Chromium present; Deno absent.
- This improves source-level evidence only; does not close P2 authenticated runtime, SFU WebRTC forwarding, TURN packet relay, or production release gates.


- Final attestation hardening commits: verifier `5d86e9452564e27b0759b9b759f5c6af71f1f34c`; future-expiry contract case `1d2528f219bd8bcc344bbaa991d93b21bfc2e95c`. Standalone Node harness rerun: 8/8 PASS. Runtime release gates remain open.

### DEG-AUTH-001 — canonical Supabase email callback origin
- **Priority:** P0.
- **Status:** PARTIALLY IMPLEMENTED; verification/configuration OPEN.
- **Implemented source:** explicit `VITE_AUTH_CALLBACK_ORIGIN` resolver; signup, verification resend and password-recovery use it; unit tests added. Source commits: `b7472c9`, `48df771`, `0a56dcf`, `6575290`.
- **Acceptance still required:** configure the public origin in the authorized deployed environment; allowlist the exact origin in existing Supabase Auth; execute focused tests, lint, typecheck and build; run authenticated signup → email verification → `/start`, resend, expired-link recovery, sign-in return destination and password recovery on a reachable public origin; exact-SHA read-back after configuration.
- **Safety:** no Supabase project replacement, AeeID, Auth setting mutation, email send, deployment, DNS change or production data mutation. No production config changes are authorized by this source slice.
- **Next action:** acquire an approved public runtime/configuration path and complete T2/T4/T5. Do not advance dependent auth work before evidence disposition.

## Current Elorae / live / global-platform implementation pass — 2026-12-24

**Status:** PARTIALLY_COMPLETED; source committed directly to `main`. No branch or PR created.

- Pinned Elorae source snapshot: `794968feed0d617edb8db8f5beaffd4bf6e1fccb`. Capability-level clean-room mapping is recorded in `docs/architecture/ELORAE_CAPABILITY_RECONCILIATION.md`. DeGame has no runtime dependency on Elorae.
- Live discovery: `src/pages/LiveDiscover.tsx` + `src/routes/live/index.tsx`; the primary navigation and homepage live rail now open `/live`. The directory reads the canonical `public_screenings_catalog`, distinguishes live from upcoming live events and does not expose private ingest/playback credentials.
- Engagement: the existing `LiveReactions` overlay now supplies the authenticated `user_id` required by RLS and polls committed rows because `live_reactions` is not in the current Supabase Realtime publication. Existing canonical `LiveCommunityPanel` continues to own screening chat, host moderation, polls and seat reservations.
- Creator and community mapping: Elorae creator spaces/follows/communities map to DeGame `pages`, `page_members`, `follows`, `public_content_catalog` and screening-community contracts. No duplicate identity, creator, follow or community tables were introduced.
- Global language: root metadata, PWA manifest, cinema discovery copy, event lifecycle copy, homepage copy and creator landing copy now position DeGame for global entertainment, live, creators and communities. The legacy film-submission CTA was replaced with creator onboarding.
- Relevant direct-main commits include `7b384e2`, `05d0ba9`, `b8d5886`, `05b83c8`, `4eb0e1d`, `e853602`, `0fde95f`, `2e42fac`, `69c2fcc`, `d274e3e`, `54c40a6`, `4734b21`, `a7fec59`, `ab40998`, `4d3c46e`, `c0c48eb`, `ae6652c`, `f44a7c3`, `1a0c5c3`, `a77fbbb`, `503972b`, `5aae698`, `355a374`, `c966937`, `fbda40a`, `34ba365`, `e295ff9`, `3b71269`, and `8883349`, and `1e566d6` (full SHAs are in Git history).

### Evidence disposition

- **T1 source:** PARTIAL — changed paths were read back from GitHub after writes; final complete changed-path read-back and diff review remains to be recorded.
- **T2 static/release:** BLOCKED — GitHub API/Supabase are available; no local execution runtime is available. Typecheck, lint, focused tests, build, accessibility and dependency/security checks have NOT been run for this pass.
- **T3 / PG:** READ-ONLY PARTIAL — canonical project `dxijsbbdtwtbwdaajiyn` is ACTIVE_HEALTHY. Confirmed `live_reactions` RLS is enabled; authenticated has SELECT/INSERT grants; SELECT policy is authenticated read and INSERT policy binds `user_id = auth.uid()`. The inspected Realtime publication contains none of the live chat/poll/reaction tables. The public catalogue currently reports 2 published live-type upcoming events and 8 film-type upcoming records. The canonical `pages` table grants anon SELECT under its public visibility RLS policy and currently contains 2 public, non-archived Pages. No DDL, migration, data, wallet, payment or provider mutation was performed.
- **T4 functional:** NOT TESTED — no authenticated browser/API interaction was executed.
- **T5 runtime:** BLOCKED — Vercel sandbox remains unavailable; GitHub source operations do not execute the app.
- **Supabase advisors (2026-12-24 19:09):** security lints — 28 RLS-enabled/no-policy INFO, 1 `pg_net` public-schema WARN, 27 anon and 89 authenticated GraphQL-visible objects, 7 anon and 70 authenticated SECURITY DEFINER functions, leaked-password protection disabled; performance — 93 unindexed FKs, 14 RLS initplan, 76 unused indexes, 90 multiple-permissive-policy findings; health — no lints. Full details and sampled function review: `docs/audits/2026-12-24-supabase-advisor-review.md`. Sample function bodies contain explicit checks, but the full 70 authenticated SECURITY DEFINER set and grants/RLS/GraphQL matrix remain open. No DB changes made.
- **GitHub-native verification:** added `.github/workflows/degame-source-verification.yml` with locked install, lint, typecheck, live/provider contract tests, production build and Worker SSR smoke; no deploy and no production secrets. The smoke route list includes `/live`, `/creators` and `/creator/ssr-smoke`. GitHub API returned no workflow run for the push commit at inspection time; only a Vercel status was present, so T2 remains BLOCKED and no gate is claimed as passed.
- **KICK/Twitch:** NOT IMPLEMENTED as operational integrations. They remain optional per-user OAuth destinations behind provider capability adapters; no hardcoded destination list, credentials or claims of active simulcast. External metrics must remain distinct from DeGame-native metrics.
- **Clips, full multistream, external OAuth/token refresh/webhooks, complete moderation/rate limits, follow notification lifecycle and creator publishing parity:** OPEN. Elorae's fake AI metrics/media, unverified direct-tip completion and unverified webhook payment behavior are explicitly excluded.

Do not promote this pass to VERIFIED or production-ready until all applicable amended ADR-017 risk-tier evidence is complete. Public LIVE remains NO-GO and Paystack remains disabled.


## Founder finalization closeout workstream — ACTIVE / NOT CERTIFIED

Authoritative scope and acceptance checklist: [FINALIZATION_MANDATE_2026-12-25.md](./FINALIZATION_MANDATE_2026-12-25.md).

| Workstream | Required outcome | Current disposition |
|---|---|---|
| 17-screen UI/UX | All screen interactions, responsive breakpoints, visual/accessibility states and role boundaries | NOT VERIFIED; current matrix is primarily route smoke plus limited creation-tab assertions |
| Elorae parity | Clips, notifications, follows, community, chat, polls, reactions, moderation, reconnect and role denials | PARTIAL / NOT E2E VERIFIED |
| Unified creation | Authenticated content/live flow through draft, media READY, rights, release/access, publish and management | SOURCE CONTRACT DOCUMENTED; FULL JOURNEY NOT VERIFIED |
| Creator OAuth/integrations | PKCE/state, per-user connections, Vault token refs, refresh, health, disconnect/revoke and real destination behavior | SOURCE/PENDING MIGRATION AND EXTERNAL APP/RELAY GATES; NOT RUNTIME VERIFIED |
| Outbound email/provider fabric | Real delivery and failure/retry; Admin Vault provider add/test/swap/disable without rebuild | PARTIAL; real provider readiness/delivery NOT VERIFIED |
| Security/database | Full RLS/grants/FORCE RLS, function, secret, tenant-isolation, migration and operational review | READ-ONLY PARTIAL; no production writes authorized |
| Release | T1–T5 + PG evidence, final manual certification, same-commit Cloudflare deploy and post-deploy smoke | BLOCKED / NO-GO |

Execution constraints: main only, no branches/PRs/clones/sandboxes, one file per commit with exact-main read-back. GitHub Actions must not run for routine development; deGame source verification is manual-dispatch only and reserved for final production certification. Do not apply migrations, enable payments/Public LIVE, activate providers or deploy unverified changes.


### Responsive route-matrix source slice — 2026-12-25

- Added a mobile (375×812), tablet (768×1024) and desktop (1440×900) horizontal-overflow assertion across every route entry in tests/e2e/17-screen-and-creation-flow.spec.ts.
- Source commit: f05b67c96e4469882f4f31b69c62a7be6797fbad; changed file read back from main at blob ce0f9772a6d1f5c44c8acdba8d93432a38538048.
- Status: IMPLEMENTED IN SOURCE / NOT EXECUTED. This is responsive overflow coverage, not a visual-regression baseline or proof of individual screen interactions. T2/T4/T5 remain blocked until run in the established executable environment. Do not mark any of the 17 screens complete from this test addition alone.


## External live-platform capability workstream — 2026-12-25

Accepted research contract: [Kick and Twitch Capability Reconciliation](../product/KICK_TWITCH_CAPABILITY_RECONCILIATION.md). This extends the existing Obi 22-step journey queue; it does not replace or reorder the 22-step sequence. Insert and execute the detailed dependency-ordered items DG-LIVE-EXT-01 through DG-LIVE-EXT-11 in that contract. Current status for all eleven items: **NOT STARTED / NOT VERIFIED** until an exact-main source audit establishes whether existing source satisfies a criterion. Do not infer implementation from existing adapter manifests or UI presence.

Execution order: source/route/schema/provider audit → canonical Page and discovery → first-party Live/Studio manager → unified moderation/RBAC → rights-safe VOD/clip pipeline → creator growth/analytics → OAuth destination connections → verified simulcast → external events/notifications → truthful marketing/education pages → integrated certification. Existing Obi queue prerequisites, migration reconciliation and security/runtime blockers retain precedence wherever they overlap.

The scope includes the consolidated creator Page, Live directory and room, Studio stream manager, clips and VODs, moderation, analytics/education, destination integrations, simulcast, webhook/EventSub event ingestion and DeGame marketing pages. It must reuse canonical Page/catalogue/media/ticket/entitlement/wallet/ledger/notification/RBAC/provider contracts. No separate Kick/Twitch identity, wallet, creator graph, content catalogue or marketing microsites.

GitHub Actions execution is authorized by the founder as the replacement for local checkout/runtime. Keep workflows manual-only and narrowly scoped to avoid unexpected Actions-minute consumption. No workflow has been dispatched or run for this workstream; do not mark T2/T4/T5 passed until runner evidence is captured. If the connected GitHub action surface cannot dispatch or inspect a workflow run, record that as a tooling blocker rather than claiming execution.


## DEG-RUN-20261225 — autonomous execution preflight disposition

- **Run outcome:** BLOCKED before product implementation; zero product slices implemented. This is a failed implementation run under `docs/MASTER_PROMPT.md`, not a successful audit.
- **Preflight:** repository `Mr-Right-Concept-Com/degametv`; default branch `main`; repository writable by connected GitHub account (admin/push true); branch unprotected; observed HEAD `ffdde92e9f3e337e76798e78336a11abc328da6f`. GitHub API access only; no established working checkout or executable source runtime is exposed in this session. Working-tree cleanliness/current local branch cannot be observed through GitHub Contents API.
- **Runtime/toolchain:** package declares npm 10.9.4 and Node >=22.22.0; package scripts include lint, typecheck, build, Playwright, live/provider tests. Lockfile consistency/installability and actual Node/npm versions were not executable/verified.
- **CI:** latest HEAD combined status shows Vercel failure with build-rate-limit URL; no workflow_dispatch run exists for this HEAD. Existing manual certification workflow is active and workflow_dispatch-only. The connected GitHub tools expose run inspection/log retrieval but no workflow-dispatch action; Actions cannot be used as the checkout/runtime replacement from this session. A previously listed Actions run is on older SHA `ac373f8c5c510d676d388325d463d02d97c75a73`, not current HEAD; it is not evidence for this run.
- **Database read-only preflight:** canonical Supabase `dxijsbbdtwtbwdaajiyn` ACTIVE_HEALTHY, PostgreSQL 17.6; 124 public base tables, RLS enabled 124/124, FORCE RLS 18/124, 180 public policies, 195 public functions, 51 public non-internal triggers, 336 migration records. No DDL/DML or migration was applied. These inventory values are not security certification; migration content/hash parity and full grants/RLS/function review remain open.
- **Queue refill:** not triggered. The existing ordered queue contains more than five substantive unclosed product journeys/slices (Obi steps, P0 finance/event/Studio gates, 17-screen/creation, Elorae and external live-platform work). No refill work is justified merely to inflate the count; eligibility of any individual next slice still requires its source/dependency review.
- **Exact blocker:** this session has no executable checkout/runtime and no GitHub Actions dispatch capability. The only Actions workflow is explicitly reserved for final certification by the Master Prompt/governance; it must not be dispatched prematurely or used as an unapproved substitute for per-slice T1–T5 + PG. GitHub API source edits alone cannot provide focused test execution, lint/typecheck/build, authenticated E2E or runtime proof. Stop-line ADR-017 therefore prevents safely implementing and advancing a product slice.
- **Next action:** restore/attach the established executable checkout, or expose a permitted narrowly scoped Actions dispatch/runner workflow consistent with the final-certification budget policy; then resume the existing queue at its authoritative cursor. Do not deploy, mutate production schema/data, activate providers, enable Paystack or Public LIVE.

## DEG-EMAIL-ACK-001 — outbound email acknowledgement hardening

- **Status:** PARTIALLY_IMPLEMENTED; exact-source checks PASS; repository TypeScript tests and live delivery remain NOT TESTED.
- **Scope:** Continue the existing outbound email/provider-fabric workstream. Keep the existing Admin Provider Registry, Vault secret references, capability routing and server-side adapters; do not introduce a second email registry or activate a provider.
- **Implemented:** `email-delivery-adapter.ts` now requires an adapter-specific positive acknowledgement. Resend requires a non-empty message ID; Postmark requires `ErrorCode === 0` plus `MessageID`; SendGrid accepts its documented empty-body HTTP 202 acknowledgement or an explicit positive body flag. The generic adapter requires an administrator-configured `acceptance_path` and exact `acceptance_value` (default `true`); arbitrary HTTP 2xx JSON is no longer treated as successful delivery.
- **Wiring/tests:** `dispatch-email` now uses the strict acknowledgement contract before marking a message accepted. Regression cases cover positive, negative, malformed, missing-contract and non-2xx responses.
- **Commits:** adapter `fffcc2e0908c81b29996e1fc9e5ac79611247ee4`; tests `3a5bf89caee6c3b81da014d53000e099437ed27c`; dispatch wiring `0d85959f6b660478512c1015dbee38026c70457a`.
- **Independent evidence:** exact-main read-back at `0d85959f6b660478512c1015dbee38026c70457a`; eight source-contract assertions PASS; standalone acknowledgement behavior probe 12/12 PASS.
- **T2/T4/T5:** repository `tsx --test` command NOT RUN; test file is committed but not executed. Real authenticated dispatch, provider sandbox delivery, webhook receipt and user-visible receipt tracking remain NOT TESTED. **T3/PG:** not applicable to this source-only slice; no schema contract changed.
- **Safety:** no Vault values read, no provider enabled, no email sent, no database mutation and no deployment.
- **Stop-line:** do not advance to a dependent email-delivery slice until the repository test suite and the real provider-sandbox delivery path have evidence. The outbound capability remains gated, not production-enabled.

### DEG-EMAIL-ACK-001 continuation — configurable generic provider message tracking

- **Additional source commits:** adapter `62f3fe56be21f23cd1c1293d5eeeec240d5c3c74`; regression tests `82336718b1366fdcfaf5d8f155c772cfa402516f`; dispatch wiring `4946ab32e29260db44f054b5c6be849cece2e451`.
- **Additional behavior:** generic providers may configure `settings.message_id_path` to identify a nested provider message reference. The normalized ID now flows into the existing `email_delivery_messages` tracking upsert. No second tracking table or provider registry was created.
- **Security:** acceptance and message-ID paths share a safe own-property-only reader. Empty/invalid paths, prototype-sensitive segments (`__proto__`, `prototype`, `constructor`) and inherited object properties are rejected.
- **Exact-main evidence:** latest source HEAD `4946ab32e29260db44f054b5c6be849cece2e451`; exact-source assertions PASS 8/8 for safe path traversal, sensitive segments, generic acceptance/message-ID configuration, nested-ID regression, inherited-path regression, dispatch settings wiring and existing tracking persistence.
- **Executed committed helper behavior:** 11/11 PASS using the exact committed helper function bodies extracted from the exact-main TypeScript source and run in the self-contained V8 verifier. The earlier 12/12 behavior probe also passed before this extension.
- **T2/T4/T5 unchanged:** the full repository TypeScript `tsx --test` suite, lint, typecheck and production build remain NOT RUN; authenticated Edge Function, real provider sandbox, webhook and live tracking remain NOT TESTED. No real email was sent and no provider was activated.
- **Disposition remains PARTIALLY_IMPLEMENTED.** This completes generic response-ID normalization at source level; it does not unlock production outbound sending. Continue only independent slices while this slice's repository/runtime evidence remains outstanding.
## OBI-02-PREF-001 — account-backed first-session preferences

- **Status:** PARTIALLY_IMPLEMENTED; source checks PASS; Edge Function deployment/runtime and full account journey NOT TESTED.
- **User outcome:** signed-in viewers can save display name, handle preference, discovery interests and notification preference choices to their account rather than only the current browser. Completed account settings take precedence over stale local drafts; incomplete local drafts can resume onboarding.
- **Source:** `src/lib/account-preferences.ts`; `src/pages/Start.tsx`; `supabase/functions/update-account-preferences/index.ts`; `tests/unit/account-preferences.test.ts`.
- **Persistence:** authenticated Edge Function validates the caller with Supabase Auth, upserts the existing `profiles` row by unique `user_id`, and merges the preference object into the authenticated user's `user_metadata`. No second profile or preferences table is introduced.
- **Database evidence:** canonical `profiles` table already has `user_id` unique plus `display_name` and `full_name`; RLS is enabled. Direct role-grant readback showed `authenticated` has SELECT only, with no direct UPDATE grant. Therefore profile writes use the authenticated server-side function and service-role adapter; no client-side grant was added and no DB DDL/DML was executed.
- **T1:** exact-main read-back at source HEAD `214e8f969af2432138d13724f9de089ecafd00a8`; 11 source-contract assertions PASS. Unit regression tests cover validation, stale local draft precedence, resumable drafts and defaults, but were not executed by the repository runner.
- **T2:** Node/TypeScript test, lint, typecheck and build NOT RUN.
- **T3/PG:** read-only schema/grant contract inspected; no schema change. Profile row-level behavior not exercised with an authenticated test identity.
- **T4/T5:** authenticated Edge Function invocation, auth metadata read-back, browser onboarding, refresh/cross-device persistence and runtime NOT TESTED. Function source is committed but not deployed.
- **Scope limits:** notification choices are persisted as account preferences only; they do not yet suppress or subscribe delivery channels. Contact-change verification and enforceable profile privacy controls remain OPEN and must not be inferred from these fields.
- **Approval gate:** deployment of `update-account-preferences` and authenticated end-to-end verification are required before this slice can be accepted. No production function deployment was performed.


## 2026-12-25 — OBI-02-PREF-001 deployment-state correction

Read-only Supabase Edge Function inventory for canonical project `dxijsbbdtwtbwdaajiyn` returned `update-account-preferences` as **ACTIVE, version 1, verify_jwt=false**, entrypoint `supabase/functions/update-account-preferences/index.ts`. The handler itself validates the Supabase Auth bearer token with `admin.auth.getUser(token)`; gateway `verify_jwt=false` does not remove this application-level authentication check. This corrects prior ledger statements that the function was not deployed. The inventory does not establish deployed artifact/source parity or prove authenticated success/denial, profile/Auth metadata read-back, browser refresh or cross-device persistence.

**Disposition:** deployment OBSERVED ACTIVE; T4 authenticated journey and T5 runtime behavior remain NOT TESTED. Do not redeploy solely to clear this item. Next required evidence is a positive and negative authenticated test using an authorized existing production test identity, followed by independent profile and Auth metadata read-back. No user record, schema, grant, secret or provider was changed in this inventory. Keep missing/invalid bearer tokens fail-closed.


## 2026-12-25 — outbound email provider stop-line update

- Added a capability-neutral provider test-mode contract and wired `dispatch-email` to it. Test credentials are eligible only in an explicitly opted-in isolated test runtime; production runtime selection remains live-only.
- Resend-side prerequisites observed: verified sending domain and DNS; enabled event webhook; active one-minute webhook dispatch cron.
- Remaining email work is not source-only: canonical Resend binding currently has no live Vault credential and is disabled/non-live/unhealthy; test credential health check returned HTTP 400; no sent messages or webhook receipts exist.
- **Next ordered email actions:** validate/replace the test credential using the provider's authorized control path; configure a domain-scoped live sending credential in Vault without enabling live routing; perform an authenticated isolated provider test and one reserved test-recipient delivery; verify message ID tracking, signed webhook acceptance, event worker processing and status/suppression reconciliation; execute committed Node/Deno tests, lint, typecheck and build. Only then request the separate live-routing release approval.
- **Status:** DEG-EMAIL-ACK-001 PARTIALLY_IMPLEMENTED. No customer communications, provider activation, Vault mutation, production send or deployment.


### Deployment parity gate

- Main now contains the capability-neutral email test-mode helper, but Supabase `dispatch-email` version 391 has not been updated and does not include that helper.
- Before any rollout, deploy the exact-main function bundle with its shared dependency only after committed tests and isolated provider acceptance pass; then read back the deployed version and compare the complete bundle.


### DEG-AUTH-002 — Supabase token-hash email confirmation compatibility
- **Status:** IMPLEMENTED IN SOURCE; repository tests and live signup remain NOT TESTED.
- **Change:** Auth callback now explicitly verifies Supabase `token_hash` + allowlisted OTP `type` links with `supabase.auth.verifyOtp`, while retaining the existing PKCE `code` and implicit access-token callback paths.
- **Files:** `src/lib/auth-redirect.ts`, `src/pages/Auth.tsx`, `tests/unit/auth-redirect.test.ts`.
- **Commits:** `b6480ee5c1485d313bc81f8369cb7e5152b554ef`, `cc811aee7c38c829d18b02e208393555954a3d6f`, `261a65ce31465386eb48ab29dbb9ae5b6312aa7d`.
- **T1:** exact-main read-back completed; parser contract source assertions added. Focused Node test, lint, typecheck and build NOT RUN.
- **T3/PG:** not applicable; no database contract changed.
- **T4/T5:** actual signup, email delivery, link click, callback exchange and onboarding journey NOT TESTED. Auth provider configuration and reserved test identity are not available through the connected tool actions; no production signup or email was initiated.
- **Next:** confirm the configured Supabase Auth email template format and callback allowlist, then execute signup → confirmation → /start using an approved test identity and inspect delivery logs.


### DEG-AUTH-002 verification update
- Exact-main source read-back PASS; extracted callback parser behavior probe 7/7 PASS.
- Deployed outbound `dispatch-email` v392 now matches main entrypoint and neutral test-mode helper exactly. Resend domain/webhook are ready, but no sends exist and canonical email provider binding remains disabled/unhealthy (test health HTTP 400; no live credential ref).
- Actual signup, confirmation email, token exchange, onboarding, committed repository tests, lint/typecheck/build and browser runtime remain NOT TESTED. Do not mark auth/email as operational.


### DEG-EMAIL-UNIFY-001 — single-provider Auth + transactional email
- **Status:** SOURCE IMPLEMENTED; hosted Auth-hook configuration and end-to-end acceptance BLOCKED.
- **Decision:** Supabase remains identity/token authority only. All Auth and platform email delivery routes through the same email provider binding/Vault and adapter fabric; no separate Supabase SMTP sender is intended.
- **Source:** `supabase/functions/auth-email-hook/index.ts`, `src/pages/Auth.tsx`, `src/pages/ResetPassword.tsx`, `docs/operations/DEGAME_SINGLE_EMAIL_PROVIDER.md`.
- **Commits:** hook `08c00cad4af20dbdc2f9f12cc991e388c746710a`; Auth interstitial `c365d42b2d62d930671674636eedb2e598cf5a7f`; recovery interstitial `3d55136b798fd5df58a47666d8f4543966b121f0`; operations guide `b6afc4b3cd74d30f3fe6a89ab604492f3e48b62f`.
- **Deployment:** `auth-email-hook` ACTIVE v2, `verify_jwt=false` because the handler verifies the signed Auth hook itself. Deployed `index.ts` read-back matches main byte-for-byte (7,251 bytes).
- **T1:** exact-main read-back and deployed bundle parity PASS. Repository tests, lint, typecheck and full build NOT RUN.
- **T3:** read-only provider binding was previously observed disabled/non-live/unhealthy, test health HTTP 400, no live credential reference. The latest follow-up SQL read timed out; no DB writes occurred.
- **T4/T5:** no real signup, recovery, resend or delivery test; Auth Send Email Hook not configured, function secret not installed, provider binding not healthy. No user/customer emails sent.
- **Activation gate:** create Auth Send Email Hook in project Auth settings; store its signing secret as `DEGAME_AUTH_EMAIL_HOOK_SECRET` in function secrets; repair/validate the canonical email provider binding and Vault credential; then execute reserved test-identity journeys. Connected Supabase actions currently expose neither Auth Hook configuration nor Edge Function secret mutation.


#### DEG-EMAIL-UNIFY-001 continuation
- Extracted the action-specific HTML/text template and token-hash idempotency helper into `supabase/functions/_shared/auth-email-template.ts`; added Deno regression coverage in `auth-email-template.test.ts` for redirect preservation, OTP fields, HTML escaping, HTTPS enforcement and idempotency.
- Expanded the shared callback parser to include Supabase's `reauthentication` action and regression coverage. Self-service resend is now limited to signup confirmation; invite expiry does not incorrectly trigger the signup-resend API.
- Additional commits: `c3eeacaaecd62f84259e70cc4b5f24d5746bb1a3`, `6b105ba2cd81bedb25b7d50c7d6028c2e73fa0a9`, `5d3d1f0c902256029389cc2656b5cf2a5cd26975`, `54d17ca7a6bebc20e31236f875982463df79fffb`, `4859f4253ed97d210418b0eae16dbffaa677b226`, `46b2b5a42752286e588ba5215985b8b7951aaab2`.
- Re-deployed `auth-email-hook` ACTIVE v3 with shared helper. Exact-main read-back parity PASS for entrypoint and helper. The Auth Hook setting and `DEGAME_AUTH_EMAIL_HOOK_SECRET` remain unconfigured; provider binding and real sends remain gated.


#### DEG-EMAIL-UNIFY-001 latest read-back
- Current deployed `auth-email-hook` is ACTIVE v4, `verify_jwt=false`; exact-main parity confirmed for `functions/auth-email-hook/index.ts` and `functions/_shared/auth-email-template.ts`.
- Shared Auth callback parser source-extracted probe now passes 8/8 cases, including reauthentication. Auth and recovery pages contain explicit click-to-verify actions; Deno template tests are committed but not executed.
- Latest read-only provider-binding SQL follow-up timed out; last successful inspection remains the disabled/non-live/unhealthy Resend binding, HTTP 400 test health result and missing live Vault credential reference.
- Hosted Auth hook setting and `DEGAME_AUTH_EMAIL_HOOK_SECRET` remain unconfigured. No actual Auth email journey has passed.


## 2026-12-25 — DEG-EMAIL-SOVEREIGN-001

**Status: PARTIALLY_IMPLEMENTED — production activation remains gated.**

Completed source and database work:
- Added additive schema for `email_brand_themes`, `email_templates`, `email_template_versions`, `email_event_assignments` and privacy-preserving `email_delivery_attempts`; RLS is enabled and admin policies restrict management to `super_admin`. Published versions are read/insert only.
- Seeded six DeGame-owned templates and assignments. Migrated the original six Resend HTML/text designs into DeGame rows as published version 2; retained the existing DeGame layout and neutralized template variables.
- Added shared safe renderer (escaped substitutions, conditionals, theme support, plain-text fallback). Auth Hook now maps Auth actions to the same event registry and dispatch renders templates before calling the selected provider.
- Added five-tab Admin → Email Management surface for template CRUD/duplicate/archive, publishing/version restore, brand theme, event assignments, provider Vault controls, isolated test send and delivery monitoring/reconciliation.
- Added outbound attempt ledger with hashed recipient, template/event metadata, rendered subject and content hashes; signed provider webhook processing updates attempt statuses. Health check responses now expose HTTP status and safe diagnostic text.
- Added Resend sender identity `mail.degame.tv` without modifying the verified `mail.degametv.com` domain or existing webhook.

Deployed ACTIVE: `dispatch-email` v411, `auth-email-hook` v11, `email-admin-management` v5, `dispatch-provider-webhooks` v32 and `admin-provider-control` v492. Exact-main source parity was checked for each deployed entrypoint and relevant shared files.

Remaining gates:
1. Configure hosted Supabase Auth Send Email Hook URL and set `DEGAME_AUTH_EMAIL_HOOK_SECRET` to the exact matching Standard Webhooks signing secret.
2. Replace the unhealthy Resend Vault test credential from Admin → Email Management → Email Provider Settings; pass HTTP 200 health check before enabling the test binding.
3. Execute signup/verification, password recovery, invite, receipt, test-send and webhook reconciliation journeys. Do not enable live until all pass.
4. Add DNS records for `mail.degame.tv` and wait for Resend verification before switching sender identity.
5. Run repository Deno tests, frontend lint/typecheck/build and authenticated browser journeys. These were not run in this session.

No email was sent and no live provider binding was enabled. SMTP/SES adapters and replay of historical attempts are not implemented; do not represent them as available. Historical retry remains withheld because the attempt ledger intentionally stores only a recipient hash and no raw recipient or one-time Auth token.
See `docs/operations/DEGAME_SINGLE_EMAIL_PROVIDER.md` for exact manual values and DNS records.

## Current finalization queue — 2026-12-26

### Source implementation slices closed in this pass

- [x] Auth mode toggle waits for client hydration; targeted signup Playwright test passes.
- [x] Challenge lifecycle request preflight rejects malformed create payloads before dependency imports or Supabase requests.
- [x] Challenge scoring checks the nested entry relation correctly and blocks entrants from scoring their own submission.
- [x] Provider/email contracts, admin email settings typing, provider health/webhook adapters, onboarding draft typing, generated Supabase types, and generated route tree refreshed; Node/Deno checks pass.
- [x] All code commits in this pass were made directly on `main`, one file per commit.

### P0 — release blockers; do not deploy while open

- [ ] Reconcile the live migration ledger against the repository. Current evidence: 67 local incremental versions, 65 live versions in the same window, 35 overlap, 32 local-only, 30 live-only. Use `MIGRATION_DRIFT_AUDIT_2026-12-26.md`; no DDL/history mutation without separate approval.
- [ ] Resolve the deployed Supabase `challenge-lifecycle` HTTP 503. The repository source fix is committed and locally verified (malformed create returns 400); deploy the Edge Function only after the required separate approval and deployment evidence.
- [ ] P0 — Supabase service health: the connected project reports Auth 100% failing across 281 requests and Data API 100% across 5 requests; /auth/v1/health timed out, Supabase edge logs show HTTP 522 on Auth user lookups, and PostgreSQL logs show statement timeouts. Pause live authenticated E2E and all production mutations/deployments until Supabase recovers and a read-only health recheck passes.
- [ ] Configure authorized existing production E2E identities in the sandbox secret store (admin, creator, ordinary user, viewer) without putting credentials in chat; rerun skipped authenticated journeys.
- [ ] PARTIAL — DEG-SCREEN-001: The matrix now covers 30 documented route variants, three responsive viewports, and public/guest interactions for cinema filtering, content retry, payment-disabled checkout, live playback guest denial, creator follow-to-sign-in, and Studio/admin signed-out boundaries. Latest run: 8 passed, 1 skipped. Remaining: authenticated positive Creator/Admin flows, all-route loading/empty/error/retry states, persistent-shell/state-preservation journeys, and visual conformance baselines; approved production identities are required.
- [ ] Complete the Elorae capability extraction and prove one complete creation workflow end-to-end, including draft, review, publish, playback, and the required authorization boundaries.
- [ ] Complete creator OAuth lifecycle tests (connect, callback/state validation, refresh/expiry, revoke, reconnect) with authorized test identities.
- [ ] Complete outbound email readiness: admin vault configuration, test-credential delivery, delivery/receipt status, failure handling, and explicit live-send gate. Keep outbound disabled until approved.
- [ ] Complete the final Cloudflare runtime smoke and deploy only the exact verified `main` commit after every applicable gate passes and separate release approval is recorded.

### P1 — security and operational closure

- [ ] Review authenticated-executable SECURITY DEFINER helpers `live_creator_approved`, `live_operator`, and `live_studio_role`; bind actor parameters to `auth.uid()` or restrict execution as appropriate. Do not change production grants without approval.
- [ ] Reconcile the older `degame.tv` canonical-domain text with the currently operational `degametv.com` domain and the `/api/*` main-domain route.
- [ ] Reduce the 56 existing lint warnings without introducing new warnings.
- [ ] Re-run the complete Playwright suite after the deployed challenge Edge Function is updated; retain the current 18 skipped journeys as open, not passed.


### 2026-12-26 — DEG-SCREEN-001 progress

- [x] Route smoke now covers all documented route variants associated with screens 1–17, using isolated browser contexts and waiting for the application hydration marker.
- [x] Responsive overflow checks run across all route entries at 375×812, 768×1024 and 1440×900.
- [x] Deterministic interaction coverage added for cinema live-event filtering/reset, content-detail failure/retry recovery, ticket checkout fail-closed behavior with no payment provider, live playback guest denial (no authorization request), and public creator Page follow-to-sign-in.
- [x] Signed-out redirects verified for Creator Studio and God Mode/admin route families.
- [x] Latest focused run: 8 passed, 1 skipped. The skipped authenticated Create workspace journey requires an approved existing production creator identity; no new test account was created.
- [ ] Positive authenticated screen journeys, visual reference comparison and full persistent-shell/state-preservation acceptance remain open.

- [ ] Source-control closeout: current local main 3e826ea5 is 46 commits ahead of origin/main 38000af0. Direct git push failed because the sandbox has no GitHub HTTPS credentials; remote main remains unchanged. Resume when repository write authentication is configured. Preserve the existing one-file commit history; do not replace it with a single snapshot commit.

## Current execution queue — 2026-12-26

### P0 — required before production release
1. Obtain explicit approval to deploy the corrected `challenge-lifecycle` Supabase Edge Function to project `dxijsbbdtwtbwdaajiyn`. The live function is still v75 and the malformed-request security test returns 503. After approval, deploy only the reviewed function source and rerun the four security checks. This is separate from Cloudflare deployment.
2. Complete object-level migration reconciliation. Current active directory: 68 SQL files; live ledger: 341 rows; 33 active local-only versions; 30 live-only original SQL files remain unrecoverable from repo/archive/Git history. Do not batch-apply, replay the production baseline, invent missing SQL, or repair migration history. Apply only a proven forward migration after its exact effect is reconciled against the live schema.
3. Verify the Supabase Auth Send Email Hook URL and matching Standard Webhooks signing secret, and replace/health-check the production email provider credential through Admin/Vault. Do not send customer email until signup, verification, reset, invite, receipt, webhook and suppression journeys pass.
4. Keep Paystack disabled and Public LIVE NO-GO until payment, entitlement, ticket, playback, identity, database and release gates are certified.

### P1 — domain portability and remaining acceptance
1. Implement the single Admin → Platform → Domains & Identity control plane defined in `DOMAIN_PORTABILITY_AND_SENDER_IDENTITY.md`. Do not create parallel website/email/custom-domain registries. Preserve `release_domains` compatibility; its current `content_id` is required, so do not repurpose it for platform-wide domains without an additive, reconciled migration.
2. Make email templates select a logical sender profile; resolve the active verified sender domain and provider binding at dispatch time. The verified `mail.degametv.com` is the interim default; `mail.degame.tv` remains pending DNS verification. No hardcoded hostname or rebuild on switch.
3. Complete the positive Create-workspace E2E journey only with an approved existing production creator identity. Do not create a new production test account.
4. Once P0 gates pass, deploy the verified main checkout to Cloudflare and verify HTTPS, canonical host/aliases, site rendering, API routing, authentication, database reads and the full acceptance suite.

### Repository operating rule
Continue in the existing `main` checkout. Do not create a clone, branch or PR. Do not push remote history as a prerequisite; local main currently contains 61 commits beyond the last fetched origin reference. Keep one-file-per-commit discipline.

## Phase 2 continuation queue — 2026-12-28

**Current disposition: PARTIALLY IMPLEMENTED; not release-ready and not pushed.** The local `main` contains the Phase 2 admin route/navigation and persistent-shell slices. Phase 1 Cloudflare build is confirmed successful.

1. **P0 — Admin data authorization contract:** replace direct browser-wide KPI reads that are constrained by super-admin-only RLS with a server-side, authenticated, tenant-scoped dashboard read contract. Preserve current RLS; do not grant broader table access or FORCE-RLS changes without migration-drift reconciliation and explicit review.
2. **P0 — Admin action inventory:** audit every approve/disable/update/refund/moderate/role-change action for UUID resource IDs, server-side role + tenant authorization, idempotency, persistence read-back and append-only audit evidence. Keep Godmode `super_admin` only; ordinary platform-admin permissions remain least-privilege.
3. **P1 — Provider Control Plane:** verify runtime provider capability switching, Vault-backed secret handling and provider health through existing Edge Function contracts; no provider activation or Paystack enablement.
4. **P1 — Navigation/runtime:** add read-only admin route-tree and persistent-shell browser coverage; verify public/creator/admin routes and Zod/API error boundaries against canonical production services with authorized identities only.
5. **P1 — Full route recovery:** continue route-by-route checks for real data, empty/error states, missing imports and dead actions; do not mark a route verified from route registration or build success alone.
6. **Release:** after all slices have exact-commit T1/T2/T3/T4/T5 evidence, run typecheck, ESLint on every changed file, build, relevant E2E; commit docs; push `main`; confirm Cloudflare `degame-site` auto-build SUCCESS. Keep `supabase/.temp/` untracked.

**Explicit hold:** no production DDL, migration application/history repair, broad grants, RLS weakening, Paystack activation, public live email routing activation, Vercel production deployment or unverified Cloudflare push.

## 2026-12-28 — Phase 3 First-Party Media Sovereignty queue

### 3A — Architecture & Contract Reconciliation (DOCUMENTATION GATE COMPLETE)
- [x] Permanent ADR-026: DeGame Native primary; external media vendors optional secondary only.
- [x] Reconcile live_broadcast_sessions canonical media lifecycle with live_streams compatibility/discovery/screening/ticket record using read-only live schema evidence.
- [x] Record exact legacy enum labels and canonical-to-legacy projection, including lossy mappings and hidden discovery states.
- [x] Map all current src/lib/live/ports.ts capabilities to DeGame Native and optional secondary adapters; document contract gaps.
- [x] Define ordered Admin emergency takedown and session-aware failover policy.
- [x] Record DeGame Ads as first-party, provider-independent product boundary.
- [x] Record Phase 3A–3I roadmap.
- **Guardrail:** No production DDL, live data writes, provider binding mutation, media deployment, public LIVE activation or external provider lock-in.

### 3B — Native Signaling & SFU (IN PROGRESS — private vertical slice)
- [x] Implement DeGame Native WebSocket signaling server using the existing LiveSignalClient protocol and bearer JWT subprotocol.
- [x] Implement EdDSA scoped signaling JWTs (60–120 seconds), user-scoped live_authorize_signaling authorization and live_audit_signaling_token audit.
- [x] Implement Native SFU room allocation, publisher/subscriber/guest authorization, WebRTC peer lifecycle and audio/video track forwarding.
- [x] Implement participant removal and idempotent emergency closeRoom().
- [x] Implement node identity/health, HMAC room attestation compatible with live-sfu-attestation/live_attest_sfu_ready, and service-to-service control authentication.
- [x] Implement role-authorized coturn REST credential hook behind RelayCredentialPort.
- [x] Compose NativeSfuControlAdapter (including node attestation), NativeSignalingTokenAdapter and role-aware NativeRelayCredentialAdapter behind existing ports.
- [x] Add deterministic tests and real Werift publisher-to-subscriber WebRTC protocol integration.
- [ ] Implement per-viewer simulcast layer selection, congestion adaptation and multi-encoding bitrate control.
- [ ] Move room placement, token replay/revocation and close idempotency state to shared durable storage for multi-node operation.
- [ ] Deploy and validate coturn; complete real browser/mobile/OBS and restrictive-NAT traversal matrix.
- [ ] Wire the Native port set into Admin Vault/capability registry and live-session orchestration; replace the current media-provider-control create_live 503 only after room creation, attestation and lifecycle reconciliation pass end to end.
- [ ] Complete durable full-sequence emergency takedown, node recovery, load/soak and operational readiness.
- **Verification:** 12 native tests pass; root typecheck, native typecheck, modified-file ESLint, production build and diff check pass.
- **Guardrail:** Private/local build only. No production DDL, live deployment, provider-binding mutation or public LIVE activation.

### 3C–3I — Native media delivery and certification
- [ ] 3C Native Ingest: browser/mobile WebRTC, WHIP, RTMP/RTMPS, reconnect and session-wide ingest revoke.
- [ ] 3D Native Transcoding, Recording & Playback: rendition pipeline, replay lifecycle, HLS/LL-HLS/WebRTC, signer/DRM and revocation.
- [ ] 3E Creator Broadcasting Studio: preflight, preview, go-live, health, guests, moderation and replay controls.
- [ ] 3F Viewer Experience: discovery/watch, chat, gifts, memberships, tickets, entitlement and quality adaptation.
- [ ] 3G Multi-node and geographic distribution: placement, capacity, node drain, resilience and load/soak.
- [ ] 3H Security and emergency controls: idempotent takedown, all-grant revocation, abuse, audit and incident drills.
- [ ] 3I Production certification: device/browser/OBS matrix, concurrency, bandwidth, SLO, cost, security and explicit staged-release approval.

### DeGame Ads — first-party product (architecture recorded; implementation queued separately)
- [ ] Define advertiser/campaign/inventory contracts and integrate existing identity, payment, wallet, ledger and settlement capabilities.
- [ ] Design provider-independent Ad Decision Engine, Advertiser Studio and measurement/attribution pipeline.
- [ ] Implement creator monetisation attribution and policy controls before paid delivery.
- [ ] Add Live, Video, Feed, Display, Sponsorship and Marketplace placements in staged releases.


## Founder scope reconciliation intake — 2026-12-29

**Source:** [Founder Scope Reconciliation](../product/FOUNDER_SCOPE_RECONCILIATION_2026-12-29.md).  
**Status:** DOCUMENTED / NOT IMPLEMENTED BY THIS ENTRY. Existing queue order and dependency gates remain authoritative.

Add and maintain dependency-ordered execution slices for:
- Global brand system and full route/page/copy/navigation/interaction audit; responsive modular/bento design across public, auth, viewer, creator, Studio, Live, organisation, Admin and PWA/native.
- Five-destination mobile navigation and adaptive Create action; preserve persistent shells and route state.
- Universal content creation, draft-first publishing, content identity and derivative lineage.
- Page/Creator Studio/organisation capabilities and Twitch/Kick-class Live viewer/broadcaster parity on DeGame Native.
- Same-session open-to-ticketed live transition and entitlement continuity.
- Ads, DeGame Premium, memberships, gifts, tips, tickets and canonical wallet/ledger/settlement reconciliation.
- Platform-wide Trust & Safety: reconcile existing report schema first; unified reports/manual queue/appeals; server-authorised actions; immutable audit; moderation rules; provider-agnostic AI moderation; age assurance; shared ReportModal/AgeGate/chat UX; Admin tabs and realtime invalidation.
- Obi exact 22-step traceability and E2E completion, using docs/product/OBI_END_TO_END_CREATOR_CASE_STUDY.md unchanged.
- Elorae clean-room specification recovery, then independent product/UI/UX/security/E2E implementation.

Do not invent Obi steps or Elorae's clean-room definition. Do not blindly create platform_reports, moderation_rules, proposed media columns or RPCs until existing tables, RPC signatures, grants, RLS, audit contracts and migrations are inspected. Do not replace historical reports. No production DDL or activation is authorised by this intake. Give each buildable slice a unique ID, exact paths, dependencies, T1–T5/PG acceptance and evidence; preserve one-file-per-commit and stop-the-line verification.


## Historical requirement carry-forward — 2026-12-29
Use `../product/HISTORICAL_SCOPE_GAP_REGISTER_2026-12-29.md` as a mandatory queue coverage checklist. Ensure dedicated traceable slices exist for guest checkout/account claim, canonical ticket/pass across clients, seat holds/reservations and order-scoped release, private screenings/preorders/early-bird/check-in/refunds, protected playback leases/DRM, KYC/KYB/evidence quarantine, Organization Pages/teams/RBAC, Trust/Paid/Merit badges, four milestone tracks and physical plaques, Creator→Affiliate→Partner progression, referral attribution/fraud, simulcast OAuth/destination health, Native media operations, multi-currency double-entry ledger/splits/reserves/payout reconciliation, first-party Advertiser Studio, Expo/native and PWA continuity, notifications/support/privacy/SEO/consent, API bridge/independent hosting, provider health/cost/failover, incident/restore/rollback and data portability.

**P0 documentation blocker:** reconcile the J22 undefined heading with its existing auth/pass/playback/native OTA failure-recovery body and inventory item 22's cross-device journey. Verify the mapping against the canonical case study; do not invent or renumber. Preserve exclusions and rights gates recorded in the gap register. Every item needs a distinct status and evidence; do not infer completion from old dated snapshots.

## Founder-approved Page / Creator / ticketing architecture — 2026-12-29

Page is DeGame's sole user-facing term for the public creator/organisation destination, equivalent in role to YouTube/Twitch/Kick channels but broader. Do not use Channel in UI, navigation, onboarding, marketing, routes or product documentation. Legacy technical database/API identifiers may remain only for compatibility until reviewed; do not blindly rename schema or create a parallel Channel model.

A Page combines video catalogue, Shorts, collections, community, livestream player/chat/schedule/VOD/clips, follows and memberships, plus films/series, podcasts, events and ticketing. Capability-aware public sections: Home, Videos, Shorts, Live, Films & Series, Podcasts, Events, About. The Page header carries avatar/logo, cover, name, handle, description, applicable Trust indicator, Follow, eligible Membership and Share actions. Studio manages Page operations; Page is not a second personal account.

Keep three concepts distinct: Account is the person's canonical identity; Creator is a progressive capability attached to that same identity; Page is a distinct public destination and organisation/permission boundary. Creator progression is Creator → Affiliate → Partner. Page creation does not approve creator capability, KYB, seller status or payout eligibility. Organisation Pages can exist independently of an individual creator account.

Page authenticity: owner-requested grey LinkedIn-style indicator, gated by KYB/company review and approval of the Page's company payout account. It indicates reviewed organisational authenticity; it is not paid and is not inherited from an individual's creator approval. Team-member workplace affiliation is available only while the person actively belongs to a currently verified Page. Trust badges: Identity Verified, Page Verified, Team Member Verified. Paid: DeGame Plus, Studio Pro. Merit: Partner, Top Creator, Top Organizer, Rising Star/earned recognition. Paid never implies Trust. Show one contextually selected badge beside a name in chat/comments; show the full applicable set on profile/Page.

Milestones: Audience, Tickets, Live and Watch; each Bronze/Silver/Gold/Diamond. Award virtual plaques first; physical plaques follow eligibility review and fulfilment. Affiliate/referral capability applies to creators and fan/promoter ticket referrals. Attribution is server-authoritative; credit settles only after verified payment and reverses on refund/chargeback.

Commercial boundary: DeGame is platform and ticketing infrastructure, not seller of goods/services. Do not create a general goods/services marketplace or make DeGame merchant of record. The creator/organiser/Page is seller of record; ticket detail, checkout and receipt identify “Sold by [verified legal name]”. A Page cannot sell tickets or withdraw until KYB/company review and its company payout account are approved. Legacy paid-VOD purchase language conflicts with the ticketing-only commercial boundary: keep unresolved and do not implement paid digital-content checkout until founder explicitly reconciles it.

## FOUNDER CORRECTION — Unified Page, content classification and paid screenings (2026-12-29)

This founder correction supersedes conflicting earlier wording in this file, including the earlier statement that paid-VOD was unresolved or excluded. The approved model is:

**One Page system, differentiated by category.** A viewer uses their existing personal account. They apply for Creator capability; individual Creator approval and KYC precede eligibility to create a Creator Page. On approval, they can create/manage the Page using the same viewer account through the account's Page/profile switcher and Studio. No second login or creator identity. Page is the one public destination system; Page category/type distinguishes Public Figure, Individual Creator, Company/Studio, Event Organizer, Church/NGO, School and other approved categories. Category controls applicable fields, capabilities, trust checks and Page presentation; it must not create separate Page products or siloed content systems. Organisation Pages have owner/team RBAC and separate KYB/company payout records. A Creator's personal KYC does not substitute for Page KYB where the Page is a legal organisation or business.

**Content is unified, not boxed into Film/Series silos.** Film, series, episode, short, clip, livestream, replay, podcast, premiere/screening and other supported formats are content types/metadata, not mandatory top-level Page destinations or separate product silos. A single Create/Studio publishing flow captures content format, category, genre/topic, audience, language, rights, metadata, availability, access model and monetisation as context-aware labels/tags. The same content can be surfaced in Page Home, Videos, Live, Discover, search, collections or event/premiere contexts according to its metadata and availability. “Films & Series” may be a contextual collection/filter when relevant, never a restrictive content silo or mandatory Page tab. Creators can upload a video for a scheduled ticketed screening/premiere, publish free or eligible paid VOD, and convert an eligible completed livestream recording into replay/VOD with its own access/ticket configuration. These are first-class supported creator workflows, inspired by dedicated online screening/premiere platforms; they are not excluded by the platform-not-merchant boundary.

**Creator ticketing and paid content:** An approved, individually KYC-cleared Creator can create and manage a Page using the same viewer account. That creator may sell tickets on their Page for eligible screenings, premieres and events after the relevant seller/payout onboarding is approved. For an individual creator, KYC and personal payout verification are required; for a business/organisation Page, KYB, ownership/authority review and the Page's company payout account are required. Eligibility must be enforced per seller/payee and transaction, not inferred merely from Page creation or a badge. A creator can configure paid VOD/replay and paid premiere/screening access through the platform's ticketing/entitlement system. DeGame provides platform infrastructure; the creator/organiser is the seller of record, and ticket/paid-screening checkout and receipts disclose “Sold by [verified legal name]”. No general physical goods/services marketplace is introduced. Payment provider success alone never grants access; server-verified settlement creates the entitlement, with refunds/chargebacks and revocations handled by the canonical ledger.

**Page identity and badge rules remain:** grey Page authenticity indicator is requested by Page owner and requires the relevant KYB/company review and approved company payout account; active team members may display workplace affiliation only while membership of a currently verified Page remains active. Trust, Paid and Merit badges remain distinct; paid status never grants Trust. One contextually selected badge beside a name in chat/comments; full applicable set on profile/Page. Creator KYC identity verification is a separate Trust state from organisation Page authenticity. Milestones remain Audience, Tickets, Live and Watch with Bronze/Silver/Gold/Diamond; virtual plaques first, physical plaques after review. Affiliate progression and fan/promoter referral rewards apply to eligible paid ticket/screening sales; settle only after verified payment and reverse on refund/chargeback.

**Page UX and navigation:** retain one public Page shell with category-aware presentation and content-aware surfaces. Core destinations can include Home, Videos, Live, Events and About; other groupings such as Shorts, podcasts, films/series, replays, collections or premieres are shown contextually based on actual content and Page capabilities. Do not force Film/Series into fixed top-level Page tabs. Preserve global Home, Discover, Create, Inbox, You; My Seats, Studio and Admin remain contextual destinations. Studio's unified Create flow supports upload/publish, short/clip, film/series/episode metadata, live, schedule/broadcast, replay/VOD, podcast and event/screening/premiere.

**Implementation/reconciliation requirements:** update Master Product Spec, Obi journeys and all control docs to this correction. Audit old paid-VOD exclusion language and supersede it; do not leave contradictory acceptance criteria. Reconcile personal Creator KYC/payout and organisation Page KYB/company payout as distinct seller profiles. Add E2E for creator approval → same-account Page creation → content classification/tagging → free/paid upload → scheduled paid screening → live broadcast → recording/replay → paid VOD → ticket purchase/entitlement/refund → seller-of-record display → payout eligibility. This is a product-scope decision only; it does not authorize production schema/payment/credential changes or deployment.


## FOUNDER CORRECTION — Universal scheduled countdown and Event-to-Live transition (2026-12-29)

This rule is founder-approved and applies across product, UX, domain contracts, implementation planning and acceptance. It supplements the unified Page/content/ticketing decisions above and supersedes any narrower wording that limits countdowns to formal Events.

### Universal scheduling and countdown
- Any item with a meaningful scheduled start time may display a countdown. This is a general scheduling capability, not an Event-only feature.
- Eligible scheduled items include formal Events, scheduled livestreams, premieres/screenings, content releases, broadcasts, podcast sessions and other scheduled activities. The item retains its own domain type; a countdown does not convert it into an Event.
- Countdown display and transitions use the canonical scheduled timestamp and configured timezone, with explicit timezone presentation, DST-safe handling, server-authoritative time and resilient refresh/recovery. Do not derive authoritative state solely from a client clock.
- Scheduled items expose lifecycle-aware actions such as Notify Me, View Details, Get Ticket, Add to Calendar or Enter, according to item type, availability and entitlement.

### Event-to-Live lifecycle
- A DeGame Event may move from scheduled/upcoming to ready/pre-live and then Live when its authorised creator/organiser starts the broadcast on the event day/time. Reaching the scheduled time alone must not fabricate a live stream or automatically grant access.
- The creator/organiser uses the live control room to start, monitor and end the broadcast. The Event page transitions into the live experience while preserving its event identity, schedule, ticket tiers, audience context and canonical URL.
- A viewer holding a valid ticket/pass whose product terms include live access uses that same ticket entitlement to enter/watch the live session. Validate entitlement server-side against settlement, ticket status, event/live-session association, validity window, territory/age/device/concurrency policy and any revocation/refund/chargeback state. A client-side ticket display or payment-provider success response is never sufficient.
- Distinguish ticket products and entitlements explicitly: live-entry access, in-person/other event access where applicable, replay/VOD access, and any bundled access. Do not assume every Event ticket includes every access mode.
- Handle scheduled start without broadcast, late start, postponement, cancellation, stream failure/reconnect, early end and rescheduling. Notify ticket holders using preferences and policy; never silently mark a non-started event as Live.
- When recording is available, the completed live session may enter processing and become replay/VOD according to the creator's configured rights, availability window and access model. Replay/VOD access is separately evaluated; it may be included in a ticket or sold separately only where the offer explicitly says so.

### Canonical journey and acceptance
Announcement/schedule → universal countdown → registration/ticket sale → event-day readiness → authorised creator/organiser starts live → Event page becomes the live destination → server-verified live-ticket entitlement grants entry → broadcast ends → recording processes → replay/VOD becomes available under its configured entitlement → expiry/refund/revocation reconciles correctly.

Acceptance must cover: countdowns on both Event and non-Event scheduled items; timezone/DST and client-clock skew; ticket purchase and guest/account retrieval; valid/invalid/refunded/charged-back tickets; live entry before/during/after the session; no-stream/late-start/postponed/cancelled/failed broadcast; duplicate start/end webhooks and retry/idempotency; replay readiness and separate/bundled VOD access; notification delivery/retry; and cross-device continuity. Server/domain state is authoritative. Do not mark implemented or verified from documentation, UI presence or build success alone.

This is a documentation/product-scope decision only. It does not authorise production schema changes, payment/provider activation, credential changes or deployment.

### Required implementation work item — Universal Scheduling & Event-to-Live
Add/maintain a dedicated queue item that maps the canonical scheduling, countdown, event/live transition, ticket entitlement and replay/VOD journey to existing code and schema. First inventory current schedule/event/live/ticket/entitlement/media contracts and legacy identifiers; do not create duplicate systems. Then implement the smallest coherent vertical slices with failure-path E2E and T1/T2 evidence, followed by the applicable broader gates. Keep status NOT STARTED until source inspection establishes the current state; do not claim completion from this documentation update.


## FOUNDER BRAND DIRECTION — DeGame Brand System v1.0 (2026-12-29)

The founder supplied DeGame Brand Guidelines v1.0, logo pack, social-square pack and four landscape/portrait logo-intro videos, and explicitly approved platform-wide adoption on 2026-12-29. The source PDF retains its original Draft for Approval label. The canonical brand line is **Entertainment Without Boundaries.** DeGame is a Content & Entertainment Platform, not a filmmakers' platform. The promise is **Create. Share. Discover. Experience. Earn.**

### Visual identity
- Midnight Black `#080808`, Charcoal `#171717`, Pure White `#FFFFFF`, Soft Grey `#A1A1AA`, Marquee Gold `#FFB400`, Live Red `#ED1C18`.
- Gold is the primary action/highlight colour. Live Red is reserved for LIVE status, the logo dot outline and recording states; it is not a general primary action or brand fill.
- Poppins is the recommended display/body family. Use the supplied custom wordmark unchanged; never recreate it with a font.
- Use supplied wordmark on headers, supplied `de` mark for compact/icon surfaces. Never show both together in one lockup. No stretching, recolouring, rotation, cropping, shadow or redraw.
- Brand divisions use DeGame + one word (DeGame Live, Cinema, Studio, Discover, Community, Events, Business); no separate division logos.

### Whole-platform application
Branding applies to public pages, navigation, authentication, onboarding, viewer/creator dashboards, Creator Studio, Pages, Live, Events and scheduled countdowns, Cinema, Discover, ticketing/checkout, My Seats, wallet, Inbox, community, Admin/Admin Vault, email/notifications, SEO/Open Graph, error/loading/empty states, mobile and PWA/native experiences.

### Central configurable Brand System
The versioned `platform_branding_registry` is the single source of truth. Authorised platform administrators change platform name, tagline, logos (dark/light wordmark and mark), favicon, PWA icon, social image, primary/accent/live/background/surface/text/muted colours, display/body fonts, support identity and host metadata through Admin. Updates are capability-gated, version-checked and audited; supported runtime changes propagate without rebuilding. Tenant profiles inherit DeGame unless explicitly overridden. Asset URLs must resolve before publishing; URL fields do not upload files. DNS/TLS and provider routing remain separate controls.

### Source status and release boundary
- Official SVG wordmark/mark/favicon/app-icon assets are mirrored in `public/brand/`.
- Web CSS, Tailwind, runtime BrandingProvider, Admin Brand Profiles, PWA manifest and manifest endpoint have source updates to align with the supplied identity.
- Expo/native palette defaults have been aligned to the same core palette.
- Runtime database configuration, capability-backed admin CRUD, all-surface visual QA, native runtime loading, production deployment and installed-PWA refresh are not certified by these source commits. Reconcile the existing branding capability migration and live registry before claiming production readiness. Do not apply DDL or deploy as part of this documentation decision.
- The supplied PDF retains its original Draft for Approval label as source provenance; the founder explicitly approved adoption of v1.0 as DeGame's platform identity on 2026-12-29. Treat it as the current platform standard; subsequent changes require explicit founder approval.

### BRAND-001 — Platform-wide DeGame identity rollout
Source foundation: COMMITTED. Remaining: verify live registry/capability migration status, add/verify approved brand assets on all public/authenticated surfaces, reconcile all legacy palette/logo literals, verify web/PWA/Expo/native and email/media surfaces, run visual/accessibility checks. Do not mark COMPLETE until runtime admin edits and multi-surface evidence pass.


## BRAND-PLATFORM-001 — Adopt DeGame Brand Guidelines v1.0 across the platform

**Status: PARTIAL — source defaults/legacy normalization and Admin preview committed; production profile activation and full surface QA OPEN.**

- Use the founder-approved `docs/brand/DEGAME_BRAND_GUIDELINES_v1.0.md` as the single visual source of truth.
- Reuse the central versioned Brand System and authenticated Admin Brand Profiles; no per-component hardcoded brand tokens and no rebuild for supported runtime configuration changes.
- Save `platform.default` through the authenticated Admin Edge Function with a version check and audit reason. The current public record remains legacy version 2; do not bypass the audited path with direct SQL.
- Verify wordmark/mark, colors, Poppins, metadata, favicon/app icon, auth, onboarding, Home, Discover, Create, Inbox, You, Page, Studio, Live, Events, ticketing/checkout, wallet, messaging, community, Admin, email and PWA surfaces.
- Complete a product-facing Channel→Page terminology sweep, preserving legacy DB/API identifiers where compatibility requires them.
- Run responsive, contrast, minimum logo size, clear-space, keyboard and screen-reader checks. Keep red exclusive to LIVE states and approved logo-dot outline; do not use gold for text on white.
- Keep deployment blocked until source checks and brand acceptance pass. This task's current status is not production activation or release approval.

### Additional brand activation follow-ups
- Review and save the default `email_brand_themes` record through Admin → Email Settings. Set the approved DeGame wordmark URL, Marquee Gold/Charcoal/Midnight/White palette, Poppins, header/footer styling and sender display name. Run controlled test messages for auth, receipts, ticket reminders and Creator onboarding; do not open outbound sending or live credentials as part of this work.
- Consider a direct asset-upload control for Brand Profiles only after inventorying existing storage buckets and policies. Reuse an approved bucket if suitable; otherwise request explicit approval before creating storage infrastructure. Validate MIME type, size, SVG safety, versioning and audit history. Until then, asset updates use approved same-origin paths or HTTPS URLs.


## Stage 3B-2 / Stage 3C execution cursor — 2026-12-29
- Stage 3B-2 source wiring: creator suspension + admin session takedown invoke durable ledger. Verify persistence/retry and endpoint authorization.
- Blocking acceptance: native runtime not ready; media close/revoke/relay/playback/broadcast runners must be connected to real private media-node operations before any takedown can complete.
- Stage 3C: implement WebRTC/WHIP/RTMP ingest adapters, scoped EdDSA grants, hashed rotatable stream keys and runtime-origin endpoint resolution. Keep public live disabled pending private acceptance.

### Stage 3B-2 verification disposition — 2026-12-29
- Source wiring and targeted static checks are complete. Sandbox results: wiring assertions 2/2, Native media tests 11/11, live-stop contracts 3/3, targeted ESLint clean, root TypeScript PASS, production build PASS, diff check PASS.
- 2026-12-30 follow-up: Deno check now passes for `admin-live-session-takedown` and `admin-creator-verification`; the new session/creator ingest-key revocation runner is covered by 4/4 focused tests. The `live_ingest_stream_keys` migration is staged but not applied; read-only Supabase confirms the table remains absent.\n- Still OPEN: full Edge Function Deno/runtime suite; migration application and post-apply PostgreSQL/RLS/grant read-back (requires explicit authorization); authenticated moderator/admin positive and negative endpoint tests; durable workflow retry verification against PostgreSQL; real private Native media-node close/revoke/relay/playback/broadcast operations. Do not mark the takedown operational or enable public LIVE.
- Stage 3C remains queued behind private runtime acceptance; no production migration or deployment is authorised by this verification.

### Stage 3C Native Ingest — active, gated
- [x] Define Browser WebRTC, WHIP, RTMP and RTMPS adapter contracts.
- [x] Add short-lived scoped EdDSA JWT issuance for browser WebRTC and WHIP.
- [x] Add rotatable stream-key generation, SHA-256-at-rest persistence adapter, verification and revocation orchestration.
- [x] Bind stream-key revocation to the existing `runDurableTakedown` workflow.
- [x] Resolve endpoint URLs from runtime configuration / active origin and preserve disabled/not-ready guard.
- [x] Design and review `live_ingest_stream_keys` schema, indexes, RLS and grants; migration `20261230180002_live_ingest_stream_keys.sql` is staged and covered by a static contract test. The canonical database remains unchanged.
- [ ] Apply the staged migration only after explicit production-DDL authorization and independent PostgreSQL validation; confirm RLS/grants by live read-back before deploying any function that uses the table.
- [ ] Implement and deploy media-node EdDSA verification, replay protection, ingest protocol handshakes and actual relay lifecycle.
- [ ] Verify Browser WebRTC, WHIP and RTMP/RTMPS against real private media infrastructure; add interoperability and revocation integration tests.
- [ ] Complete Edge Function Deno checks, live Auth certification and final safety-gate review before any readiness transition.

## Central Vault / email runtime follow-through
- [ ] Configure `DEGAME_API_URL` and `DEGAME_VAULT_SERVICE_TOKEN` as server-only Edge Function secrets for `admin-provider-control` and `dispatch-email` (never browser-visible).
- [ ] Confirm Cloudflare Workers Builds preserves `DEGAME_CENTRAL_VAULT` KV binding and Worker secrets on the next `degame-api` build.
- [ ] Add an explicit Admin test-send path and verify real delivery to `PENDING_RESEND_TEST_INBOX` before enabling Resend.
- [ ] Audit remaining provider runtime consumers and migrate their credential lookups to the Central Vault resolver.


## Queue — Central Vault finalization (2026-12-30)
- [x] Remove provider credentials and webhook secrets from legacy Supabase RPC arguments; sanitize settings metadata.
- [x] Add regression assertion for zero secret-bearing RPC arguments.
- [x] Verify Central Vault tests (5/5), TypeScript, targeted ESLint, `git diff --check`, and logged production build (`EXIT=0`).
- [x] Deploy complete `admin-provider-control` Edge Function bundle; active version 529 verified with metadata-only upsert and no legacy RPC call.
- [ ] Confirm Supabase Edge Function environment contains DEGAME_API_URL and DEGAME_VAULT_SERVICE_TOKEN (presence only).
- [ ] Complete authenticated dummy save/resolve/delete with owner super-admin JWT; unauthenticated request previously returned HTTP 401.
- [x] Cloudflare `degame-api` and `degame-site` were already successfully deployed at the previous application commit; this change is Supabase Edge Function/test/docs only and does not alter Worker bundles.
- Production Resend key entry remains blocked until all checks pass.

## Verification follow-up — metadata-only provider persistence
- Replaced the legacy secret-parameter RPC call in `admin-provider-control` with a direct metadata-only `service_provider_bindings` upsert.
- Regression coverage asserts the legacy RPC is absent, the expected metadata fields are persisted, and no secret/credential fields enter the metadata object.
- After tests/build pass, redeploy the complete Edge Function bundle and verify the active version. Supabase environment secret presence and authenticated dummy Vault round-trip remain manual owner checks.

## Central Vault portability follow-up
- [ ] Configure SECRET_STORE_ADAPTER and backend-specific runtime settings through the authorized runtime configuration plane for each host.
- [ ] Verify the deployed Worker runtime has the selected adapter settings and encryption key before enabling any provider credential.
- [ ] Verify dispatch-email deployment and run the Admin one-message email test only after an email provider is configured and healthy.
- [ ] Keep enabled=false, readiness_state=not_ready, Paystack disabled, and public create_live 503 until separately certified.


## Implementation update — 2026-12-30 (degame-main-workspace)
- Main is at `4b9fa2b7f45c2ff007012e49d280e3d10cf43966`; all writes were committed directly to `main`, one file per commit, with `[skip vercel]`. No Vercel deployment was created.
- Stage 3C schema design is now staged in `supabase/migrations/20261230180002_live_ingest_stream_keys.sql`: session-bound keys, unique lowercase SHA-256 hashes, session/active-key indexes, RLS enabled, no anon/authenticated grants or policies, and minimal service_role select/insert/update. The canonical Supabase read-only check confirmed the table is still absent; the migration was not applied.
- Durable takedown now has a real `revokeIngest` runner. Session takedown revokes active keys for that session; creator suspension finds the creator's sessions and revokes their active keys. The update is idempotent (`revoked_at IS NULL`) and database failures fail the durable step closed. Room close, relay stop, playback revoke and realtime broadcast remain unavailable until private media runtime acceptance.
- Fixed the durable takedown `step_results` JSON typing exposed by Deno checking.
- Verification at exact main SHA: Central Vault 11/11, Native Ingest Stage 3C 7/7, durable takedown wiring/revocation 6/6; targeted ESLint PASS; root TypeScript PASS; Deno check PASS for `admin-live-session-takedown` and `admin-creator-verification`; `git diff --check` PASS; worktree clean.
- Still OPEN: apply/validate the migration after authorization; deploy the updated Edge Functions only after the table exists; authenticated positive/negative endpoint tests; private media-node close/relay/playback/broadcast operations and protocol interoperability; owner JWT/Vault runtime checks. No production DDL, Edge Function deployment, Cloudflare deployment, Resend activation or payment enablement occurred.
- Release boundary unchanged: `enabled=false`, `readiness_state=not_ready`, Paystack disabled, public LIVE NO-GO, and public `create_live` remains 503.

## P0 — Central Vault runtime provider consumers (source implemented; runtime acceptance OPEN) — 2026-12-30

- IMPLEMENTED on `main` at `89f521e3e0f06406e71f40b3a95d774b7700e558`: shared provider metadata loader and Central Vault resolver now serve AI, email, payments, video delivery, CDN, DRM, media storage/ingest, push, FX, identity, bank verification, DNS, SSL, playback authorization, and provider webhooks.
- IMPLEMENTED: payment provider registry resolves exact-mode credential plus `payments_webhook` secret from Central Vault. Missing credentials are excluded; live/test credentials are never substituted for one another.
- VERIFIED: Deno check for 25 affected files; Central Vault/provider runtime tests 7/7; targeted ESLint; root typecheck; production build; diff check. This is source/static verification, not production runtime acceptance.
- OPEN: owner/runtime verification that `DEGAME_API_URL` and `DEGAME_VAULT_SERVICE_TOKEN` are present in every affected Edge Function; authenticated Central Vault save → resolve → revoke self-test; positive/negative provider-consumer smoke tests; Edge Function deployment only after those checks and explicit release approval.
- BLOCKED: `live-destination-oauth` still uses Supabase Vault secret RPCs for OAuth provider client secrets, per-creator access/refresh tokens, relay credentials, and per-session ingest URL/stream keys. The staged migration `20261224180000_live_destination_oauth_connections.sql` stores secret references in Supabase Vault. Canonical live DB read-only inspection found no related tables/functions; migration is not applied. Redesign this feature to store token/PKCE/ingest bundles in Central Vault and only vault-key metadata in PostgreSQL before deployment.
- No production DDL, Edge Function deployment, Cloudflare deployment, Resend activation, Paystack activation, or provider credential mutation was performed. Paystack remains disabled; public LIVE remains NO-GO.

## P0 — Runtime deployment certification and live-destination safety — 2026-12-30

- READ-ONLY VERIFIED: Cloudflare `degame-api` has the Central Vault KV binding plus `CENTRAL_VAULT_KEY` and `DEGAME_VAULT_SERVICE_TOKEN` secret bindings. No secret values were accessed.
- OPEN: verify the matching `DEGAME_API_URL` and `DEGAME_VAULT_SERVICE_TOKEN` environment values are configured in the Supabase Edge Function runtime, using a non-secret presence/self-test path. The connected Supabase actions do not expose Edge Function secret names, so this is not yet certified.
- OPEN: deploy the verified source to Supabase Edge Functions only after runtime env presence and the authenticated Central Vault self-test are confirmed. Current active deployed function hashes differ from repository source; source checks do not mean production is updated.
- P0 BLOCKER: `live-destination-oauth` is ACTIVE at deployed version 49, but the canonical live database lacks the OAuth/connection/session-target tables and RPCs it calls. The deployed function therefore cannot complete its lifecycle. Its repository migration still uses Supabase Vault for PKCE, OAuth tokens, and ingest secrets. Keep the feature disabled/unreleased until the Central Vault token-store redesign and metadata-only schema are reviewed; no migration or function deployment has been applied in this pass.

## P0 — Legacy provider secrets and activation gate — 2026-12-30

- READ-ONLY VERIFIED: five non-removed provider bindings exist (resend, paystack, stripe, flutterwave, mobile_money); all are disabled. Resend and Paystack are unhealthy; do not enable them.
- READ-ONLY VERIFIED: Supabase still contains legacy secret references (1 generic credential, 1 generic webhook, 4 test credentials, 2 test webhooks, 1 live webhook; zero live credential refs). No secret values were read.
- OPEN: build an audited DeGame Admin migration action to transfer legacy provider credentials/webhook secrets from Supabase Vault to Central Vault, verify the Central Vault records, and only then clear/revoke the legacy references. Do not read secrets into the browser or expose them in logs.
- OPEN: retire get_service_provider_admin_secret, get_service_provider_routing_config, get_service_provider_runtime_config, and get_service_provider_webhook_config only after every consumer (including live-destination OAuth) is migrated and the legacy refs are cleared.
- Provider activation remains separately gated by successful Central Vault self-test, provider health checks, and explicit approval. Paystack remains disabled; Resend remains inactive.

## P0 — Legacy provider secrets and activation gate — 2026-12-30

- READ-ONLY VERIFIED: five non-removed provider bindings are present (resend, paystack, stripe, flutterwave, mobile_money); all are disabled. Resend and Paystack are unhealthy; do not enable them.
- READ-ONLY VERIFIED: Supabase still contains legacy secret references (1 generic credential, 1 generic webhook, 4 test credentials, 2 test webhooks, 1 live webhook; zero live credential refs). No secret values were read.
- OPEN: build an audited DeGame Admin migration action to transfer legacy provider credentials/webhook secrets from Supabase Vault to Central Vault, verify the Central Vault records, and only then clear/revoke the legacy references. Do not read secrets into the browser or expose them in logs.
- OPEN: retire get_service_provider_admin_secret, get_service_provider_routing_config, get_service_provider_runtime_config, and get_service_provider_webhook_config only after every consumer (including live-destination OAuth) is migrated and the legacy refs are cleared.
- Provider activation remains separately gated by successful Central Vault self-test, provider health checks, and explicit approval. Paystack remains disabled; Resend remains inactive.

## P0 — Central Vault service-side user-secret lifecycle groundwork — 2026-12-30

- Historical implementation (2026-12-30): restricted service_save/service_delete actions for user-scoped OAuth/relay/session namespaces and Deno save/revoke helpers. This static-token transport is superseded by DEG-VAULT-DP-001 below; raw service-token headers are rejected.
- COMPLETE — DEG-VAULT-DP-001 (source/test slice): replaced static bearer transport with short-lived HMAC-SHA256 assertions bound to audience, action, capability, provider key, secret kind, request-body hash, issue/expiry time and (for creator scopes) actor UUID. Save, resolve and revoke are actor-scoped; creator secret storage keys include the actor UUID namespace, so a different creator cannot resolve or revoke the record. Global provider resolution cannot address creator-scoped namespaces.
- Compatibility: DEGAME_VAULT_RESOLVE_HMAC_KEY is preferred. Existing DEGAME_VAULT_SERVICE_TOKEN may be used only as a temporary HMAC signing-key alias; it is never accepted as a bearer/header token. The Cloudflare deGame API secret inventory contains CENTRAL_VAULT_KEY and DEGAME_VAULT_SERVICE_TOKEN. Supabase Edge Function secret presence is not independently exposed by the connected Supabase API.
- VERIFIED on the resumed existing Vercel development sandbox: Worker + Central Vault suites 27/27; targeted ESLint; root typecheck; targeted TypeScript check of the shared Central Vault client; production build EXIT=0; git diff --check. Deno CLI check was not run in this pass. Source commits are on main; no production deployment occurred.
- OPEN / APPROVAL GATE: integrate the helpers into live-destination-oauth and move the PKCE verifier, creator OAuth access/refresh tokens, relay credentials, and session-target ingest/stream-key bundles to Central Vault. Replace secret-bearing RPC calls with metadata-only PostgreSQL operations and a reviewed migration. The connected live-destination-oauth Edge Function remains version 49. No migration, Edge Function deployment, Cloudflare deployment or production configuration change without explicit approval.


## Production Readiness Programme queue — 2026-12-31

Canonical scope and acceptance: [PRODUCTION_READINESS_PROGRAM_2026-12-31.md](./PRODUCTION_READINESS_PROGRAM_2026-12-31.md). Preserve the existing Obi vertical journey queue and all earlier items; this is a platform-wide overlay, not a replacement. Add/maintain actionable queue items with stable IDs and dependencies for:

**2027-01-02 execution checkpoint:** PRP-00 is COMPLETE: 352/352 exact live migration bodies, all 65 historical delta rows reconciled, and exact-SHA CI run 117 SUCCESS. PRP-01 remains IN PROGRESS: four forward-only migrations and Edge Functions v61/v556 are live; authenticated Vault key-parity/lifecycle proof and real provider credentials remain gates. Public LIVE and payments remain disabled.

| ID | Slice | Priority | Initial status | Dependency / exit evidence |
|---|---|---:|---|---|
| PRP-00 | Revalidate baseline, main SHA, live services, CI and safety gates | P0 | COMPLETE | 352/352 exact executed-body matches; all 65 additional historical rows mapped to exact bodies, including 22 recovered archive files; exact-SHA GitHub Actions run 117 SUCCESS. No migration history rewritten. |
| PRP-01 | Vault/API runtime, transport, schema and self-test E2E | P0 | IN PROGRESS | Four live migrations applied; `live-destination-oauth` v61 and `admin-provider-control` v556 deployed; 43/43 destination, 7/7 ingest and 20/20 Worker tests; exact-SHA CI PASS. Still require Supabase/Worker HMAC-key parity proof, authenticated Vault lifecycle/denial/redaction E2E and real provider credentials. |
| PRP-02 | Creator Management permissions and identity/RBAC | P0 | IN PROGRESS | Creator Management v10 deployed with service-side creator-content/live-operations reads and domain error mapping; authenticated lifecycle, identity evidence and audit E2E remain open |
| PRP-03 | Admin route/permission registry and operational control plane | P0 | IN PROGRESS | Registry/navigation, analytics, live-operations service boundary and exact-SHA CI/E2E pass; authenticated Admin route/action, device and accessibility acceptance remain open |
| PRP-04 | Public/auth/account and recovery journeys | P0 | OPEN | Real E2E, Zod client/server validation and session tests |
| PRP-05 | Universal asset uploader/library and secure optional URL ingestion | P0 | OPEN | Real upload/import/storage/render/playback/rights/retry proof |
| PRP-06 | Global responsive and accessibility remediation | P0 | OPEN | All route classes at 320–1920px test widths; no critical overflow |
| PRP-07 | Viewer/public journeys | P1 | OPEN | Real discovery, entitlement, watch, follow and account proof |
| PRP-08 | Creator/Page/org/Studio journeys | P1 | OPEN | Application→approval→capability→Page→Studio→publish E2E |
| PRP-09 | Admin operational domains | P1 | OPEN | All admin domains operate real workflows with audit and authorization |
| PRP-10 | Zod coverage, field minimization, copy and accessibility | P1 | OPEN | All production forms schema-validated server/client; copy audit |
| PRP-11 | Live/ticketing/commerce/provider certification | P1 | OPEN | Existing canonical lifecycle and safety-gated E2E certification |
| PRP-12 | PWA, Android, iOS and desktop parity | P1 | OPEN | Exact device/build matrix and safe update lifecycle |
| PRP-13 | Independent full regression/security/performance/release certification | Gate | BLOCKED | All P0/P1 closed, exact SHA and Cloudflare version evidence, explicit GO |

Do not mark a slice DONE on documentation, UI presence, mock tests or build success alone. Record affected files/routes/contracts, dependencies, real test identities, commands, exact SHA, runtime/device evidence, skipped checks and residual risks. Execute PRP-00, then PRP-01 and PRP-02 before dependent control-plane work.

**2027-01-01 continuation checkpoint:** PRP-01 source response-contract hardening is pushed at implementation SHA `325be4db` and locally verified (26/26 contract+Worker tests, targeted ESLint, typecheck and production build). PRP-00 remains active because no exact-SHA GitHub Actions run or consolidated fresh deployed-service revalidation is recorded. PRP-01 remains active because deployed Vault lifecycle E2E and the required Central Vault runtime/OAuth migration approval gate remain outstanding. PRP-02 remains next and OPEN; PRP-03 stays IN PROGRESS but dependent work must not bypass PRP-00/01/02. Paystack disabled; Public LIVE NO-GO.

## Founder expansion queue — PRP-14 to PRP-16 (2026-12-31)
These items extend the existing queue and do not erase/reorder earlier obligations. Execute after PRP-00 revalidation and dependencies; independent work only where recorded.

| Queue ID | Programme | Scope | Priority | Dependencies | Exit evidence | Initial status |
|---|---|---|---|---|---|---|
| DEG-PRP-14A | Live parity inventory | Map Twitch/Kick/YouTube Live/TikTok LIVE capabilities to existing routes, services, schema, providers and tests; classify gaps without duplication. | P0 | PRP-00; live safety audit | Evidence-linked capability matrix | TODO |
| DEG-PRP-14B | Live creator control room | Creator setup, preflight, ingest, session controls, health, reconnect, audience/access changes and recovery. | P0/P1 | 14A; native engine gate | Real creator→broadcast→viewer journey; safety/denial tests | TODO |
| DEG-PRP-14C | Community interaction parity | Chat, moderation, polls/Q&A, guest/co-host, follows, notifications, clips and replay. | P1 | 14A; canonical identity/moderation/media | Multi-role/reconnect tests across supported clients | TODO |
| DEG-PRP-14D | Monetisation and analytics parity | Memberships, gifts/tips, same-session free-to-ticketed transition, replay commerce, reconciled analytics/ledger. | P1 | 14A; canonical finance/payment gates | Provider-confirmed financial and entitlement E2E | TODO |
| DEG-PRP-15A | Design/copy inventory | Audit all public/auth/viewer/creator/Studio/Admin routes for design, responsive defects, jargon, redundant copy and accessibility. | P0 | PRP-00; route map | Route-by-route design/copy ledger | TODO |
| DEG-PRP-15B | Shared bento design system | Shared tokens, typography, cards, icons, grids, rich text, navigation, forms, tables and responsive primitives. | P0 | 15A; ADR-027 | Visual regression, accessibility and viewport evidence | TODO |
| DEG-PRP-15C | Surface redesign | Apply system to public/auth, viewer, creator/Studio and Admin without breaking journeys. | P1 | 15B | Real role-based E2E; no overflow/dead controls | TODO |
| DEG-PRP-16A | Admin CMS foundations | Typed content model, blocks/templates, page editor, preview, draft, approval, schedule, publish, revisions and rollback. | P0 | PRP-00; Admin registry; asset library | Persisted content lifecycle E2E; public render readback | TODO |
| DEG-PRP-16B | Admin config and CRUD | UUID resource registry, safe CRUD/rename/archive/restore/delete/clone/recreate/import/export, dependencies, feature/provider config. | P0 | 16A; provider fabric/domain contracts | CRUD + authorization + rollback + audit tests | TODO |
| DEG-PRP-16C | God Mode governance | Time-bound elevation, step-up auth, reason capture, dual control, immutable audit, break-glass and recovery. | P0 | 16B; security/RBAC | Denial/expiry/dual-control/rollback evidence | TODO |

Do not jump to UI-only parity or CMS mockups. Complete inventories and contracts first, then persisted workflows and real journeys. Existing main-only, one-file-commit, no-production-DDL, Cloudflare-only production deployment and safety-lock rules remain binding.


## Founder scope extension — PRP-17 Twitch × Kick (2026-12-31)

The additive work packages and acceptance evidence are controlled by [PRP-17 Queue Addendum](./PRP-17_TWITCH_KICK_QUEUE_ADDENDUM.md), under the [Twitch × Kick Implementation Control Overlay](./TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md) and [Complete Product Blueprint](../product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md). Execute PRP-17A–17N only when the current dependency graph and existing queue gates permit. The 30 DG-TK journeys supplement all existing Obi, 17-screen and route-inventory requirements. **Status: OPEN / NOT IMPLEMENTED AS A WHOLE.** No documentation entry is completion evidence.


## PRP-17 second-pass completeness enforcement — 2026-12-31

Before any PRP-17 implementation slice is closed, use [Blueprint §9](../product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md#9-research-recheck--detailed-parity-items-and-previously-easy-to-miss-requirements-2026-12-31) and the [PRP-17 Queue Addendum](./PRP-17_TWITCH_KICK_QUEUE_ADDENDUM.md) as mandatory sub-capability acceptance. PRP-17A must create the row-level capability-to-source gap matrix; PRP-17B–J must close the applicable details; PRP-17L–N must close their dedicated integration, education and cross-cutting assurance scopes; PRP-17K must certify original DG-TK-01–30 plus supplemental §9.11 checks, Obi 22-step, 17-screen/82-route and ADR-017 evidence. A package cannot be closed merely because its broad headline category or screen exists. PRP-17 remains OPEN / NOT IMPLEMENTED AS A WHOLE until evidence proves otherwise.


## Final Twitch × Kick cross-document gap closure — 2026-12-31

Read [Twitch × Kick Final Completeness Recheck](./TWITCH_KICK_FINAL_RECHECK_2026-12-31.md). PRP-17A–K remain in force; PRP-17L owns optional external OAuth/API/webhook/EventSub/token lifecycle and outbound relay/simulcast; PRP-17M owns truthful public marketing/help/creator education; PRP-17N owns cross-cutting privacy, accessibility, localisation, age/content assurance, rights, creator/moderator safety, anti-fraud, legal/commercial, reliability, observability, capacity and incident/recovery evidence.

The legacy DG-LIVE-EXT-01–11 work items remain cumulative acceptance IDs but map into PRP-17A–N. They are not a separate programme and must not be executed as duplicate work. Preserve their exact acceptance criteria. DeGame Page is the only user-facing destination term; “channel” is allowed only for competitor descriptions or legacy technical identifiers. PRP-17 remains OPEN / NOT IMPLEMENTED AS A WHOLE.

## ADR-028 — Deployment portability implementation work item (2026-12-31)

| ID | Work package | Scope / constraints | Priority | Dependencies | Exit evidence | Status |
|---|---|---|---|---|---|---|
| DEG-DEP-001 | Provider-neutral deployment adapter and API-first workflow | Inventory Cloudflare-specific deployment scripts/workflows/configuration; define typed deployment-provider contract, capability registry and validated runtime selection; wrap current Cloudflare target as the first adapter; isolate credentials through Central Admin Vault references; prove a second test adapter can be selected without product/domain changes; document sandbox/API selection policy and rollback. Do not disrupt the current Cloudflare release path or deploy production to Vercel. | P1 | PRP-00 baseline revalidation; current deployment topology/source evidence; ADR-017 | Exact-main read-back; provider conformance and config/secret-isolation tests; second-adapter selection test; safe dry-run; rollback evidence; ADR-017 T1–T5 + PG where applicable | TODO |

This work item is an additive architecture-hardening task. It does not reorder existing production-readiness or PRP-17 dependencies and is not evidence that deployment portability has already been implemented. Follow ADR-028.


## Queue — DEG-VAULT-DP-002 Central Vault workload consumer cutover (2026-12-31)

- [x] Migrate the six remaining shared Central Vault resolver consumers to body-bound HMAC assertions, preferring `DEGAME_VAULT_RESOLVE_HMAC_KEY`; the legacy `DEGAME_VAULT_SERVICE_TOKEN` environment name is accepted only as a temporary signing-key alias.
- [x] Remove the static `x-degame-vault-service-token` header from the admin JWT control-plane path; admin requests continue to use the authenticated administrator JWT.
- [x] Migrate `dispatch-email` to `resolveCentralVaultSecret`; it no longer accepts a caller-supplied `x-degame-api-base` and fails closed when the configured Central Vault resolver is unavailable.
- [x] Correct the nullable template sender type exposed by Deno checking and consume the shared resolver's string result.
- [x] Add regression tests for all seven workload consumers, static bearer-header removal and configured API-base selection.
- [x] Verify exact main source with Deno check (8 Edge Functions), Central Vault tests (10/10), targeted ESLint, root TypeScript and `git diff --check`.
- [ ] **Still open — PRP-01 OAuth:** migrate `live-destination-oauth` off legacy secret-returning Supabase Vault RPCs; store OAuth client credentials, PKCE verifiers, creator tokens and session destination credentials only in Central Vault; add metadata-only RPCs and a forward-only migration; validate against an isolated PostgreSQL runtime before any production DDL; then deploy and run authenticated positive/negative E2E.
- [ ] Keep Edge Function deployment and production schema mutation gated on migration validation and exact deployed-runtime evidence. No deployment or production DDL was performed in this slice.

 
## DEG-PRP-02A/B — Creator Management access boundary and Studio review hardening (2026-12-31)

**Status: SOURCE IMPLEMENTED; T1 PASS; T2 PARTIAL / ADMIN POSITIVE-PATH UNVERIFIED.**

- [x] Read-only live-schema reconciliation confirmed `studio_accounts` has RLS enabled, no FORCE RLS, no table-level authenticated SELECT/INSERT/UPDATE/DELETE privileges, and service_role SELECT/UPDATE privileges. Existing owner policies and super_admin/platform_admin review policies remain in place.
- [x] Add `admin-studio-management` Edge Function with JWT verification enabled, `auth.getUser()`, fresh DB role lookup for `super_admin` or `platform_admin`, strict Zod request union, bounded list size, and server-side allowlisted responses.
- [x] Keep raw CAC storage paths and full tax/bank identifiers out of API responses. Return a five-minute signed CAC document URL to verified admins and only tax/payout suffixes.
- [x] Route Creator Management, Studio Applications, Payouts and Godmode studio-account reads through the server boundary; no Admin page in `src/pages/admin` now directly queries `studio_accounts`.
- [x] Replace Payouts' direct status update with the existing `review_studio_account` audited RPC. Live definition confirms role gate, reason length, self-review denial, creator identity prerequisite, business evidence and object ownership checks, state transition guard, and audit-log insertion.
- [x] Add regression tests for admin role allowlist, response redaction, all four Admin read paths and Payouts review RPC usage.
- [x] Deploy `admin-studio-management` to the canonical Supabase project as active version 1 with `verify_jwt=true`; deployed source was read back and both entrypoint/shared helper were present.
- [x] Unauthenticated endpoint probe returned HTTP 401 (`UNAUTHORIZED_NO_AUTH_HEADER`).
- [x] T1: Deno check, 5/5 targeted tests, targeted ESLint, root typecheck, production build EXIT=0 and `git diff --check` all pass at main HEAD `094c5d3743d601dc4fb2ba7ef81cc6b719728db2`.
- [ ] T2 positive-path: authenticated super_admin/platform_admin list calls, authenticated non-admin 403, Studio CAC signed-URL retrieval and reviewed approval/rejection E2E require an authenticated test identity/session; none was available in this execution. Do not claim the Creator Management flow LIVE-VERIFIED.
- [ ] Continue PRP-02 identity/Page/team RBAC and tenant/row ownership audit after the admin positive-path fixture is available.
- [ ] PRP-01 Live Destination OAuth remains in progress. Isolated PostgreSQL migration rehearsal is still required; the available Supabase branch quote is USD 0.01344/hour and requires explicit cost confirmation before branch creation. Do not apply production DDL or deploy the OAuth function before validation.


### PRP-03 execution checkpoint — DEG-PRP-03A (local main only)
- Implemented canonical Admin route/permission/navigation registry; 35 route definitions and 23 navigation entries.
- Sidebar now renders from the registry; route inventory and mobile drawer regression tests added.
- T1 evidence from the resumed sandbox: registry tests 5/5, Studio Admin contract tests 5/5, targeted ESLint, root typecheck, production build and git diff --check passed.
- Local commits: a3416ca2, a32345e7, d3197d44. GitHub push/connector synchronization is still pending; do not treat these commits as remotely integrated.
- PRP-03 remains IN PROGRESS: audit page-level server actions/data contracts, permission enforcement, loading/error/retry and mobile runtime acceptance.

### PRP-03B — Admin mobile drawer accessibility (2026-12-31)

- **Status:** SOURCE IMPLEMENTED / T1 VERIFIED; T2 NOT TESTED. PRP-03 remains IN PROGRESS.
- Added accessible dialog title and description to both Admin shell mobile navigation drawers; preserved the labelled menu trigger and close-on-navigation behavior.
- Added a regression assertion for both drawer instances and their accessible naming/description semantics.
- Source commits: `6eed43bc` (`AdminLayout.tsx`), `6cff3e55` (`adminRouteRegistry.test.ts`).
- T1: `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` — 6/6 PASS; targeted ESLint — PASS; `npm run typecheck` — PASS; `git diff --check` — PASS.
- T2: no browser/device session executed. Do not treat static source assertions as mobile runtime acceptance.
- Next eligible PRP-03 work: map every Admin route to its actual data source, server action/API, authorization boundary, and loading/empty/error/retry behavior; close real Admin positive/denied workflows with an authorized test identity. Do not mark PRP-03 complete from registry or drawer work alone.
- GitHub sync: local main is ahead of the last confirmed remote main; this resumed sandbox has no GitHub CLI credentials. Push/read-back remains BLOCKED until authenticated GitHub write access is restored. No force-push or branch rewrite.

### PRP-03B verification follow-up — production build (2026-12-31)

- `npm run build` completed with exit code 0 on local HEAD `3d27c5ec8d0eceaab24e15ae679f77429e4f9f15`; `dist/server/index.mjs` was confirmed present (80 KB).
- This strengthens T1 release verification only. Browser/mobile runtime T2 and authenticated Admin action/data proof remain NOT TESTED; PRP-03 remains IN PROGRESS.

### Git synchronization reconciliation gate — 2026-12-31

- **Status: BLOCKED.** The resumed local `main` is not a fast-forward of the current GitHub `main`.
- GitHub API read-back reports remote `main` at `a81ed4dfae786e1f0d237ee92a075520c13a2520`. Local `HEAD` is `513c3f0e5d8da2ddf51fa0411c5ea8500029f928`; common ancestor is `e9f42e5939a1075cc63d76f38907ac08e5102f10`; graph comparison reports 18 remote-only and 17 local-only commits.
- The local and remote trees differ across governance docs and Admin/Auth source. Do not push, reset, force-push, cherry-pick blindly, or overwrite either side. Reconcile the divergent histories and inspect overlapping files before the next implementation slice.
- GitHub CLI authentication is absent in the resumed sandbox. This is a separate write-access limitation; remote read access works.
- PRP-03B remains locally T1 verified, not remotely integrated. Next cursor is safe history/source reconciliation, then PRP-03C Admin route-to-action/data/permission mapping.

## Batch execution checkpoint — 2026-12-31

### DEG-VAULT-DP-002 / PRP-01 OAuth completion — BLOCKED at approval gate

- Read-only inspection of canonical Supabase project `dxijsbbdtwtbwdaajiyn` returned no `public.live_destination_%` tables and no definitions for the legacy OAuth state/provider-secret/connection-secret RPCs. The repository migration `20261224180000_live_destination_oauth_connections.sql` is therefore not reflected in the inspected live schema.
- No production DDL, migration application, Edge Function deployment, secret migration, provider activation or OAuth runtime mutation was performed.
- The Central Vault data plane currently exposes actor-scoped creator credential save/resolve/revoke. A platform-scoped owner for provider-level OAuth client credentials is not yet defined by an accepted contract. Do not emulate a platform identity with a creator UUID or route these credentials through a creator namespace.
- Resume only after the metadata-only forward migration, platform credential ownership contract, isolated PostgreSQL replay and explicit production DDL/deployment approval are ready. Keep OAuth connection activation disabled until exact deployed-runtime positive/negative tests pass.

### PRP-02A/B — Creator Management and Studio review

- Source implementation and T1 evidence remain as recorded above.
- T2 remains PARTIAL: authenticated Admin positive-path tests using an authorized admin identity are not available in this workspace. Do not mark the slice VERIFIED.

### PRP-03 — Admin route registry and control plane

- Source progress: canonical route/owner/guard registry is now the source for Admin sidebar sections and links; route matching handles trailing slashes and sibling-prefix boundaries.
- Added registry invariants for unique IDs, valid layout/index route pairs, existing route modules, valid aliases, explicit owners/guards, privileged Admin/God Mode guards, navigation-to-route coverage, ordered sections and duplicate destinations.
- Targeted registry suite: 9/9 pass. Sidebar targeted ESLint and application typecheck pass.
- Remaining: full route/action-to-server-permission audit, Admin data/action E2E, mobile drawer and device acceptance.

### PRP-04 — Public/auth/account journeys

- Auth form now declares browser autofill semantics and required fields for name, email, password and confirmation.
- Targeted ESLint and application typecheck pass. Authenticated/recovery browser journeys remain unverified; no production auth setting was changed.


### PRP-03C — Admin registry-to-router parity guard (2026-12-31)

- **Status:** PARTIALLY_COMPLETED. T1 static regression evidence passes; T2 authenticated Admin workflow and real runtime authorization are NOT TESTED. PRP-03 remains IN_PROGRESS.
- Added a regression test that reads every registered Admin route module, extracts its literal TanStack `createFileRoute` path, and compares it with the canonical registry path after trailing-slash normalization. This prevents registry/route-tree drift; it does not certify page data/actions or server authorization.
- Changed: `src/lib/admin/adminRouteRegistry.test.ts`.
- Evidence: `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` — 12/12 PASS; targeted ESLint — PASS; `npm run typecheck` — PASS; `npm run build` — exit 0; `git diff --check` — PASS. Existing build warnings: chunk size and upstream TanStack module-level directives.
- T3/PG: NOT APPLICABLE; no database contract/schema changed. T4: static route declaration regression test only. T5: authenticated browser/runtime journey NOT TESTED.
- No database, migration, provider, secret, payment, deployment or production runtime changes.
- Next: PRP-03D — route-to-data/action/authorization and loading/empty/error/retry evidence for operational Admin routes.


### PRP-03D — Admin authorization lookup recovery state (2026-12-31)

- **Status:** PARTIALLY_COMPLETED. T1 source/lint/typecheck evidence passes; T2 authenticated role-denial and transient-service-failure browser tests NOT TESTED. PRP-03 remains IN_PROGRESS.
- Changed `src/components/auth/ProtectedAdminRoute.tsx`: distinguish a failed administrator-role lookup from a confirmed non-admin result. A failed lookup now renders an accessible fail-closed alert with a retry action; it does not silently redirect the administrator away. Retry re-runs the same server-backed Supabase role query, disables while fetching, and does not grant access. Confirmed non-admin remains redirected.
- Verification: targeted ESLint PASS; `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` — 12/12 PASS; `npm run typecheck` PASS; `git diff --check` PASS. Production build from preceding PRP-03C source baseline passed; not rerun after this isolated guard UI change.
- No schema/RLS/policy change, no database mutation, no provider/payment/secret/deployment change. The client role lookup is still not a substitute for server-side authorization on each protected operation; that mapping remains open.
- T1: PARTIAL PASS. T2: NOT TESTED. Next: PRP-03D remaining route-to-data/action/server-authorization mapping and positive/negative browser proof.

### PRP-03E — Admin route guard and feature-gate parity (2026-12-31)

- **Status:** T1 STATIC CHECK COMPLETE; PRP-03 remains IN PROGRESS.
- Added a registry-driven test that verifies the actual route module enforces its declared Admin/God Mode guard and matching feature gate. Intentional redirects/NotFound routes and inherited Outlet layouts are accounted for.
- Evidence: `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` — 13/13 PASS; targeted ESLint PASS; `npm run typecheck` PASS; `git diff --check` PASS.
- Remaining: route-to-data/action/server-permission mapping; Admin positive/negative authenticated browser journeys; mobile/device acceptance. Static source checks are not runtime authorization proof.


## 2026-12-31 — ADR-017 amended: risk-proportionate verification

- Founder directed amendment to remove the blanket T1–T5 + PostgreSQL stop-the-line requirement after every slice.
- New rule: T1 for code read-back; T2 proportionate to executable changes; T3/PG mandatory only for database-affecting contracts; T4 for affected behavior/security; T5 for changed runtime journeys when available.
- Blocked work blocks only real dependents; unrelated development continues. `VERIFIED` requires all applicable checks; `PRODUCTION-CERTIFIED` remains separate. Production DDL, deployment, financial/provider activation and destructive actions remain approval-gated.
- Governance documents updated: ADR_REGISTER, standalone ADR-017, VERIFICATION_PROTOCOL, AGENTS, MASTER_PROMPT, ADR-024, CONTROL_INDEX and NAV_MAP.
- This amendment changes verification workflow, not product completion status or production readiness.


## 2026-12-31 continuation — PRP-03 server authorization contract coverage

- **PRP-03 status:** PARTIALLY VERIFIED; this does not close the Admin control-plane queue item.
- Completed two bounded implementation slices: payout authorization contract tests (3/3) and sensitive-function role-boundary tests (4/4).
- Covered endpoints: `admin-payouts` (super_admin), `admin-platform-control` (super_admin), `admin-provider-control` (super_admin), `admin-live-session-takedown` (super_admin/platform_admin/moderator), and `admin-creator-verification` (super_admin/platform_admin).
- T1 read-back and targeted source-contract tests pass. Targeted ESLint, application typecheck and diff check pass.
- Remaining: all registered Admin route-to-data/action ownership mapping; positive/negative authenticated runtime tests; mobile/device acceptance. Static source tests do not certify runtime authorization.
- No production or database mutation. No credentials or privileged runtime identity were provisioned.

## DEG-LIVE-SIGNAL-001 — Signaling envelope validation (2026-12-31)
- [x] Reject empty session, room, and peer identifiers.
- [x] Reject invalid `sentAt` values.
- [x] Preserve explicit `null` payloads while rejecting a missing payload property.
- [x] Add six focused parser tests; targeted lint and application typecheck pass.
- [ ] Continue with transport-level authorization, replay/ordering, payload-size limits, and authenticated peer lifecycle tests before treating the native signaling/SFU vertical slice as verified.
- Status: IMPLEMENTED / PARTIALLY VERIFIED (parser boundary only); runtime signaling and SFU remain NOT TESTED.

## DEG-LIVE-SFU-002 — SFU health and readiness fail-closed validation (2026-12-31)
- [x] Require nonblank SFU service and node identity.
- [x] Require finite attestation TTL within the existing 1–60 second contract.
- [x] Test missing attested claims, endpoint configuration, signature algorithm, and all public readiness gates.
- [x] Focused signaling/readiness suite: 13/13; targeted lint and application typecheck pass.
- [ ] Verify signed health response cryptographically against a running private SFU; test health endpoint failure/recovery and peer transport in authorized runtime.
- Status: IMPLEMENTED / PARTIALLY VERIFIED (input contract only); runtime SFU and public broadcast remain NOT TESTED / NO-GO.


### DEG-LIVE-SFU-003 — Health probe redirect and cache safety

- **Status:** IMPLEMENTED / T1 VERIFIED; runtime SFU acceptance NOT TESTED.
- Health probe fetch now refuses redirects to prevent bearer-token forwarding and disables intermediary caching for readiness responses.
- Regression tests cover canonical `/healthz` target, bearer header, `redirect: error`, `cache: no-store`, successful health contract and fail-closed redirect errors (2/2 PASS).
- Targeted ESLint, application typecheck and `git diff --check` PASS.
- Does not close cryptographic HMAC attestation verification, authenticated signaling transport, replay/order/payload limits or private SFU runtime acceptance. Public LIVE remains NO-GO.

### DEG-LIVE-SFU-004 — Bounded SFU health response parsing

- **Status:** IMPLEMENTED / T1 + T2 VERIFIED; runtime SFU acceptance NOT TESTED.
- Health probe now streams and caps the response at 16 KiB, rejects oversized declared bodies, missing bodies and malformed JSON, and fails closed on response read errors.
- Regression coverage includes declared and streamed oversize bodies and malformed JSON. Combined live suite: 18/18 PASS; targeted ESLint, app typecheck and diff check PASS.
- Does not close cryptographic HMAC attestation verification, authenticated signaling transport, replay/order/payload limits or private SFU runtime acceptance. Public LIVE remains NO-GO.

### DEG-LIVE-SIGNAL-002 — Signaling envelope resource bounds

- **Status:** IMPLEMENTED / T1 + T2 VERIFIED; transport runtime NOT TESTED.
- Parser rejects identifiers >256 chars, JSON payloads >64 KiB and non-JSON/circular payloads; explicit null payload remains supported.
- Regression tests and focused checks pass (9/9 signaling tests; ESLint, typecheck, diff check).
- Remaining: authenticated socket handshake/peer binding, sequence and replay protection, rate limiting, transport-level byte limits and runtime peer lifecycle acceptance.

## DEG-LIVE-ORCH-001 — Private provisioning and emergency takedown contract verification (2026-12-31)
- [x] Cover private-only provisioning and invalid publisher-capacity rejection before session creation.
- [x] Cover canonical room identity enforcement and compensating close after post-allocation failures.
- [x] Preserve both primary provisioning and cleanup failures for diagnosis.
- [x] Cover ordered emergency containment and ensure all containment steps continue after individual failures.
- [x] Cover audit persistence failure as an explicit failed final step.
- Evidence: `src/server/live/native-live-orchestration.test.ts`; focused live suite 30/30 PASS; targeted ESLint, application typecheck and diff check PASS.
- T3 NOT APPLICABLE. Runtime SFU, durable event deduplication/idempotency, production audit persistence and full runtime takedown acceptance remain NOT TESTED. Public LIVE remains NO-GO.

### DEG-LIVE-SIGNAL-002 — outbound signaling envelope validation
- Status: IMPLEMENTED / PARTIALLY VERIFIED.
- Completed: client-generated envelopes are passed through `parseLiveSignal` before socket transmission; invalid identifiers and oversized/non-serializable payloads cannot be sent. Contract tests cover rejected and accepted send paths.
- Evidence: 12/12 signaling tests, targeted ESLint, application typecheck and diff check PASS.
- Remaining: server-side token/session binding, authenticated peer lifecycle, replay/ordering controls, per-peer rate limits, runtime signaling transport acceptance and E2E. Public LIVE remains NO-GO.

### DEG-LIVE-TOKEN-001 — signaling grant adapter preflight
- Status: IMPLEMENTED / PARTIALLY VERIFIED.
- Completed: adapter rejects malformed identity, unsupported role and invalid TTL before authorization; denial prevents token signing and audit persistence.
- Evidence: focused live suite, ESLint, application typecheck and diff check PASS.
- Remaining: authoritative route/RPC integration tests, SFU-side EdDSA signature and claims verification, token revocation/replay enforcement, runtime signaling transport and E2E. Public LIVE remains NO-GO.

### DEG-LIVE-TOKEN-002 — EdDSA grant signing contract
- Status: IMPLEMENTED / PARTIALLY VERIFIED.
- Completed: ephemeral-key regression test independently verifies JWT Ed25519 signature, protected header, issuer/audience, subject/role/room/session claims, JTI, exact 60–120 second TTL representation, expiry and authorization-before-audit ordering.
- Evidence: `native-signaling-token-adapter.test.ts` 5/5 PASS; targeted ESLint, application typecheck and diff check PASS.
- Remaining: deployed SFU signature/claim verification, issuer/audience/key-rotation policy at verifier, JTI revocation/replay enforcement, authenticated runtime transport and E2E. Public LIVE remains NO-GO.

### DEG-LIVE-SFU-TOKEN-001 — SFU grant claim hardening
- Status: IMPLEMENTED / PARTIALLY VERIFIED.
- Completed: verifier rejects whitespace/empty identity claims, overlong subject/room/session/JTI values and signed grants shorter than the control-plane 60-second minimum; upper TTL bound and signature/issuer/audience checks retained.
- Evidence: `services/degame-native-media` tests 12/12 PASS; service TypeScript check and diff check PASS.
- Remaining: deployed SFU/key-distribution acceptance, cross-node revocation/replay semantics, runtime operations and production E2E. Public LIVE remains NO-GO.

### DEG-LIVE-JOIN-ROLLBACK-001 — participant join compensation
- Status: IMPLEMENTED / PARTIALLY VERIFIED.
- Completed: peer negotiation/setup failure now removes participant state, clears expiry timer, closes socket/peer and keeps JTI consumed; negotiation failure propagates to join compensation instead of being swallowed.
- Evidence: native media tests 13/13 PASS, service typecheck, targeted ESLint and diff check PASS.
- Remaining: distributed replay protection, deployed SFU acceptance and runtime E2E. Public LIVE remains NO-GO.

### DEG-LIVE-SOCKET-JOIN-ORDER-001 — serialize signaling behind authenticated join
- Status: IMPLEMENTED / PARTIALLY VERIFIED.
- Completed: inbound signaling queue awaits grant-backed participant join; rejected joins close with 4403 and queued messages are dropped. Server WebSocket frame cap is 64 KiB and compression remains disabled.
- Evidence: native media tests 13/13 PASS; service typecheck, targeted ESLint and diff check PASS.
- Remaining: deployed runtime ordering, transport rate limiting, distributed replay protection and runtime E2E. Public LIVE remains NO-GO.

## 2026-12-31 — Native signaling transport continuation batch

### DEG-LIVE-JOIN-002 / DEG-LIVE-JOIN-003 — disconnect during pending join
- [x] If a socket closes before grant-backed participant join settles, await participant removal after join completion.
- [x] Do not send a redundant 4403 close after the peer has already disconnected.
- [x] Integration test gates join, disconnects the socket, releases join, and proves the peer is closed and subscriber count returns to zero.
- Status: IMPLEMENTED / LOCALLY VERIFIED. Deployed SFU ordering remains NOT TESTED.

### DEG-LIVE-RATE-001 through DEG-LIVE-RATE-008 — per-connection signaling admission control
- [x] Add a monotonic-clock token bucket with bounded fractional refill and validated options.
- [x] Add deterministic burst, refill, cap, backward-clock, retry-delay and invalid-config tests.
- [x] Apply a per-authenticated-connection limiter before queuing inbound frames; close with 4429 on excess.
- [x] Prove a real local WebSocket burst is rejected with 4429.
- [x] Externalize burst/refill thresholds through validated runtime configuration.
- [x] Verify default/custom/invalid configuration and document the operational controls.
- Status: IMPLEMENTED / LOCALLY VERIFIED. This is node-local; it is not distributed or per-IP rate limiting.

### DEG-LIVE-SIGNAL-003 / DEG-LIVE-SIGNAL-004 — invalid signaling fail-closed
- [x] Close invalid or unsupported signaling messages with 4400 instead of silently ignoring protocol errors.
- [x] Preserve 4401 for expired/inactive grants.
- [x] Prove a validly authenticated socket with a mismatched participant envelope closes with 4400.
- Status: IMPLEMENTED / LOCALLY VERIFIED. Runtime negotiation and deployed client compatibility remain NOT TESTED.

### DEG-LIVE-QUEUE-001 through DEG-LIVE-QUEUE-005 — bounded inbound message queue
- [x] Bound pending per-socket message work; default 128.
- [x] Externalize and validate the bound through DEGAME_SIGNALING_MAX_PENDING_MESSAGES.
- [x] Close overflowing sockets with 4429 and discard already queued work after socket closure.
- [x] Prove queue overflow while join is pending and verify post-disconnect participant cleanup.
- [x] Document configuration and node-local limitation.
- Status: IMPLEMENTED / LOCALLY VERIFIED. Cross-node queue/admission coordination is NOT IMPLEMENTED.

### Batch verification and stop line
- Full native media suite: 19/19 PASS.
- Native media TypeScript check: PASS.
- Targeted ESLint across all changed TypeScript files: PASS.
- git diff --check: PASS.
- No database contract/schema, migration, provider, secret, payment, deployment, DNS or production runtime changed.
- Public LIVE remains NO-GO. Durable cross-node JTI replay protection, shared room state, deployed SFU/runtime ordering, per-IP admission controls, coturn/NAT/device/OBS tests and production load/soak remain open.
- Next eligible work: design and implement a provider-neutral shared replay/room-state capability without introducing an unapproved production DB contract; independent application work may continue. Production media deployment/runtime certification remains approval-gated.


### PRP-03F–03X — Admin route loading and render-failure resilience (2026-12-31)

- **Status:** SOURCE IMPLEMENTED / T1 VERIFIED for the covered Admin shell and 14 core routes; PRP-03 remains IN PROGRESS.
- DEG-PRP-03F: shared Admin shell now contains lazy-page/render failures inside AdminRouteErrorBoundary. The Admin navigation/header remain mounted; the fallback is accessible, does not expose raw exception text, logs a bounded diagnostic and offers an explicit reload action.
- DEG-PRP-03G: regression coverage verifies boundary wiring, alert semantics, safe error presentation and retained navigation.
- DEG-PRP-03H/I: added AdminRouteLoading with role=status, polite live announcement, accessible name and visible progress indicator; added semantic regression coverage.
- DEG-PRP-03J–03W: standardized the shared loading fallback on Dashboard, Analytics, Creators, Creator Applications, Studio Applications, Live, Screenings, Ticketing, Tickets, Users, Payouts, Sales, Promo Codes and Gifts route modules (14 routes; one file per commit).
- DEG-PRP-03X: regression test enforces shared loading fallback adoption across the 14 covered core Admin routes.
- Source commits: 561be8fa, e2ac1d93, 81309abc, 65a8dcab, 5b0455a5, 8bb9dd93, de0420e3, 8c2c58e4, 9de12848, 0c047f88, f6d64897, 0b72218f, c9921563, 6bdb221f, 41d4aefc, 23fe104f, 59cce32d, 9e86987b, 0450d0d6.
- Verification on exact source HEAD 0450d0d669fc0f508de67460f564ffe03c87fbeb: Admin registry suite 16/16 PASS; targeted ESLint across all 16 changed source/test paths PASS; npm run typecheck PASS; npm run build EXIT 0; git diff --check PASS.
- Build emitted existing large-chunk and upstream TanStack use-client directive warnings; build still completed successfully.
- T3/PG: NOT APPLICABLE; no database contract, schema, migration, RLS or grants changed. T5: authenticated Admin browser/device and screen-reader runtime acceptance NOT TESTED.
- Remaining: 15 other Admin route modules still use their existing fallback; route-to-data/action/server-permission mapping, page-level operational workflows, authorized positive/negative Admin browser tests and mobile/device acceptance remain open. No PRP-03 completion claim.
- No database, provider, secret, payment, payout, DNS, deployment or production runtime mutation. Public LIVE remains NO-GO.


### PRP-03 batch CI follow-up

- GitHub Actions run 53041405337 failed in TanStack dependency preflight during tanstack-start-core:post-build / nitro:preview with "Failed to start the Vite preview server for prerendering."
- Local production build on the same source commit completed successfully. Root cause is not yet confirmed; do not label the CI run as passed or infer that the failure is unrelated to source until reproduced.
- Next: diagnose the CI-only preview-server startup failure, then continue the remaining 15 Admin route loading fallbacks and route-to-data/action/server-permission mapping. PRP-03 remains IN PROGRESS.


## 2026-12-31 — PRP-03 Admin loading continuation (DEG-PRP-03Y01–03Y12)

- **Status:** 12 source/test slices implemented; T1/T2 local verification PASS. PRP-03 remains IN_PROGRESS.
- Standardized the shared accessible AdminRouteLoading fallback on 11 further route modules: Developer, Creator Management alias, God Mode, Marketplace, Monetization, OTT, Providers, Brand Profiles, Branding alias, Email Settings and Verification/Test Environment.
- Added regression coverage for all 11 new route integrations. Combined Admin route registry suite now 17/17 PASS.
- The prior batch had standardized 14 routes; 25 route modules now use the shared fallback. Four route modules still retain legacy loading markup: src/routes/admin/settings/index.tsx, src/routes/admin/support/index.tsx, src/routes/admin/support/knowledgebase.tsx, and src/routes/admin/xr.tsx.
- Source/test commit IDs: 5d9d30a9, 6fdedc2c, b03f6596, add0cd74, 72482750, a35a9667, 076f72cd, d67919fa, ffc4a297, 22a59728, e0031002, 339df287.
- Exact source/test HEAD: 339df2874807ef9bace4b903174996c5250337aa.
- Evidence: npx tsx --test src/lib/admin/adminRouteRegistry.test.ts 17/17 PASS; ESLint run per each changed route and test PASS; npm run typecheck PASS; CI=true npm run build EXIT 0 (1 route prerendered); git diff --check PASS.
- The previous GitHub Actions run 53041405337 failed after Wrangler preview reported ready, during Nitro prerender. The same CI=true npm run build now passes locally; this does not explain or erase the earlier GitHub failure. Re-run the exact workflow against the pushed batch SHA and retain its actual result.
- T3/PG NOT APPLICABLE; no database contract/schema/migration/RLS/grant changed. T5 authenticated Admin browser/device/screen-reader and real role/action flows NOT TESTED.
- Remaining PRP-03 work: four legacy route fallbacks, route-to-data/action/server-permission mapping, working real actions/data and audit, Admin CMS operational flows, authenticated positive/negative role E2E, mobile/device acceptance. Do not mark PRP-03 complete.
- No production DB, provider, secret, payment, payout, DNS, deployment or runtime mutation. Public LIVE remains NO-GO.
- Next eligible source work: finish the four remaining route loading fallbacks, then implement evidence-backed route/action/data/permission mapping and the next real Admin operational workflow. Do not treat static route/loading tests as authorization proof.


### TanStack preview-port failure — recheck after PRP-03Y (2026-12-31)

- GitHub Actions run 53044258588 was manually dispatched against main SHA c9b9744d3c6b9bc53301508681de02cdb238bf0e. The workflow again failed during the TanStack production build at the Vite prerender preview startup.
- Exact nested cause: GetPortError — timeout waiting for ephemeral port 37401 after 20 retries at 500 ms intervals. The workflow's preceding checkout, route generation, React Router inventory, lockfile validation and npm ci steps passed.
- A separate push-triggered run 53044253616 was cancelled by workflow concurrency when the manual dispatch started.
- The same current source passed CI=true npm run build in the persistent Vercel sandbox (EXIT 0; one route prerendered). This isolates the repeatable discrepancy to GitHub runner Vite preview port acquisition; it does not prove the specific network/bind cause.
- Next CI slice: make prerender preview binding deterministic for CI (explicit loopback host and/or deterministic available-port strategy), add a regression/config check, and rerun the workflow. Do not patch node_modules or suppress prerender failure. Keep the GitHub CI gate open until exact-main run passes.


## 2026-12-31 — PRP-03 final Admin loading route continuation (DEG-PRP-03Z01–03Z05)

- **Status:** Shared loading fallback adoption is complete across the 29 Admin route modules inventoried in this workstream. PRP-03 remains IN_PROGRESS.
- Four final route modules now use `AdminRouteLoading`: Settings index (NotFound route), Support Inbox, Support Knowledgebase and XR. Their existing route guards/feature gate and page ownership remain unchanged.
- Added regression coverage for these four routes; Admin route registry suite is now 18/18 PASS.
- Commits: `fad35ec9`, `c27ff687`, `91898dab`, `d3d27ab4`, `442e59fc`.
- Verification: four per-file ESLint checks PASS; `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` 18/18 PASS; test-file ESLint PASS; `npm run typecheck` PASS; `CI=true npm run build` EXIT 0; `git diff --check` PASS. Build emitted a cgroup memory warning near the 4 GiB limit; the build still exited successfully.
- T3/PG NOT APPLICABLE. T5 authenticated Admin browser/device/screen-reader and positive/negative action authorization E2E NOT TESTED. This closes only the route loading fallback subtask, not PRP-03.
- Next: route-by-route evidence mapping for Admin data sources, server actions/API handlers, authorization checks, and loading/empty/error/retry behavior; then implement the next real Admin workflow. Static route metadata is not runtime authorization proof.

### TanStack prerender preview binding follow-up
- Commit `9272e089881e5673739f5729db31d7e08d6f5b99` sets Vite preview host to loopback. Exact-main GitHub Actions run `53044689655` still FAILED at TanStack prerender preview startup with `GetPortError: Timeout waiting for port 33901 after 20 retries with 500ms interval`. Therefore the loopback host setting did not resolve the CI failure.
- Do not mark the CI issue resolved. Next action is to inspect the `get-port`/Vite preview ephemeral-port acquisition path and design a supported deterministic fix without patching node_modules or disabling prerender. Keep CI gate open until an exact-main workflow succeeds.


### Exact-main CI recheck after final Admin route batch
- Manually dispatched TanStack dependency preflight run `53046416128` against exact main SHA `685160e060cae9c201ca77477b7d97a19bd60d2a`; it FAILED in the production build step with `GetPortError: Timeout waiting for port 43619 after 20 retries with 500ms interval`. Checkout, Node setup, route generation, React Router inventory, lockfile validation and npm ci all passed.
- A push-triggered run `53046395413` was also observed in progress at the same exact SHA when the manual run was started; it was not used as passing evidence. CI remains open. The preview host override did not fix the ephemeral port acquisition.

## CI recovery — 2027-01-01

- [x] Resolve the TanStack/Nitro prerender readiness failure on GitHub Actions: set `HOST=localhost`, preinstall pinned `wrangler@4.177.0` before prerender, add a regression contract test, and include that test in the workflow path filters.
- [x] Exact-main workflow run `53158543916` (run 461) on `fb2c533e3e60e51ca50b5857198734e3820a8e4a` passed all configured stages: route generation/import inventory, lockfile check, npm ci, Wrangler setup, contract test, production build, TypeScript, unit tests, Nitro SSR/PWA smoke, and TanStack navigation E2E.
- [ ] PRP-03 Admin control-plane completeness remains IN_PROGRESS. Continue route-to-data/action/server-permission mapping, real operational workflows, audit evidence, authenticated positive/negative authorization E2E, and browser/mobile/accessibility acceptance. The route-component resolution regression is not a substitute for these requirements.
- Release remains NO-GO; no production DB/schema/migration, provider/payment activation, deployment, or Public LIVE action is authorized by this CI recovery.

## Current continuation checkpoint — 2027-01-01

**Code baseline:** `0c6042e6818840ddca3e5dac5d2920af56c5f10a` — pushed to `main`; exact-SHA GitHub Actions run `53194621688` PASS. Local verification: 39 targeted Node tests PASS, targeted ESLint PASS, typecheck PASS, production build EXIT 0, local navigation-stability Playwright 1/1 PASS.

**Live service state:** `admin-provider-control` v554, `admin-studio-management` v10 and `admin-analytics-overview` v107 are active with `verify_jwt=true` and deployed-source parity. Cloudflare API Worker `/healthz` returns 200; protected Vault route and both admin Edge Function POST endpoints reject unauthenticated requests with 401. The private Worker-origin setting is configured. Resend, Flutterwave, mobile money, Paystack and Stripe bindings remain disabled; Public LIVE remains NO-GO.

**Migration safety:** live ledger 348 rows; current migration directory 76 SQL files; legacy archive 403. The archive verifier confirms 283 canonical rows and 283 exact executed-body matches, zero unmatched bodies, 32 reviewed token-different dispositions and 75 exact executed-body archive additions. The 65 additional ledger rows include 18 entries covered by the separate 2026-12-20 reconciliation and 47 later entries; body comparison finds 43 exact matches, 2 limited normalized matches, 17 candidate/body mismatches and 3 rows without a direct source candidate. The 20 mismatches include 18 later entries. See `MIGRATION_DRIFT_AUDIT_2027-01-01.md`. No production DDL, replay or migration-history mutation.

**Next execution order:** PRP-00 complete migration/source-of-truth reconciliation without mutating history; PRP-01 authenticated Vault lifecycle and redaction; PRP-02 authenticated creator identity/RBAC and action acceptance; PRP-03 authenticated Admin route/action, permission, device and accessibility acceptance. Do not mark these P0 items complete from static tests or unauthenticated denial checks alone.
