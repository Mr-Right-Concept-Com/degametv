# Unified Live Entertainment, Ticketing, Simulcast and Paid VOD Contract

**Status:** Founder-approved product direction; implementation and schema acceptance NOT CERTIFIED. This contract extends the Master Product Specification. Existing DeGame canonical contracts and source take precedence where already implemented.

## 1. Product outcome and journeys

DeGame is one live-entertainment and virtual-venue OS connecting:
1. **Creator / Organizer:** create, configure, publish, broadcast, moderate, process replay/VOD and reconcile earnings.
2. **Ticket Buyer / Paid Viewer:** discover, purchase/claim access, enter lobby, watch protected live content and use included replay rights.
3. **Free / Social Discovery Viewer:** discover open/teaser content, watch permitted free portions, follow/interact, convert through an inline gate and purchase replay after the event.

All journeys share one identity, catalogue/event, media, ticket/pass, payment, entitlement, wallet, immutable ledger, settlement, notification and provider registry. No parallel app/backend or duplicate domain systems.

## 2. Four unified navigation zones

| Zone | Target surfaces | Purpose |
|---|---|---|
| Public Discovery & Event Hub | Home: Live Now, Upcoming Premieres, Replays; channel/profile; event microsite | Discover free/paid events, trailers, RSVP, ticket and replay purchase |
| Unified Watch Room | Adaptive player, lobby, gate overlay, chat/polls/tips/gifts/merch/VIP where entitled | One player adapts to Free, Teaser, Ticketed Live and VOD |
| Creator Studio & Broadcast Deck | Event builder, access/pricing, simulcast manager, live control room, post-show/VOD, analytics/payout | Configure, publish, broadcast, moderate and reconcile |
| Viewer Wallet & Library | My Tickets/Passes, active replays, watch history, receipts | Manage canonical pass and access lifecycle |

Target route families: `/e/:slug` (or verified custom-domain alias), `/watch/:id`, `/studio/events/:id`, `/studio/live/:id`, plus existing account ticket/library routes. These are target routes, not proof routes exist. Reconcile with current TanStack routes before adding anything. A custom subdomain is an optional alias, not a separate event model.

## 3. Event modes and lifecycle

Modes: **Free/Public Room**, **Ticketed/PPV**, **Hybrid/Gated**. Event configuration includes organizer, title/description, artwork/trailer, lineup, schedule/timezone, ticket tiers, sale windows, inventory, territory/age/device rules, replay window and publication status.

Conceptual lifecycle vocabulary: DRAFT → SCHEDULED → PRE_SHOW_LOBBY → LIVE_OPEN or LIVE_GATED → ENDED → VOD_PROCESSING → VOD_READY → ARCHIVED, with CANCELLED, POSTPONED and FAILED branches. This is not an adopted enum: reconcile with existing screening/event/live-stream state models. All transitions are server-authoritative, guarded, audited and idempotent. Client timers never advance state. A hybrid gate switch must update the primary platform gate and emit idempotent events to clients/relay workers; social relay failure cannot interrupt the primary stream.

## 4. Ticketing, pricing and payment

Tiers may include Free RSVP, Early Bird, General Admission, VIP, Group/Watch-Party and other approved variants. Tier policy may define price/currency, capacity, sale window, concurrent stream cap, backstage rights and replay duration. Localized prices/payment methods are enabled only where merchant eligibility, jurisdiction, currency, risk, provider and settlement contracts are proven.

Canonical checkout: server validates event/tier/quantity/price/rights/inventory → creates expiring reservation if the existing contract requires it → idempotent payment attempt → verified callback/status reconciliation → atomic canonical ticket/pass and entitlement finalization with ledger entries → receipt and secure access/claim instructions. Email/SMS failure cannot erase a confirmed purchase. Cover pending, timeout, failure, duplicate/out-of-order callbacks, expired hold, cancellation, partial/full refund, chargeback and reversal. Never trust client price, callback query params or redirect success. Preserve one canonical payment, ticket, entitlement, wallet and immutable ledger.

The founder mentioned bank transfer, USSD, mobile money, local/global cards, Apple/Google Pay and stablecoins as examples. They are capability goals, not promised rails. Enable only after official adapter, legal/merchant eligibility, fees, refunds, webhook and reconciliation verification. Stablecoin support is not assumed.

## 5. Guest access, lobby and concurrency

Guest-first email purchase may be supported where policy permits. Claim links/tokens must be high-entropy, scoped, stored hashed where appropriate, expiring, revocable/rotatable, rate-limited and resistant to enumeration/replay. Do not expose raw tokens in QR codes, analytics, logs or referrers. A link alone is not entitlement. Lobby may provide countdown, event info, allowed pre-show chat and device/audio checks.

Device-cap policy (reject newest, evict oldest, or ask account holder) must be explicitly selected and tested; never silently evict. PostgreSQL remains durable source of truth. Redis/ephemeral leases are optional only after measured need and accepted ADR defining atomicity, TTL, fail-open/closed, recovery and audit sync. The proposed Sorted Set/Lua design and heartbeat/eviction timings are not adopted defaults.

## 6. Unified protected playback and media pipeline

Target pipeline: INGEST → VALIDATE → TRANSCODE → PACKAGE → DELIVER → RECORD → PROCESS → REPLAY/VOD → EXPIRE/ARCHIVE. Ingest candidates include professional encoders and supported mobile/browser capture using RTMP/SRT/WebRTC where actual infrastructure permits. Protocol/provider names belong in adapters.

One player supports public, teaser, PPV live, replay/VOD and separately entitled backstage/multi-angle. Playback authorization checks payment/pass, event/content lifecycle, time window, territory/rights, age, device/session cap, refund/chargeback/suspension/revocation and provider/media availability. Never expose ingest credentials, permanent private manifests, origin secrets or DRM keys.

Adaptive targets include 240p/360p data-aware renditions, HD/higher resolution where available, and audio-only where supported. 4K, low latency, multi-angle and audio-only are capabilities, not unconditional promises. Paid protection may include short-lived signed manifests, encryption, supported DRM and session watermarking; do not claim DRM on unsupported device paths or guarantee prevention of screen capture. Watermarks must not expose PII.

## 7. Simulcast and social funnel

Creator Studio may connect authorized social destinations through replaceable OAuth/RTMP adapters. Founder examples: YouTube, TikTok, Instagram, Facebook, X and custom RTMP. Availability, API access, account eligibility, quotas and terms differ; none is guaranteed. Each target has independent encrypted credentials, health, retry/backoff, status and audit history.

