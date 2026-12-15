# DeGame — Architecture and Domain Contract Baseline

**Product:** DeGame  
**Domain:** `degame.tv`  
**Status:** Target architecture to reconcile with existing source, schema, migrations and provider implementations. Not a claim of current implementation.

## 1. Architecture rule

**Inspect → Reuse → Reconcile → Wire → Unify → Harden → Verify.**

Do not create duplicate registries, wallets, ledgers, ticket systems, payment paths, entitlement systems, notifications, verification queues or lifecycle engines merely because multiple implementations exist. First establish the current canonical implementation and its consumers. Preserve data and compatibility.

Architecture should be modular and provider-agnostic, but not fragmented into unrelated products or premature microservices. Separate domain contracts from provider adapters. Use existing runtime boundaries unless evidence justifies a change.

## 2. Canonical domain boundaries

The following domains must have one authoritative source of truth each:

| Domain | Canonical responsibility | Invariants |
|---|---|---|
| Identity & Access | Accounts, sessions, roles, claims, permissions | Guest and registered identity safely linked; least privilege |
| Creator/Business Verification | Applications, KYC/KYB cases, evidence, review and decision | One case-management model; no Studio grant before approval |
| Catalogue | Titles, series, episodes, clips, metadata and rights | Stable IDs and lifecycle; no duplicate content catalogues |
| Event & Schedule | Live events, premieres, schedules, availability | Authoritative timestamps and idempotent state transitions |
| Media Assets | Uploads, source files, renditions, thumbnails, captions | Ownership, rights, storage lifecycle and QC |
| Live Broadcast | Ingest sessions, destinations, stream state and health | Provider-confirmed lifecycle and signed/deduplicated events |
| Playback | Playback session/token and policy decision | Entitlement, time, territory, age and device checks server-side |
| Ticket & Entitlement | Canonical pass, ticket status and access grant | Payment-confirmed access; no UI-only authorisation |
| Checkout & Payment | Pricing, orders, provider transactions and reconciliation | Server-side amount, idempotency and status reconciliation |
| Wallet & Ledger | Balances derived from immutable ledger and transactions | One financial journal; no silent balance mutation |
| Settlement & Payout | Fees, commissions, escrow, net payable and disbursement | Reconciled, verified, auditable and idempotent |
| Membership & Rewards | Recurring tiers, perks, gift membership and reward entitlements | Distinguish money, purchased coins and promotional rewards |
| Community | Follows, chat, polls, reactions, moderation and reports | Scoped permissions, safety and privacy |
| Notifications | Templates, preferences, delivery jobs and status | Delivery failure cannot corrupt domain transaction |
| Provider Registry | Capability, adapter, priority, health and configuration | Replaceable provider, server-side secret references |
| Domain & Branding | Theme tokens, microsite domains, routing and SSL state | Runtime-configurable; creator theme cannot hide trust controls |
| Analytics | Event taxonomy, attribution, metric provenance and reports | No fabricated counts; external and native metrics separated |
| Support | Cases, knowledge, attachments, SLA and agent access | Separate from public chat and financial truth |
| Platform Governance | Policies, feature gates, fees, audit and operator actions | RBAC, audit, approval and recoverability |

These are logical domain boundaries, not an instruction to create a new table/service for each row. Reuse existing canonical objects and contracts after audit.

## 3. Shared end-to-end contracts

### 3.1 Identity and account claim
- Guest email purchase must not create an unverified privileged account.
- Account claim requires proof of email ownership and safe handling of an existing account.
- Never silently merge identities based only on matching email text.
- Studio/Admin access is permission- and approval-based.

### 3.2 Checkout orchestration
Keep checkout as a shared orchestration contract, not necessarily one giant function. Product type and policy select pricing, payment adapter and fulfilment:
1. Resolve canonical product/event.
2. Recalculate price, fees, currency and eligibility server-side.
3. Create idempotent order/payment attempt.
4. Call configured payment adapter.
5. Receive and verify provider result/webhook.
6. Reconcile final transaction status.
7. Fulfil ticket/membership/other entitlement only after confirmed payment.
8. Post immutable ledger entries.
9. Trigger notifications and analytics events.
10. Handle refund/reversal/chargeback through compensating ledger entries and access policy.

Existing `process-payment` and `process-live-payment` paths must be audited. Prefer a shared contract and reusable services/adapters over a risky monolithic rewrite.

### 3.3 Ticket and playback authorisation
Ticket issuance is linked to canonical order/payment state. Playback authorisation evaluates entitlement, event/content state, time window, territory, age, device/concurrency limits, refund/revocation and account/guest identity. Secure token issuance and session validation happen server-side. Preserve existing watch URLs through aliases during consolidation.

### 3.4 Content/event lifecycle
Use a single state-transition contract with typed domain events. Candidate lifecycle:
DRAFT → SCHEDULED → ON_SALE → PRE_SHOW → LIVE → PROCESSING → REPLAY_AVAILABLE → VOD_AVAILABLE → EXPIRED/DELISTED.
Support cancellation, postponement, provider failure, processing failure, replay rejection, refund and re-release paths. Confirm actual existing enum/state model before migration.

### 3.5 Video provider contract
Normalise capabilities and operations: provision, issue/rotate/revoke ingest credentials, get stream status, end stream, record, transcode, package, deliver, retrieve health, configure destinations and reconcile webhooks. Provider adapters declare supported ingest, protocols, latency, ABR, recording, DRM, captions, simulcast and analytics. Do not assume all providers support all capabilities.

