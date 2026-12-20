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
| 3 | Creator/Pages follow and watch | Public catalogue and follow gaps; canonical Page/follow adapter and playback proof |
| 4 | Community and multi-guest | Live community/reactions exist; RLS-first reaction broadcast committed; chat, moderation, reports, rate limits and guest roles remain |
| 5 | Purchase/claim pass | Canonical entitlement view and pass API; provider confirmation, receipt, guest claim and native pass proof remain |
| 6 | Ticketed live/replay | Separate live/VOD authorization; guest continuity, rights/expiry and replay runtime proof remain |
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
| 18 | Page/team/org | Storefront shell only; canonical Page adapter, ownership, invites, role scopes and revocation remain |
| 19 | Analytics | Source provenance and product-specific revenue reporting remain |
| 20 | Financial closeout/payout | One immutable ledger, reserves, compliance, eligibility, provider reconciliation remain |
| 21 | Creator organisation operations | Recurring catalogue/events/team/audience continuity remains |
| 22 | Web/PWA/native continuity | Expo/Flutter role, checkout, deep links, push, OTA, playback and physical-device proof remain |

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

## Verification ledger
For every slice record exact source SHA, T1 read-back, applicable T2 checks, T3/PG schema/RLS evidence, T4 positive/denied/failure/retry/idempotency/recovery tests and T5 runtime/device evidence. Missing evidence is NOT TESTED or BLOCKED, never PASS.