Modes: **Full Mirror** (permitted full stream) and **Teaser Funnel** (bounded preview then cutoff/gate). A failed destination must never interrupt DeGame's primary stream. Retry is bounded/jittered; completed teaser cutoff must not auto-reconnect. No scraping, unsupported automation or assumed cross-platform chat ingestion.

## 8. Creator live control room and engagement

Target control room: ingest/stream state, program preview, health/bitrate, platform and external viewer metrics with source disclosure, simulcast health, moderated chat, pinned offers, poll controls, gate switch, end-show and VOD processing. External audience counts may be combined only when reliable APIs permit; otherwise label estimated/unknown.

Chat, polls, tips/gifts, merch/ticket CTAs and VIP/backstage are independently permissioned, rate-limited, moderated and auditable. Monetary actions use canonical ledger. Never fabricate viewers, poll results, tips or payouts.

## 9. Live-to-VOD, replay and settlement

Stream end triggers recording finalization and processing—not immediate public availability. VOD is ready only after packaging, rights, QC/moderation, metadata and delivery checks pass. Existing ticket holders receive only the replay rights included in their purchase; standalone VOD purchases use canonical checkout/entitlement. Replay rights use server-checked unlock/expiry or explicit perpetual policy; 48h/7d/30d are examples, not defaults.

Creator tools may trim markers, create vertical clips, captions, aggregate analytics and split settlements. Clip publication needs rights/QC/provenance. Revenue splits (the illustrative 60/25/15 is not a default) are versioned agreements with fee/tax/refund/chargeback/reserve handling, snapshot at order time and settle through the existing immutable ledger.

## 10. Conceptual schema proposal — explicitly NOT adopted DDL

Founder supplied example entities: events, ticket_tiers, ticket_passes, playback_sessions, simulcast_targets and vod_entitlements, plus sample status enums, UUIDv7, Redis session leases and heartbeat values. These are conceptual candidates only; they do not describe current production schema and must not be copied into migrations.

Before schema changes: map every concept to existing canonical tables/views/RPCs/functions and consumers; inspect current schema/RLS/grants/constraints/triggers read-only; reconcile seller identity, seat/inventory, guest checkout, payment and ticket ownership; prefer extending canonical entities; obtain reviewed ADR and additive forward-only migration; replay in disposable local DB. No historical migration edits, production DDL, reset, repair or `db push` authorized.

Verify UUIDv7 support against actual Postgres version/extensions before considering it. Do not store raw ingest keys, magic tokens or DRM secrets; minimize IP/device/contact metadata and retention. Use UTC `timestamptz` instants and configured event timezone for display. JSONB is not a substitute for validated typed policy contracts. Provider names, vendor wire formats, SDK labels, URLs and credentials must not become core domain enums/SQL concepts.

## 11. Screen contracts

- **Event microsite:** hero trailer, live/countdown state, CTA, synopsis, lineup, schedule/timezone, supported-device/accessibility and geo/rights notice, ticket tier comparison. CTA is server-derived: Notify Me, Get Ticket, Enter, Watch Replay or unavailable/cancelled.
- **Watch room:** player, supported data-saver/audio/caption controls, entitlement gate, engagement rail and clear loading/buffering/reconnect/denied/expired/unavailable states.
- **Creator live deck:** live status, honest metrics, preview, ingest/destination health, moderated chat, pin/gate controls, event-end and VOD processing.
- **Viewer wallet/library:** canonical pass/QR reference, receipt, claim/recovery, active replay timer, history and refund status. Never embed sensitive data in QR.

## 12. Non-functional requirements

Separate media delivery from checkout/auth/control-plane traffic. Use idempotent reservations/webhooks/jobs, bounded queues/backpressure, tenant isolation, role-based Studio access, least-privilege operations, accessibility, privacy-minimized observability, backup/restore and incident procedures. No hardcoded vendor/domain/URL/credential/region/currency/policy. No fake production success.

## 13. E2E acceptance matrix

| Journey | Required positive and failure coverage |
|---|---|
| Event setup | draft/publish, rights/QC/role denial, invalid tier, duplicate publish, cancellation/postponement |
| Checkout | guest/signed-in, reservation race/expiry, pending/failure/timeout, duplicate callback, pass/receipt, claim, refund/chargeback |
| Playback | allowed/denied, expiry/revocation, territory/age/device, concurrency, token expiry, network/background/reconnect |
| Hybrid gate | same-player transition, duplicate switch, late joiner, relay failure isolation |
| Simulcast | OAuth scope, connect, bounded retry, quota/revocation, cutoff, independent destination failure |
| VOD | recording, packaging/QC failure, rights hold, replay grant, standalone purchase, expiry |
| Engagement/settlement | moderation, abuse limits, truthful metrics, gifts ledger, split snapshot, fees/taxes/refund/payout reconciliation |
| Native | physical iOS/Android purchase return, deep links, protected player, remote push, OTA compatibility/rollback, binary upgrade |

Every applicable slice requires ADR-017 T1–T5 + PG. A screen, mock stream, static QR, client-only gate, redirect or source presence cannot pass T4/T5.

## 14. Open decisions

Resolve only after source/schema audit: mapping to current screening/live schema; seat/seller contract; session eviction policy; Redis adoption; DRM scope/device support; ingest/transcode/CDN; social API eligibility/chat; payment rail availability; split/tax/legal terms; custom-domain provisioning; replay defaults; clip rights/QC; media retention. No implicit vendor or schema decisions.


---

# 15. Playback session leases, edge authorization and DRM contract
**Status:** Founder-proposed architecture, reconciled as a target contract. Not an implementation claim, adopted Redis dependency, CDN configuration or production security certification.

## 15.1 Separate the three control planes

1. **Durable entitlement/control plane (PostgreSQL + DeGame API):** canonical ticket/pass, payment/refund/dispute state, event rights, playback-session audit, device policy and revocation authority.
2. **Ephemeral concurrency plane (optional Redis lease adapter):** atomic admission/renewal/eviction for active sessions. Redis is a coordination cache, not the durable owner of a pass or entitlement.
3. **Media delivery plane (CDN + optional DRM license service):** stateless verification of short-lived, narrowly scoped delivery authorization at the edge; DRM license issuance separately validates the active session and device/platform capability.

The CDN must not call the application/database for every segment. A valid CDN token is not a ticket, and a DRM license is not a CDN URL. Neither may mint or extend a commercial entitlement.

## 15.2 Atomic lease algorithm — requirements and corrections

