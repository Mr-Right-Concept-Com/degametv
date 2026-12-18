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