### 3.6 Provider registry
Registry entries should describe provider, capability, supported operations, regions, configuration schema, secret references, priority/fallback, health, quotas, cost metadata and status. Credentials remain in Vault/secret manager. Client receives only safe public capability/configuration information.

### 3.7 Notifications
Domain services emit events; one notification orchestration layer resolves templates, user preferences, delivery channels, retries and status. Notification delivery is not the transaction source of truth.

### 3.8 Wallet, ledger and settlement
- One canonical wallet and immutable ledger.
- Financial records are append-only; corrections use compensating entries.
- One settlement/payout engine.
- Ticket sales, tips, gifts, memberships, coins and ads use distinct transaction types but reconcile to shared accounting.
- Separate purchased coins from earned/promotional rewards.
- No provider callback directly mutates a withdrawable balance without verified ledger posting.
- Reconciliation and event-level statements must expose gross, fees, taxes where applicable, refunds, chargebacks, net and payout state.

### 3.9 Community and safety
Live chat is not support chat. Shared infrastructure can be reused but domain tables, access policies, retention and audit must remain appropriately separated. Moderation actions are scoped, reversible where appropriate and audited.

## 4. Reconciliation hypotheses requiring Phase 0 proof

The following are leads from prior repository review/context, not verified current facts:
- Multiple creator application entry points may exist; consolidate UX into one “Become a Creator” journey while preserving compatible routes.
- Legacy profile KYC fields may coexist with a newer identity-verification model; select a canonical model only after data and consumer mapping.
- Multiple admin review screens may overlap; unify queue experience without deleting specialised review actions.
- Cinema and live payment functions may be separate; unify orchestration contract while retaining specialised adapters where needed.
- VOD and live watch routes may be separate; unify player experience and preserve route aliases.
- Admin pages may exist without navigation routes; audit before routing or retiring.
- An open draft PR #2 may contain Creator OS/event work; inspect status, diff, conflicts and CI before merging or duplicating.
- `STATE.md` and `QUEUE.md` previously recorded a baseline audit TODO; current evidence must be checked.
- A tracked root `.env` was previously reported; inspect current tree and history, do not expose secrets, and remediate only with safe rotation and deployment plan.
- Prior notes mention `creatorOS.ts`, `identity_verifications`, `business_verifications`, `run-identity-provider`, `kyb-docs`, `domain-control`, `ReleaseDomainRouter`, `wallet_ledger`, `personal_wallet_*`, `creator_gift_catalog`, `process-event-contribution`, `media-provider-control`, `live-stream-webhook`, `authorize-live-playback`, `get-playback-url`, `simulcast_targets`, `studio_memberships`, `FeatureGate`, `platform-ai` and `ai-concierge`. Every object/function must be confirmed in the current branch and schema before relying on it.

## 5. Consolidation rules

1. One application path for Creator/Business onboarding; preserve aliases and data.
2. One canonical verification case model and unified review queue.
3. One checkout orchestration contract; no unsafe big-bang rewrite.
4. One ticket/entitlement source of truth.
5. One unified player experience with route aliases where needed.
6. One content/event lifecycle and scheduling engine.
7. One wallet, immutable ledger and settlement engine.
8. One universal gifting/tipping engine, reusing the canonical ledger.
9. One provider registry and Vault/secret reference pattern.
10. One notification orchestration service.
11. One shared application shell with Watching, Studio and Admin modes.
12. Separate public live chat from support chat.
13. Distinguish DeGame-native metrics from external platform metrics.
14. Retain specialised adapters and policy differences without duplicating domain truth.

## 6. Provider and integration capability groups

- Video ingest, streaming, transcoding, packaging, storage and CDN.
- Payment and payout.
- Identity/KYC/KYB.
- Email, SMS and push.
- Twitch, Kick, YouTube and other external platforms.
- DNS, custom domains and certificates.
- Analytics, observability and anti-abuse.
- AI/model providers.

For each provider record: capability, adapter, credentials reference, scopes, region, status, sandbox/live state, health, fallback, quotas, cost, data residency, legal/contract status and evidence. Do not store actual secret values in this document.

## 7. Security and data rules

- Server-side validation at trust boundaries.
- RLS/RBAC and tenant isolation where applicable.
- No client-trusted pricing or access decisions.
- Signed webhooks, replay protection, deduplication and idempotent processing.
- Secure expiring guest links and playback tokens.
- Secret values never committed or logged.
- Sensitive verification and payout data protected and access-audited.
- Migrations use expand/backfill/contract where risky, with backup and rollback.
- No destructive production action without explicit approval.
- Customer content/data remains exportable and portable.
- All privileged actions are auditable.

## 8. Implementation and evidence doctrine

Phase 0 must map actual routes, components, functions, tables, RLS policies, triggers, jobs, provider adapters, secrets/configuration, tests, CI, PRs and deployment state. Every feature receives one status: documented, implemented, partial, blocked, unverified, verified or production-certified.

No domain consolidation, schema migration, route retirement or provider switch until dependencies and data are mapped. Update `NAV_MAP.md` only with verified current topology; use this document for target architecture. Record conflicts in ADRs and evidence in LEDGER.

## 9. External dependencies

Potential external dependencies include video/CDN/transcoding/storage, email/SMS/push, payment/payout, KYC/KYB, DNS/certificates, Twitch/Kick/YouTube developer apps, app-store accounts, AI providers and jurisdiction-specific legal/compliance advice. Availability, credentials, terms, quotas and live activation must be independently verified.