The founder's Lua/ZSET proposal is a candidate implementation. Required semantics:
- A lease is uniquely bound to pass, event, playback session and authenticated/claimed viewer context. Validate the canonical pass and its current entitlement before lease admission.
- Use Redis server time (TIME) inside the atomic script; never trust API-node clocks for lease ordering.
- Prune expired leases, then atomically renew an existing lease or admit a new one under the current server-authoritative cap and policy.
- Explicit policies: REJECT_NEW or EVICT_OLDEST; no silent policy default. Group/watch-party entitlements may have a larger cap only when the canonical tier grants it.
- Check revoked/evicted session state before renewal. A revoked session must never regain a lease merely by retrying heartbeat.
- Eviction must atomically remove the old lease and mark the old session revoked before admitting the new one. Return the evicted session ID for downstream notification and audit.
- Lease expiration, heartbeat interval, timeout, token TTL and revocation retention must be configured coherently. Proposed 15–30 second heartbeat, 45 second timeout and 2–3 minute token TTL are tuning examples, not constants.
- Redis Cluster deployments must use keys with a shared hash tag so every key touched by one Lua script is in the same slot (for example pass:{opaque-pass-id}:sessions and pass:{opaque-pass-id}:revoked). Validate key naming/escaping and never put raw bearer secrets in keys.
- Use SCRIPT LOAD/EVALSHA with a safe NOSCRIPT reload-and-retry path. Bound script execution, validate positive integer caps/timeouts, reject unknown modes and protect against malformed/oversized identifiers.
- Redis outage, failover, eviction or data loss must follow an explicit fail-closed policy for paid protected playback unless a separately approved durable fallback proves the cap. Do not silently bypass concurrency limits.
- A lease grant followed by a failed PostgreSQL session insert must be compensated (release lease) or reconciled by a durable outbox/recovery job. Define idempotency for handshake retries so one logical session cannot consume multiple slots.
- Close must authenticate/authorize the session owner, be idempotent, remove only that session's lease and persist/queue closure. Browser unload is best-effort; TTL pruning remains mandatory.
- Pub/Sub is best-effort and not durable. For eviction notices, persist a durable session event/outbox before/with the state transition, then publish as a low-latency hint. Client display is not the security control: the next heartbeat/token renewal and edge expiry must deny the evicted session.
- Do not use an expiring revoked-ID set as the only permanent revocation record. The durable playback-session status/revocation timestamp remains authoritative; Redis revocation TTL must exceed relevant token lifetime plus propagation/retry margin and be reconciled after failover.

**Important correctness note:** Lua atomicity eliminates the count-then-insert race only for operations using the same Redis primary/key slot and script. It does not make Redis, PostgreSQL and a CDN one distributed transaction. The design therefore requires idempotency, compensation, reconciliation and bounded token lifetimes.

## 15.3 Signed CDN authorization and cache safety

- Issue one short-lived prefix-scoped signed cookie/token per authorized playback session where the selected CDN supports it; do not sign every media segment individually.
- Scope claims to the exact event/asset namespace, allowed path prefix, session ID, key ID, issue/expiry times and any approved geo/device restrictions. Reject path traversal, alternate encodings, prefix-confusion and cross-event reuse.
- Token verification occurs at the edge **before** serving a cache hit. Strip only authentication parameters/cookies from the cache key after successful authorization; preserve all content/rendition/manifest/segment identity dimensions needed to avoid cache poisoning or cross-rendition leakage. Never disable authorization to improve cache hit ratio.
- Prefer asymmetric signing where edge verification topology benefits from public-key-only verifiers; HMAC is acceptable only where secret distribution and rotation are demonstrably safe. Algorithm, issuer, audience, key ID and accepted clock skew must be pinned by policy; reject none, algorithm confusion, unknown kid, wrong audience/issuer and expired/not-yet-valid tokens.
- Use kid and staged key rotation: distribute verifier material first, switch signers second, retain old verification keys for at least the maximum outstanding token TTL plus clock skew, propagation and retry margin, then retire with audit. Private signing keys remain in Vault/KMS, never in app bundles or CDN config exposed to clients.
- Refresh before expiry only after a successful lease/entitlement check. On revoke/refund/chargeback/expiry, stop issuing renewals; CDN access ends no later than the bounded token expiry, while heartbeat/edge denial shortens the practical window where supported.
- Avoid PII in claims. Watermark payloads should be opaque, non-identifying, short and resolvable only by authorized internal systems. IP/geo/device binding must account for carrier NAT, VPNs, mobile network changes and privacy obligations.
- CDN providers differ in signed-cookie, edge-worker, cache-key, token and purge semantics. Capability-test each adapter; no vendor-specific token shape or cache rule belongs in the core domain.

## 15.4 DRM and protected playback

- DRM is distinct from CDN authorization. A DRM license service validates the playback session, event/content rights, device robustness and current entitlement before issuing a short-lived license. It never returns raw content keys to the player.
- Widevine, FairPlay and PlayReady are capability targets only; actual browser, OS, native player, packaging, device robustness, output protection and licensing coverage must be verified. Do not promise DRM or 4K on unsupported paths.
- DRM license tokens carry kid, issuer/audience, session/content scope and short expiry; key rotation and revocation follow the same staged trust model. License issuance and renewal must re-check session validity, not merely accept an old CDN cookie.
- Screen capture cannot be universally prevented. Watermarking, DRM robustness and output restrictions are layered deterrents, not guarantees against all capture or redistribution.

## 15.5 Playback endpoint contract

| Endpoint | Contract |
|---|---|
| POST /playback/handshake | Authenticate or validate a scoped, one-time claim credential; check canonical entitlement, event lifecycle, geo/age/device rules and cap; atomically acquire lease; create/confirm durable session; return only scoped manifest authorization and supported DRM bootstrap. |
| POST /playback/heartbeat | Authenticate session; re-check revocation and policy; atomically renew lease; return refreshed CDN authorization only on success; enqueue durable last-seen/audit synchronization. |
| POST /playback/close | Authenticate session owner; idempotently close durable session and release lease; treat tab-close beacon as best effort. |

All routes need rate limits, abuse detection, request idempotency, structured denial codes and audit-safe logs. Never log magic tokens, signed URLs/cookies, DRM tokens, ingest secrets or raw device fingerprints. A successful handshake alone is not T4/T5 playback acceptance.

## 15.6 Required failure tests

