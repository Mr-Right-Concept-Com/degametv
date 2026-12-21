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
