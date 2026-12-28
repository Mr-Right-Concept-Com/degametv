# ADR-026 — FIRST-PARTY MEDIA SOVEREIGNTY

- **Status:** Accepted — founder-approved architectural pivot, 2026-12-28.
- **Scope:** DeGame Live media plane, media provider fabric, Admin Vault/capability registry, and DeGame Ads product boundary.
- **Supersedes:** Any earlier proposal that selected LiveKit as DeGame's initial or default SFU implementation. LiveKit remains an optional secondary adapter only.

## Context

DeGame must own the streaming platform and its media execution path rather than depending on a managed third-party live platform. DeGame must support creator broadcasting from mobile, browser and professional encoders; interactive WebRTC sessions; large-scale HLS/LL-HLS distribution; recording, replay, moderation and monetisation. The platform also requires an independent advertising business and creator revenue attribution.

## Decision

**DeGame Native is the primary and default media engine.** First-party implementations are the default for:

1. DeGame Signaling — session negotiation, participant identity, scoped grants and revocation.
2. DeGame SFU — room lifecycle, publisher/subscriber routing, participant control and media health.
3. DeGame Ingest — native browser/mobile WebRTC and encoder ingest (RTMP/RTMPS and WHIP where supported).
4. DeGame TURN — first-party network traversal and short-lived relay credentials.
5. DeGame Transcoding — live rendition generation and media processing.
6. DeGame Recording — broadcast capture, durable recording jobs and replay finalization.
7. DeGame Playback — WebRTC/HLS/LL-HLS playback authorization and transport selection.
8. DeGame Delivery — first-party delivery orchestration, CDN signing and cache policy.
9. DeGame Media Control — lifecycle orchestration, moderation, emergency takedown, health, audit and recovery.

The `src/lib/live/ports.ts` contracts remain the capability boundary. Native implementations are the primary adapters. LiveKit, mediasoup-based systems, Cloudflare Stream, Mux, external TURN, storage and CDN services may be registered as **optional secondary adapters**. No product route, creator workflow, database invariant or media domain service may directly depend on a named vendor SDK, URL, payload, token format or database-specific provider branch.

Provider selection is resolved server-side through the capability registry and Admin Vault. Credentials are references to secrets, never embedded in source, client bundles, migrations or ordinary domain rows. Changing a provider or credential must not require an application rebuild. External providers are not required for DeGame Native to function.

### Session pinning and failover

- Every new session resolves one provider set and records an immutable provider/adapter revision and media-node assignment for that session.
- Health-based failover may select an eligible secondary adapter for **new sessions**.
- An active session is pinned to its current media provider set. Do not silently switch an active room to a different SFU/provider: room state, publisher grants, ICE/DTLS state and media continuity are not generally portable across unrelated SFUs.
- For an active-session fault, first attempt recovery within the same DeGame Native cluster/session identity and configured reconnect grace. If continuity cannot be restored, terminate/reconcile the old session truthfully, preserve its stream/ticket/creator identity, and require a new authorized session (or an explicitly designed migration protocol) on the selected secondary.
- Provider health, capability, region, codec/transport support, capacity, data residency and policy eligibility must be checked before selecting a secondary. Never fail over into a provider that cannot honor the session's access/monetisation constraints.

### Control-plane and data-plane separation

DeGame API remains the authenticated control plane: it verifies Supabase Auth identity, creator permissions, ticket/entitlement and admin authority; issues scoped media authorization; receives authenticated media events; and coordinates canonical session state. Media nodes do not receive a Supabase service-role key. Media services receive only narrowly scoped service-to-service credentials. Live Supabase project `dxijsbbdtwtbwdaajiyn` remains authoritative for identity, session metadata, tickets, entitlements, moderation and audit records.

## DeGame Ads product boundary

DeGame Ads is a first-party product with its own advertiser/campaign domain, inventory catalogue, provider-independent Ad Decision Engine, delivery/measurement pipeline, Advertiser Studio and Creator Monetisation attribution. It supports Live Ads, Video Ads, Feed Ads, Display Ads, Creator Sponsorships and Marketplace Ads. It does not require Google Ad Manager, Meta Ads, TikTok Ads or another external ad network to create, decide, deliver, measure or settle DeGame inventory. External ad networks may only be optional, explicitly configured integrations; they are not the source of truth for DeGame campaigns, inventory, delivery or creator earnings. Existing canonical payment, wallet, ledger and settlement capabilities are reused; DeGame Ads must not create a parallel payment ledger.

## Consequences

- LiveKit is not the initial SFU implementation and is not a required dependency.
- The initial native media implementation is an engineering programme, not a claim that production media nodes already exist.
- Adapter contract gaps (bulk revocation, token revocation, playback revocation, idempotency and session-wide job discovery) must be closed before production takedown/failover certification.
- One node can prove a vertical slice but is not an HA or mass-scale architecture. Multi-node, multi-region capacity, bandwidth, redundancy and operational response are release gates.
- No production DDL, media-node deployment, provider-binding mutation or public LIVE enablement is authorized by this ADR.

## Acceptance invariants

1. DeGame Native can run a complete supported live vertical slice without a third-party live platform.
2. Secondary providers are selected only through capability registry/Admin Vault and can be disabled without rebuilding the app.
3. Active sessions remain provider-pinned; failover never silently breaks session identity or entitlements.
4. Admin takedown is durable, idempotent, retryable and auditable.
5. No service-role secret is present on a media node or in a client.
6. DeGame Ads owns its campaign, inventory, decision, delivery, measurement and attribution records.
7. Paystack remains disabled and Public LIVE remains NO-GO until separate release gates pass.