Concurrent handshakes at cap boundary; duplicate handshake; heartbeat racing close; heartbeat racing eviction; two simultaneous eviction requests; stale lease pruning; Redis NOSCRIPT; Redis timeout/failover/data loss; PostgreSQL insert failure after lease grant; pub/sub loss; revoked session retry; refund/chargeback during active playback; token expiry during playback; key rotation with old tokens; wrong event/path/audience/issuer; cache-hit authorization; cache-key poisoning; DRM license denial/expiry/revocation; network handoff and device sleep. Prove no over-cap grant under concurrent load and no unauthorized cache hit. Record latency and memory/load tests at forecast peak concurrency.

---

# 16. Monetization, multi-party splits and multi-currency settlement
**Status:** Founder-proposed commercial model; percentages, prices, rails and reserve windows below are examples only. No fee schedule, payout promise, stablecoin support or legal/compliance approval is created by this document.

## 16.1 Revenue streams and commercial policy

Target revenue classes:
- Ticketed PPV / virtual premieres.
- Paid VOD replay.
- Live tips, super chats and gifts.
- Channel subscriptions / fan clubs.
- Pinned merchandise and commerce.
- Enterprise / white-label SaaS or usage pricing.

The founder's indicative ranges (PPV 85–90% creator share, VOD 85%, tips/gifts 90–95%, subscriptions 90%, merch 92%, enterprise pass-through/flat SaaS) are planning hypotheses, not defaults or promises. Final fee policy must specify gross/net basis, payment processing fees, tax/VAT/withholding, refunds, chargebacks, FX, reserve, payout fees, rounding, minimum payout and effective date. Fee changes are versioned and disclosed before purchase; no retroactive modification of accepted orders.

## 16.2 Collaboration split agreements

- Organizer may configure creator, artist, promoter, venue/production and other collaborator shares only where each recipient has verified legal/payee identity, accepted agreement, eligible payout destination and required tax/compliance status.
- Split rules must be versioned, immutable once referenced by an order, and sum exactly to 10,000 basis points for the applicable distributable base. Define treatment of platform fee, gateway fee, tax, refunds, reserve and rounding before accepting the first sale.
- Snapshot the accepted split-rule version and calculated minor-unit allocations on each transaction. Never recompute historical sales using a later split table.
- Remainder units from basis-point rounding must be assigned deterministically by a documented largest-remainder or named-recipient policy so no minor unit is lost or created.
- A split is an accounting allocation, not proof of immediate cash payout. Funds may remain pending, reserved, frozen or unavailable until settlement, event completion, dispute windows and compliance checks pass.

## 16.3 Tier and regional price books

Founder examples include Free/Teaser, Data-Saver Audio/Mobile, Standard, VIP/Backstage/4K, Group/Watch-Party and late VOD replay tiers. Example NGN and diaspora prices, 2.5–4x VIP multipliers, four-device group pass and 24h/72h/7d/30d replay windows are not approved defaults. Each tier is a versioned entitlement policy with supported rendition/device cap, concurrency, replay rights, territory, sale window, inventory, backstage and group access explicitly represented and server-enforced.

Regional price books may support NGN/GHS/KES and USD/GBP/EUR where merchant, rail, tax and settlement eligibility is verified. Price selection must be transparent and robust against simple IP spoofing or payment-instrument mismatch; do not silently infer a buyer's ability to pay or discriminate. Define currency lock at checkout and display final charge currency, FX/fees and refund currency before confirmation. IP is a risk/context signal, not sole proof of residence or payment eligibility.

## 16.4 Local and international collection

Candidate methods include local bank transfer/virtual accounts, USSD, mobile money, local cards, international cards, Apple/Google Pay and stablecoins. Every method is capability-gated by market, merchant, buyer, event, provider, currency and legal eligibility. No rail is considered available until end-to-end authorization, webhook signature, settlement, refund, dispute and reconciliation tests pass.

Stablecoin transactions are not automatically risk-free or zero-chargeback: they introduce irreversible-transfer, fraud, wallet ownership, sanctions, AML/KYC, custody, chain/network, volatility, refund and jurisdictional risks. Treat them as a separately reviewed regulated capability; do not promise USDC/USDT checkout or payout by design document alone.

Fee transparency policy must say whether fees are absorbed or passed through, display them before confirmation and comply with local rules. Provider adapters isolate rail-specific behavior; domain logic uses normalized payment/settlement contracts.

## 16.5 Reserves and payouts

- Reserve percentages and periods (for example 10–15% for seven days) are illustrative risk parameters only. They require risk/legal/finance approval, transparent creator terms, per-rail evidence and configurable versioned policy.
- Event status VOD_READY alone is not sufficient to release funds. Payout eligibility must account for verified settlement, event delivery/recording, cancellation/refund exposure, disputes/chargebacks, reserve policy, recipient verification, sanctions/AML and available cleared funds.
- T+0/instant payout is not guaranteed by stablecoin or tip category. Payout timing is a capability of the selected rail and risk policy and must be communicated accurately.
- Payout attempts use idempotency, signed provider callbacks, status reconciliation, retry/backoff and explicit failed/reversed states. Never mark a payout settled from a client redirect or dispatch response.
- Local and global payout methods, destination verification, currency conversion and treasury operations remain adapter- and jurisdiction-dependent.

---

# 17. Canonical double-entry, multi-currency ledger and payment event contract
**Status:** Founder-proposed schema is design input only. It is NOT approved DDL and must not be applied to the connected production database.

## 17.1 Non-negotiable accounting invariants

1. Reuse and extend DeGame's existing canonical wallet, ledger, payment, ticket, entitlement and payout structures after source/schema/RPC/consumer mapping. Do not create a parallel ledger because a sample schema is supplied.
2. Posted journal entries and postings are immutable. Correct with explicit linked reversal/adjustment entries; never update/delete posted amounts.
3. Store monetary quantities as integer minor units (BIGINT or a proven wider exact type) with currency metadata and explicit currency exponent/minor-unit rules. Do not assume every currency/token has two decimal places. No floating point.
4. Each journal entry balances independently per currency. A cross-currency conversion requires explicit paired currency legs and an FX clearing/conversion record with rate, source, timestamp, fees and rounding policy; never net NGN against USD/USDC.
5. Enforce that every posting's account currency matches its journal currency. Account ownership, role, tenant, status and permitted debit/credit direction must be validated server-side.
6. Enforce at least two postings and zero signed sum per journal entry at transaction commit. A deferred row trigger alone is insufficient unless it also handles header-only entries, posting moves between entry IDs, concurrent inserts, deletion attempts and final transaction visibility. Prefer a controlled posting function/transaction boundary plus deferred constraint validation and adversarial concurrency tests.
7. Do not expose a mutable balance as the source of truth. Any balance projection/cache must be transactionally maintained, rebuildable from immutable postings and reconciled.
8. Idempotency keys must be deterministic and unique per business action/scope. Journal uniqueness, payment-intent locks and webhook inbox dedupe are all required; none replaces the others.
9. Reversal entries must reference the original entry and reason; refund/chargeback cannot erase the original sale. Preserve complete audit provenance and actor/source.
10. Restrict direct table writes. Only trusted transaction functions/services may post journals; apply RLS/grants and audit access so application clients cannot forge ledger legs.

## 17.2 Currency and precision

The sample CHAR(4) currency field and list of ISO currencies/tokens are not canonical choices. Use a validated currency/asset registry that records code, asset/network where relevant, minor-unit exponent, settlement eligibility and effective dates. USDC/USDT on different chains are not interchangeable currencies without explicit asset/network accounting. Avoid silently converting at order time or payout time.

## 17.3 Split accounting and rounding

The sample ₦10,000 example is arithmetically balanced at 1,000,000 kobo: gateway fee 15,000; platform fee 100,000; creator available/reserve 637,200/70,800; collaborator available/reserve 159,300/17,700; total credits equal the 1,000,000 debit. It is illustrative only, not a DeGame fee/reserve rule.

Before posting, define whether the platform fee is calculated on gross or after gateway fees, whether tax is included, and whether collaborator percentages apply to gross, net-of-gateway, or net-of-platform distributable proceeds. Validate all recipient shares and reserves sum exactly to the distributable amount. Use deterministic minor-unit allocation and record the calculation inputs/snapshot.

## 17.4 Payment intent and webhook processing

- Payment intent is a stateful business object; webhook inbox is an append-only delivery record. Verify provider signatures over the exact raw request bytes before trusting or normalizing the payload. Store only necessary, access-controlled, retention-bounded evidence; raw JSONB alone may not preserve signature-verification bytes or privacy boundaries.
- Deduplicate by provider adapter identity + provider event ID, and also enforce deterministic business-action journal keys. Lock the canonical payment intent/aggregate while applying a transition. Do not assume webhook delivery order.
- Use an explicit transition matrix and provider-specific sequence/version/occurred-at evidence where available. A late charge.success after a refund/dispute must not overwrite terminal state, but must trigger reconciliation/exception handling; never simply discard a potentially material financial event.
- In one database transaction, apply allowed payment transition, canonical ticket/entitlement changes, balanced journal postings and webhook processed status, using an outbox for asynchronous email, notifications, payout dispatch and session revocation. External network calls do not occur while holding database locks.
- Invalid signatures must not produce ledger/ticket writes. Duplicate deliveries return the contractually appropriate acknowledgement only after checking durable processing state. Retryable failures use bounded retries/dead-letter and operator reconciliation; do not mark processed before the financial transaction commits.
- Refunds, partial refunds, disputes, chargebacks, payout failures and reversals each need explicit states and compensating journal entries. Freeze only the appropriate available/pending balances and never debit below policy without a documented receivable/negative-balance model.

## 17.5 Payout lifecycle

A payout request, batch, provider dispatch, settlement confirmation and ledger movement are separate facts. Post the appropriate clearing/reservation entries when initiating; finalize only on verified settlement; reverse/reclassify on verified failure. Destination references must be tokenized/masked, not raw bank details or wallet secrets. Reconcile provider statements to DeGame journals and bank/chain settlement evidence.

## 17.6 Schema review blockers before any migration

Map the proposed ledger_accounts, ledger_entries, ledger_postings, event_split_rules, payment_intents, payment_webhook_events and payout_batches to current DeGame canonical objects, including existing wallet/ledger, payment_intents if present, webhook inbox/outbox, ticket fulfillment, refund/dispute and payout contracts. Resolve names/ownership/uniqueness, RLS/grants, indexes, locking order, deferred balance enforcement, partitioning/retention, reconciliation and read models. Inspect production schema read-only and replay additive candidates in a disposable DB. No production DDL, reset, migration-history repair, db push or migration-file edits are authorized by this founder input.

---

# 18. Reconciliation status and acceptance gates for this addendum

- This addendum extends the unified live-entertainment target; it does not certify Redis, CDN, DRM, payment rails, stablecoins, pricing, fee schedules, reserves, ledger schema or payout operations as implemented.
- Existing queue domains remain the execution owners: DEG-PLAYBACK-001 (leases/CDN/DRM), DEG-COMMERCE-001 and DEG-MONETIZE-001 (pricing, payment, split ledger, reserves and payout), DEG-LIVE-001 (live pipeline), DEG-OPS-001 (provider adapters, Vault, Redis/CDN/DRM capability and operations), DEG-RELEASE-001 (load/security/release certification). Do not create duplicate queue items or bypass DEG-BASE-001 dependencies.
- Before implementation, audit current source, schema, RLS/grants, RPCs, triggers, payment/webhook/outbox functions, provider adapters, media pipeline and tests. Record exact current main SHA; the last audited application-source snapshot is not necessarily current HEAD.
- Every implementation slice requires ADR-017 T1–T5 + PG evidence as applicable, including concurrent-load and failure-injection proof. Production changes remain separately approval-gated.
- No provider, CDN, DRM, Redis engine, payment rail, currency, fee percentage, reserve percentage, region, endpoint URL, key name or commercial default may be hardcoded into domain logic.


---

# 16. Financial settlement, reserve, payout, liquidity and adapter architecture

**Status:** Founder-proposed requirements reconciled as target architecture only. No SQL function, payout worker, reserve policy, provider, commercial rate, custody model, float strategy, or financial product is approved or implemented by this document.

## 16.1 Deterministic split settlement — exact minor-unit invariant

For each verified captured/cleared payment:
- `distributable_minor = gross_minor - gateway_fee_minor - platform_fee_minor - other explicitly agreed deductions`.
- All amounts are non-negative, currency-consistent integer minor units. No floating-point money.
- Sum of every recipient's AVAILABLE + RESERVE_BUFFER credits must equal `distributable_minor` exactly; every journal entry balances per currency.
- Snapshot the effective, versioned split agreement/rules at the order/payment acceptance point, including recipients, owner identities, split basis points, reserve policy, currency and agreement version. Never calculate historical settlements from mutable live rules.
- Validate non-empty eligible rules, integer basis points, each range, total exactly 10,000 bps, active verified recipients, no ambiguous duplicates and currency compatibility.
- Use largest remainder: calculate each exact numerator `distributable_minor * split_bps` with overflow-safe exact arithmetic; assign floor(numerator / 10000); rank fractional remainders descending; distribute the remaining minor units to the highest remainders, with a stable documented rule/recipient key as tie-break. Assert the final sum exactly equals distributable. Do not depend on mutable row order.
- Split each recipient amount into reserve and available under a separately versioned policy; validate reserve bps in [0,10000] and assert reserve + available equals that recipient amount exactly.
- BIGINT × BIGINT intermediates can overflow. Use checked arithmetic or PostgreSQL NUMERIC with explicit bounds, then validate storage range.
- Record calculation inputs, snapshot version, algorithm version, exact outputs and journal entry linkage for audit/replay.

**Correction to submitted SQL:** assigning the whole remainder to the last rule ordered by ID is deterministic but biased; it is not the largest-remainder algorithm. The sample `fn_settle_payment_intent_split` is illustrative and not deployable. It also requires correction/review for:
- settlement must require canonical server-verified capture/cleared funds, not CREATED/PENDING_PAYMENT/PROCESSING_WEBHOOK alone;
- idempotency must be scoped to intent + business operation + payload and validate that an existing entry belongs to the same intent; a global key lookup alone is unsafe;
- freeze split rules at order time; live rule reads can change historical economics;
- replace hardcoded sentinel platform/gateway UUIDs with the existing governed account registry;
- validate non-null event/payment linkage, fee signs, reserve bounds, currency/account compatibility, recipient status and canonical ledger entry/account-role vocabulary;
- prove entry header, postings, intent state transition and outbox/audit records commit atomically;
- inspect actual trigger/constraint names and deferrability, RLS, grants, function owner, SECURITY INVOKER/DEFINER choice and fixed safe search_path; never expose privileged settlement to client/anonymous roles;
- cover refunds, partial refunds, disputes, chargebacks, cancellation, failed capture, duplicate/out-of-order webhook, zero-value, zero-split and overflow cases;
- use the existing canonical ledger and payment vocabulary, not a duplicate VOD/TICKET financial model.

If the gateway remits net rather than gross, define the actual receivable/clearing model. Do not force gross accounting onto a net-settlement rail.

## 16.2 Reserve policy and release schedule

Founder examples (stablecoins/tips 0 bps T+0; local transfers/mobile money 500 bps and 24h after VOD_READY; cards/digital wallets 1,500 bps and 7 days after VOD_READY; cancellation refunds) are proposals, not defaults. Rail labels do not prove finality: stablecoins can be misdirected/frozen/reorganized, transfers can be recalled, and tips are not automatically exempt from fraud/refund obligations.

- Reserve policy is versioned and based on actual provider/rail contract, settlement finality, jurisdiction, organizer risk, event status, dispute/refund history and contractual terms.
- A reserve is a held liability, not platform revenue.
- Event VOD_READY is not by itself enough to release: rights/QC, cancellation, refund, dispute, chargeback, sanctions/compliance and cleared-funds checks must pass.
- Standalone VOD needs its own defined dispute/refund release condition.
- Release is idempotent and posts balanced same-currency entries: debit the recipient's RESERVE_BUFFER liability and credit that recipient's AVAILABLE liability.
- Worker uses durable job/outbox state, unique operation keys, bounded retries, dead-letter visibility and reconciliation. Re-running a tick must not double-release.
- Cancellation/refund uses the canonical refund/reversal workflow and actual available funds. Partial refunds, prior payout/advance, card dispute and force majeure need explicit allocation and escalation rules.
- No reserve percentage/window or named payment rail is hardcoded into domain logic.

## 16.3 Payout dispatch and multi-currency reconciliation

Required sequence:
1. Validate seller/payee identity, destination, currency, available funds, risk/compliance, fees and minimum policy.
2. In one database transaction, reserve funds with a balanced `PAYOUT_INITIATED` entry (AVAILABLE debit → same-currency PAYOUT_CLEARING credit), update payout state and write durable outbox dispatch command.
3. Commit, then call the selected payout adapter. Never call an external rail while holding a database transaction open.
4. Adapter acceptance is DISPATCHED/PENDING_EXTERNAL, not SETTLED.
5. Verified success posts the clearing-to-settled entry and marks SETTLED atomically.
6. Verified failure posts one idempotent clearing-to-available reversal and marks FAILED.
7. Timeout/unknown response becomes UNKNOWN / RECONCILIATION_REQUIRED. Query provider status/statement before retry; never create a second transfer while first outcome is unknown.
8. Verify webhook signature over raw bytes, deduplicate provider event IDs, correlate provider reference + amount + currency + beneficiary, handle out-of-order events and reconcile against statements.

NGN, USD, GBP, EUR, GHS, KES, USDC and USDT are separate currency/asset ledgers. Never net currencies or treat tokens on different chains as interchangeable. FX is a separately consented, priced, auditable transaction with source/target amounts, quote, spread, timestamp, fees and balanced currency legs. Minimum payout thresholds and rail/gas fees are versioned configuration, not hardcoded examples (including ₦5,000 / $25). Display fees before confirmation and journal actual fees.

Stablecoin payouts require network/asset/address validation, chain selection, confirmation depth, reorg/failure handling, sanctions/AML/legal review and secure key custody. A transaction hash alone is not finality. Payout workers require bounded backoff, durable outbox, lease/claim expiry, dead-letter and operator replay with reason. Periodic three-way reconciliation is mandatory: DeGame payout batch ↔ immutable ledger ↔ provider/bank/chain evidence. Correct errors with compensating entries; never edit/delete postings.

## 16.4 Float, escrow and creator advance — legal/safeguarding boundary

The bootstrap model (advance ticket float, organizer setup/bandwidth bundles, commission, VOD, FX, optional payout acceleration and reserves) is a commercial hypothesis, not permission to use customer/creator money as working capital.

- Customer/creator liabilities must be safeguarded, segregated/ring-fenced as required, and fully matched by liquid assets.
- Never invest, lend, pledge, sweep, rehypothecate, commingle or spend escrow/reserve funds for operations without explicit legal authority, required consent and approved treasury governance.
- No float yield/interest, breakage, wallet-credit monetization or treasury sweep is assumed until local legal/regulatory, custody, account, tax and disclosure review is approved. Never promise 10% APY or other yield.
- Any permitted treasury activity requires capital preservation, maturity matching to event/refund/payout obligations, liquidity and counterparty limits, independent reconciliation and stress tests. Volatile/illiquid assets are prohibited for matched liabilities.
- FX spread (proposed 1–2%) is a separate disclosed commercial fee subject to licensing, rate disclosure and consent.
- Creator advances (proposed 25/50/70% draws and 2–4% fees) may constitute lending, factoring, credit or regulated payment activity. No build/offer until jurisdiction-specific legal analysis, licenses/regulated partner, underwriting policy, verified organizer/event, written terms, transparent fees, loss reserves, cancellation/force-majeure/shortfall treatment and liquidity stress controls are approved.
- Advance eligibility must be based on actual cleared funds, net of fees/taxes/refund/dispute/cancellation buffers; never uncleared/high-chargeback proceeds.
- Direct-to-verified-vendor draw and broadcast-readiness gates may reduce misuse but do not eliminate credit risk.
- Recoupment is only through canonical ledger under enforceable signed agreements. No unilateral cross-event lien, collateral seizure, personal guarantee or account freeze without legal basis and due process.
- No advance/yield/FX/breakage assumption is included in launch revenue until approved.

## 16.5 Unit economics and self-funding model

The 10-event cohort (2,500 live buyers + 600 replay buyers/event, ₦5,000/$15 live average, ₦3,500/$12 replay, tips, 1.8 Mbps, $0.025/GB, ₦1,550/USD, 12% take, FX/advance/yield) is a scenario, not a validated forecast. The claimed 90%+ contribution margin is not accepted.

Arithmetic review:
- At 2.0 GB/viewer × $0.025/GB, 3,100 live + replay viewers imply about $155/event direct egress/transcode before fixed ingest/relay, storage, packaging, DRM, support, payment, fraud, refunds, taxes or compliance. The supplied ~$240/event needs a reconciled cost basis.
- The stated GMV conversion is approximately $21,884/event at ₦1,550/USD, subject to transaction-level validation and no double counting.
- FX, advance and float revenue bases are underspecified and cannot be reproduced from the assumptions as written.
- 12% take-rate is not net revenue after payment gateway, taxes, creator splits, refunds, chargebacks and payout fees.
- Model fixed and variable ingest/transcode/CDN/storage/relay, messaging, DRM/license, gateway/payout, FX slippage, refunds/chargebacks, moderation/support, creator acquisition, production, tax, legal/compliance, insurance, fraud, observability, device QA and operator time.
- Social simulcast does not make delivery free: relay compute, egress, encoding, monitoring and API/eligibility costs remain; social viewers are not necessarily monetizable or measurable by DeGame.
- Run low/base/high sensitivities for concurrency, bitrate/duration, conversion, ticket mix, replay attach, refunds/disputes, FX, fees, provider outage and cash runway. Do not promise 90% margins, 10× audience, 80% travel savings or zero upfront spend without evidence.

Advance ticket proceeds remain customer/creator liabilities until contractual settlement conditions are met.

## 16.6 Port-and-adapter architecture

Accept the modular-monolith-first and strict Ports & Adapters direction as an architectural preference, subject to mapping the existing repository. Do not create a separate `live-venue-os` monorepo or duplicate DeGame apps/packages/services.

Internal capability ports should cover payment collection/webhook/refund/payout; media ingest/record/transcode/simulcast/VOD; object storage; CDN signing/edge authorization; DRM licensing; notifications; and optional concurrency lease store. Domain services depend only on normalized internal contracts. Adapters own vendor SDKs, wire formats, OAuth, credentials, URLs and provider-specific errors.

- Reuse the existing provider registry, Vault/secret facility, config and modular app layout. Runtime resolution must consider operation, account, region, currency, capability, health and policy.
- No silent provider failover for an in-flight payment/payout if it can duplicate a charge/transfer; reconcile the original attempt first.
- Provider names may be adapter metadata/admin config, never financial ownership or hardcoded core domain enums/SQL rules.
- No secret in source, client bundle, DB plaintext, logs or telemetry. Raw ingest/decrypted simulcast keys are accessed only by narrowly scoped workers through secret references.
- PostgreSQL remains durable source of truth. Redis is optional only after measured need and ADR; no new dependency implied.
- Keep edge signing separate from DRM license issuance where trust boundaries differ. An HMAC token is not a DRM license.
- Capability identifiers must not be closed hardcoded TypeScript unions that require core-domain edits for every new rail/provider. Validate identifiers against governed registry metadata.
- Named providers/platforms (Mux, Livepeer, Cloudflare Stream, MediaMTX, SRS, FFmpeg, R2, B2, MinIO, YouTube, TikTok, Instagram, Facebook, X, payment gateways, CDN and DRM vendors) are examples only. No vendor selected.

The proposed `IPaymentRailAdapter`, `IMediaIngestAndSimulcastAdapter`, `IEdgeSignerAndDRMAdapter` and folder layout are design inputs, not copy-ready contracts. Validate raw webhook bytes/signatures, normalized errors, idempotency, timeout/unknown outcomes, secret handling, URL/path validation and capability semantics before implementation. Do not pass decrypted stream keys through ordinary application objects or logs.

## 16.7 Playback lease, edge signer and route code review

The supplied Ed25519 signer, Redis Lua/ZSET and `/playback/handshake` / `heartbeat` samples are not approved to wire into routes. Additional gaps:
- Redis Cluster multi-key Lua requires keys sharing a hash slot; sample key names do not guarantee this.
- Expiring Redis revoked-set is not durable revocation; PostgreSQL session revocation remains authoritative.
- Lease granted before PostgreSQL session insert needs compensation/reconciliation if insert fails.
- Heartbeat must re-check event lifecycle, geo/age/rights, pass expiry/status, refund/dispute/revocation, device/session ownership and playback window.
- REPLAY_ONLY is valid only inside a replay/VOD entitlement window, not a universal live pass.
- Handshake needs request idempotency/session reuse to prevent retries consuming multiple slots.
- Paid playback must fail closed on lease authority outage unless an approved fallback preserves the cap.
- Pub/Sub is best-effort; persist durable eviction/outbox state and deny on next renewal/edge expiry.
- Authenticate heartbeat/close ownership, validate positive caps/timeouts and request schema, rate-limit, and never trust client country/fingerprint/device label as proof.
- Minimize and retention-limit IP/fingerprint/device data. Do not expose PII in watermark payloads.
- CDN must verify authorization before cache hit, enforce exact path boundaries and reject traversal/encoding confusion; cache keys retain asset/rendition identity.
- Ed25519 key rotation, cookie flags, issuer/audience/algorithm validation, TTL bounds, path prefix and CDN verification need adversarial tests. A `__Host-` cookie requires Secure, Path=/ and no Domain attribute; do not combine it with a parent-domain Domain setting.
- HMAC metadata token is not Widevine/FairPlay/PlayReady licensing. License issuance must independently check session, entitlement and device capability.
- Session/lease/credential creation needs compensation and durable reconciliation across partial failures.

## 16.8 Revenue streams, ticket tiers and commercial terms

Target revenue classes include ticketed PPV/virtual premieres, paid VOD replay, live tips/gifts, channel subscriptions/fan clubs, pinned merch/commerce and enterprise/white-label setup or usage pricing. Indicative creator shares (PPV 85–90%, VOD 85%, tips/gifts 90–95%, subscriptions 90%, merch 92%) are hypotheses only. Terms must define gross/net basis, processing fees, taxes/withholding, refunds, chargebacks, FX, reserves, payout fees, rounding, minimums and effective date. Changes are versioned and disclosed before purchase; never retroactively alter accepted orders.

Collaborator splits require verified legal/payee identity, accepted agreement, eligible destination and required tax/compliance status. A split allocation is not a promise of immediate payout; funds may remain pending/reserved/frozen until settlement and compliance checks pass.

Free/teaser, data-saver/audio, standard, VIP/backstage/4K, group/watch-party and late VOD tiers are candidate products. Sample NGN/diaspora prices, 2.5–4x VIP multipliers, four-device group pass and 24h/72h/7d/30d replay windows are not defaults. Each tier is a versioned server-enforced entitlement policy for supported renditions/devices, concurrency, replay, territory, sale window, inventory and backstage rights.

Local transfer/virtual account, USSD, mobile money, local/global cards, Apple/Google Pay and stablecoins are capability goals only. Availability depends on market, merchant, buyer, event, provider, currency and legal eligibility. Stablecoins are not automatically risk-free: wallet ownership, sanctions/AML, custody, chain/network, volatility, refund and jurisdiction risks require separate approval. Show fee/FX/charge currency and refund terms before confirmation.

## 16.9 Ledger and payment event invariants

- Reuse the canonical immutable ledger. Posted journal entries/postings are immutable; corrections use linked reversal/adjustment entries.
- Use integer minor units and governed currency/asset metadata; currency exponent varies and USDC/USDT on different networks are distinct assets. Never use floating point.
- Each entry balances independently per currency; every posting account currency matches entry currency. FX requires explicit paired currency legs, clearing, rate, timestamp and fees.
- Enforce at least two postings and zero signed sum at transaction commit. A deferred row trigger alone must be tested for header-only entries, moved postings, concurrent writes, deletion and final visibility; use controlled posting functions and restricted table grants.
- Mutable balances are projections only, rebuildable and reconcilable from immutable postings.
- Idempotency, unique journal action keys, payment-intent locking and webhook inbox dedupe are all required; none substitutes for the others.
- Refund/chargeback never erases original sale; post compensating entries with original-entry reference and reason.
- Verify webhook signature over raw bytes before normalization. Deduplicate provider + event ID, lock the canonical intent, enforce a transition matrix and handle out-of-order events. Do not mark inbox processed before financial transaction commits.
- Apply allowed payment transition, canonical ticket/entitlement change, balanced postings and webhook processed state atomically; use outbox for email, notification, payout and revocation. No external network call while DB locks are held.
- Restrict direct writes and privileged routines. Verify RLS/grants, function owner, safe search_path, trigger timing and account role semantics.
- Proposed table names (ledger_accounts, ledger_entries, ledger_postings, event_split_rules, payment_intents, webhook events, payout_batches), CHAR(4) currency, sample account roles and SQL function are not adopted schema. Map to existing objects read-only first; replay reviewed additive changes in disposable DB only. No production DDL, reset, migration-history edit or db push is authorized.

## 16.10 Dependency-gated delivery and acceptance

Suggested sequencing is a hypothesis, not a calendar promise:
1. Canonical commerce, ticket/pass, event microsite, verified payment/webhook and balanced split ledger.
2. Protected ingest/live playback, session policy, signed edge access and event gate.
3. Authorized simulcast, teaser cutoff, engagement and reminder outbox.
4. VOD/QC/replay, reserve release, payout reconciliation and creator finance.
5. Load/device breadth, supported DRM, multi-angle/casting/TV and self-hosted media where justified.

Required evidence: property-based largest-remainder tests (ties, amounts, recipient counts, overflow, reserve conservation); concurrent settlement and duplicate key/webhook tests; direct PostgreSQL function/trigger/RLS/grant read-back; reserve release boundaries and dispute holds; payout timeout-after-acceptance and exactly-once reversal; currency/FX and statement reconciliation; advance denial/cancellation/shortfall tests after legal approval; adapter contract/failover tests without duplicate charge/payout; playback key rotation/path/cache/cookie/Redis-cluster/lease compensation/revocation tests; and peak-load separation of checkout/API/webhooks/handshakes from CDN media.

All applicable slices require ADR-017 T1–T5 + PG. Green CI alone does not certify accounting correctness, payout completion, legal compliance or runtime/device acceptance.

## 16.11 Explicit non-approvals

This founder input does not authorize production SQL/DDL, migrations, function replacement, migration-history edits, reset or db push; a duplicate ledger/payment/payout/wallet/reserve system; hardcoded account IDs/providers/fees/reserve percentages; real payout dispatch, stablecoin custody or creator advances; use of customer/creator funds for operations or unapproved yield; or adoption of Redis, a new monorepo, named vendor or external social integration without source audit and ADR.


## 19. Obi case-study composition and explicit product boundaries

The [Obi End-to-End Creator Case Study](./OBI_END_TO_END_CREATOR_CASE_STUDY.md) composes this live-entertainment contract with DeGame's existing viewer identity, creator onboarding, catalogue, Studio, Page, community, monetisation, mobile and operations contracts. It adds no competing event, ticket, playback, wallet, ledger, provider or identity system.

Obi's scope includes live and scheduled shows, vertical/mobile/IRL broadcasts, multi-guest participation, artist performances and concerts, recurring faith/community programming, ticketed and hybrid events, protected playback, recording/replay, gifts, direct tips, live subscriptions, paid VOD and creator organisation workflows. Music publishing and live shopping/physical product sales are explicitly excluded. A creator music library is permitted only as a rights-managed capability: each track must be cleared for the exact territory, surface, term and use (live, recording, replay, VOD, clips or simulcast); no implied blanket rights.

Gifts, tips, subscriptions, ticket sales and paid VOD are distinct commercial products with separate entitlements, receipts, refund/dispute treatment and reporting, while reusing the canonical payment, wallet and immutable ledger contracts. Animation is not proof of payment; supporter status is not identity verification. The detailed progression, 22-step scenario, failure coverage and completion criteria are defined in the Obi case study. This section does not approve conceptual schema/DDL, financial policy examples, provider activation or production mutation.
