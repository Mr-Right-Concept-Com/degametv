# DeGame Live — Stage 3A Architecture & Contract Reconciliation

- **Status:** Stage 3A documentation/reconciliation complete; implementation not started.
- **Baseline:** main at 15afe87241904e04fdac4bf4c11f59910e6e4785 before this documentation change.
- **Evidence:** Checked-in migration 20261222100000_degame_live_p2_sessions.sql, current src/lib/live/ports.ts, and read-only schema/enum/constraint/trigger/routine inspection of authoritative live Supabase project dxijsbbdtwtbwdaajiyn on 2026-12-28.
- **Safety:** No production DDL, data writes, provider binding changes, deployments or public LIVE changes were performed.

## 1. Canonical ownership model

live_broadcast_sessions is authoritative for a media room, its lifecycle, room ID, SFU readiness, operational health and media start/end timestamps. live_streams remains the compatibility/product record for discovery, screenings, event visibility, ticketing, pricing, monetisation, replay references and legacy client contracts. The relationship is live_broadcast_sessions.live_stream_id → live_streams.id (ON DELETE SET NULL); the session also references screenings.id and studio_accounts.id.

This is not permission to delete or rename either table. Preserve existing live_streams IDs because ticketing, screenings, event delivery, wallet and discovery workflows reference them. A session can be created before/without a linked legacy stream because live_stream_id is nullable. The FK is from session to stream; no reverse ownership is implied.

### Canonical state mapping

Canonical session states are the checked-in/live-DB constraint values:
DRAFT, SCHEDULED, TESTING, WAITING_FOR_SFU, LIVE_OPEN, LIVE_GATED, ENDING, PROCESSING_REPLAY, REPLAY_AVAILABLE, FAILED, CANCELLED.

The compatibility projection is intentionally lossy. live_streams.status is the four-value enum (scheduled, live, ended, cancelled); live_streams.lifecycle_status is the detailed legacy enum. The canonical session state must never be inferred from either legacy column.

| Canonical live_broadcast_sessions.lifecycle_state | live_streams.status projection | live_streams.lifecycle_status projection | Discovery/playback rule |
|---|---|---|---|
| DRAFT | scheduled | DRAFT | Hidden from public discovery. |
| SCHEDULED | scheduled | SCHEDULED | May appear as scheduled, subject to visibility. |
| TESTING | scheduled | ENCODER_CONNECTED only when publisher/ingest readiness is actually confirmed; otherwise WAITING_FOR_ENCODER | Hidden; test traffic is never public. |
| WAITING_FOR_SFU | scheduled | WAITING_FOR_ENCODER (legacy coarse projection; name is not canonical media semantics) | Hidden until readiness attestation and gate transition. |
| LIVE_OPEN | live | LIVE | Public only when event visibility and policy permit. |
| LIVE_GATED | live | LIVE | Requires ticket, invitation, membership or other session entitlement. The legacy enum cannot express the gate. |
| ENDING | live until end is committed, then ended | ENDING | Suppress from new active-live discovery; existing authorized viewers may receive terminal state. |
| PROCESSING_REPLAY | ended | PROCESSING_REPLAY | No active broadcast; replay is not available yet. |
| REPLAY_AVAILABLE | ended | REPLAY_AVAILABLE | Replay visibility and entitlement rules apply. |
| FAILED | ended | PROVISIONING_FAILED for pre-live/session provisioning failure; REPLAY_FAILED when replay processing failed | No active broadcast; retain failure stage in operational evidence. |
| CANCELLED | cancelled | CANCELLED | Hidden/cancelled; preserve commercial/refund rules. |

Legacy broadcast_lifecycle_status also contains ARCHIVED and PUBLISHED_VOD; these describe historical/VOD publication and have no live-session lifecycle equivalent. Preserve them on the compatibility/media asset side rather than inventing session states. ENCODER_DISCONNECTED is a legacy transient; project it to canonical WAITING_FOR_SFU during the reconnect window, not to a new canonical state. The four stream_status values are exactly scheduled, live, ended, cancelled. The broadcast_lifecycle_status labels observed in live DB are exactly ARCHIVED, CANCELLED, DRAFT, ENCODER_CONNECTED, ENCODER_DISCONNECTED, ENDING, LIVE, PROCESSING_REPLAY, PROVISIONING_FAILED, PUBLISHED_VOD, REPLAY_AVAILABLE, REPLAY_FAILED, SCHEDULED, WAITING_FOR_ENCODER.

LIVE_OPEN and LIVE_GATED both project to legacy LIVE; the access distinction belongs to canonical session mode, authorization and entitlement checks. Never infer public access from live_streams.status='live' alone.

## 2. Column reconciliation

### Duplicated identity/product metadata

| Field | Current location(s) | Canonical owner / rule |
|---|---|---|
| Stream identity | live_streams.id; live_broadcast_sessions.id; session live_stream_id FK | Stream ID remains the stable discovery/ticketing identity; session ID is the individual media-room lifecycle identity. Never interchange them. |
| Creator | live_streams.creator_id, live_broadcast_sessions.creator_id | Session creator is authoritative for the room owner; legacy stream creator is a compatibility projection and must agree. |
| Title/description | Both tables | Session title/description are authoritative for the active room; update the linked stream projection in the same application workflow. Preserve independent commercial/listing fields on the stream. |
| Screening link | Both tables have screening_id | Preserve and reconcile to the same screening when a session is linked; ticket/screening relations remain on the legacy stream/screening domain. |
| Lifecycle | live_streams.status, live_streams.lifecycle_status, live_broadcast_sessions.lifecycle_state | Session state is canonical; the two stream columns are derived compatibility projections only. |
| Start time | live_streams.actual_start, live_streams.actual_started_at, live_broadcast_sessions.started_at | Session started_at is canonical; project to both legacy aliases. Do not use encoder_connected_at as actual broadcast start. |
| End time | live_streams.actual_end, live_streams.actual_ended_at, live_broadcast_sessions.ended_at | Session ended_at is canonical; project to both legacy aliases. |
| Encoder/reconnect telemetry | live_streams.encoder_connected_at, reconnect_grace_expires_at; session sfu_ready_at, gate_switched_at, health_snapshot | Keep distinct semantics. SFU readiness is not the same as encoder-connected time; map legacy reconnect data only through an explicit adapter. |

### Session-only operational fields

live_broadcast_sessions.room_id, sfu_node_id, sfu_ready_at, gate_switched_at, health_snapshot, session_mode, lifecycle_state, started_at, ended_at, created_by and studio_account_id are operational session fields. room_id is unique. Session mode is constrained to PRIVATE_TEST, FREE_LIVE, TICKETED_PPV, HYBRID_GATED.

### Stream/product-only fields

Keep discovery and commercial fields on live_streams: tenant_id, event_visibility, invite_only, is_ticketed, ticket_price, currency, monetization, early-bird pricing/capacity/windows, presale and sales windows, settlement settings, scheduled start/end, chat setting, banner/thumbnail, viewer/peak counters, screening association and historical replay references. These are not duplicated into the media-room state machine unless a specific product contract requires a read-only projection.

stream_key, rtmp_url, playback_url and provider_stream_id are legacy integration fields. New media credentials must be short-lived, scoped grants; never persist plaintext ingest secrets or reusable publisher credentials in these columns. provider_stream_id is opaque adapter metadata, not a canonical DeGame session ID. Playback URLs must be short-lived/signed and must not become authorization truth. recording_url and vod_replay_asset_url are output references, not proof that a recording/replay is ready.

## 3. Database constraints, triggers and RPC ownership

Read-only live DB inspection found:

- live_broadcast_sessions.live_stream_id FK to live_streams.id; screening_id FK to screenings.id; studio_account_id FK to studio_accounts.id.
- live_streams.screening_id FK to screenings.id; live_streams.tenant_id FK to tenants.id.
- live_broadcast_sessions has BEFORE INSERT and BEFORE UPDATE live_broadcast_session_transition_guard triggers invoking guard_live_broadcast_session_transition(); retain this state guard.
- live_streams has update_live_streams_updated_at; no session-to-stream projection trigger was found in the inspected trigger inventory. Do not assume automatic synchronization exists.
- Session lifecycle is a text CHECK constraint with the 11 canonical values above; session_mode is a text CHECK constraint. The legacy stream status fields are Postgres enums with the labels listed above.

| RPC / routine | Contract ownership after reconciliation |
|---|---|
| live_create_broadcast_session | Creates canonical session; links the existing stream/screening where applicable. Must not create a second stream identity. |
| live_transition_broadcast_session | Sole canonical session lifecycle transition entry point, subject to the DB transition guard and SFU readiness rules. |
| live_get_broadcast_session | Canonical session read for authenticated orchestration. |
| live_attest_sfu_ready | Service-role/media-control attestation for the selected room/node; keep nonce/replay protection. Native SFU attestation replaces vendor-specific assumptions. |
| live_authorize_signaling | Session/role/entitlement authorization; provider token creation remains behind SignalingTokenPort. |
| live_record_broadcast_health | Canonical operational health snapshot. |
| apply_stream_provider_event | Secondary-adapter webhook normalization only; idempotently reconcile external events into DeGame domain state. It must not become a second lifecycle authority or vendor-specific state machine. |
| get_my_live_stream_lifecycle | Legacy read contract returning lifecycle/reconnect/start/end projections; should derive from canonical session where a session exists. |
| claim_free_live_ticket, complete_live_payment_order, confirm_event_delivery, purchase_personal_wallet_live_ticket | Commercial/ticket/screening workflows. Preserve their live_streams/screening identity and existing payment/entitlement invariants; they do not own SFU room state. |

The read-only routine inventory also found live_audit_signaling_token and live_operator; these are supporting authorization/audit helpers, not alternate lifecycle writers. Before any later code/DDL work, inspect their complete definitions and callers. No production DDL or routine changes were made in Stage 3A.

### Complete compatibility-dependent routine inventory

The authoritative live database also returned the following public routines whose definitions reference live_streams or live_broadcast_sessions. They are included here so later changes preserve their contracts and stable stream/screening identifiers:

- **Canonical media lifecycle:** live_create_broadcast_session, live_transition_broadcast_session, live_get_broadcast_session, live_attest_sfu_ready, live_authorize_signaling, live_record_broadcast_health, live_audit_signaling_token, live_operator.
- **Legacy lifecycle projection:** get_my_live_stream_lifecycle.
- **Ticket, replay and playback authorization:** authorize_screening_ticket_playback, claim_free_live_ticket, claim_free_replay_ticket, complete_live_payment_order (two overloads), confirm_event_delivery, purchase_personal_wallet_live_ticket.
- **Contributions, gifts and financial/read models:** complete_event_contribution, get_event_contribution_feed, get_event_contribution_leaderboard, get_event_contribution_totals, get_my_event_contributions, get_my_support_transactions, get_my_wallet_activity, spend_personal_wallet_for_contribution.
- **Event ownership helper:** can_manage_event.
- **Provider webhook normalization:** apply_stream_provider_event.

The media lifecycle group owns room state. The legacy lifecycle reader must become a projection from the canonical session when a linked session exists. Ticket/replay/playback authorization and commerce routines must continue to use the stable stream/screening IDs and enforce the existing ticket/entitlement rules; they must not write SFU room state. Contribution and financial read models must preserve their event/stream joins and attribution; they are not lifecycle writers. The provider webhook routine is an optional-secondary adapter boundary only.

The same inspection found trigger functions in the broader dependency surface, including guard_live_broadcast_session_transition, update_live_streams_updated_at, enqueue_creator_contribution_notification, guard_event_settlement_hold and stamp_financial_currency_snapshot. Preserve their domain invariants and inspect their full definitions before any future migration. The session transition guard remains mandatory; no trigger or routine was changed in Stage 3A.

## 4. Native media adapter boundary — current port contracts

The following is the adapter ownership map for the current contracts in src/lib/live/ports.ts. Stage 3A does not change those TypeScript interfaces or implement adapters.

| Existing port | Current contract shape | DeGame Native primary | Optional secondary adapters |
|---|---|---|---|
| SfuControlPort | createRoom, closeRoom(reason), getRoomHealth | DeGame SFU room controller and cluster scheduler | LiveKit adapter, mediasoup adapter |
| MediaIngestPort | createPublisher, participant-scoped revokePublisher | DeGame Ingest gateway for WebRTC/WHIP/RTMP(S) | Provider-specific ingest gateways |
| SignalingTokenPort | issue(subjectId, role, roomId, sessionId, ttlSeconds) | DeGame Signaling signer and token authority | Adapter-specific token issuer, hidden behind DeGame grant contract |
| TranscoderPort | start(sessionId, source='sfu', profiles), stop(jobId) | DeGame Transcoding workers | Mux/Cloudflare Stream or other transcoding adapters |
| RecorderPort | start(sessionId, source='sfu', objectPrefix), stop(recordingId) | DeGame Recording workers | Optional external recording adapter |
| SimulcastRelayPort | start(sessionId, destinationId, mode), stop(relayId) | DeGame Relay service | Optional external relay adapters |
| CdnSignerPort | signPlayback(sessionId, objectPrefix, viewerId, expiresAt, allowedPaths) | DeGame Delivery signer/policy engine | Cloudflare or other CDN signer adapter |
| DrmLicensePort | issueLicense(sessionId, viewerId, assetId, entitlementId) | DeGame DRM/license policy service | Optional DRM license service adapter |
| PlaybackPort | resolve(sessionId, viewerId, preferredTransport, dataSaver, audioOnly) | DeGame Playback resolver (WebRTC/HLS/LL-HLS) | Optional provider playback resolver |
| RelayCredentialPort | issueCredentials(sessionId, participantId, ttlSeconds) | DeGame TURN credential authority | Optional TURN provider adapter |

All adapter results must be normalized into DeGame-owned IDs, transport descriptors and error taxonomy. Vendor room IDs, stream IDs, tokens and callback payloads remain adapter-internal metadata. No frontend component should branch on provider identity.

### Contract gaps to close before production certification

- SignalingTokenPort exposes issue but not revoke. Add session/participant-scoped revocation or epoch invalidation before claiming immediate token revocation.
- MediaIngestPort.revokePublisher is participant-scoped; emergency takedown requires session-wide enumeration and idempotent bulk revoke.
- SimulcastRelayPort.stop requires relay IDs; orchestrator needs a durable session-to-relay registry and retryable stop-all operation.
- CdnSignerPort signs but does not revoke; PlaybackPort.resolve resolves but does not revoke. Add explicit session playback revocation/denylist or signing-key/epoch invalidation. Expiry alone is not emergency revocation.
- TranscoderPort and RecorderPort stop by job/recording ID; orchestration needs durable session-to-job indexes and idempotent stop operations.
- RelayCredentialPort has issue only; TURN grants need short TTL plus session/participant revocation or credential-epoch invalidation.
- SfuControlPort.closeRoom has no explicit idempotency key/result contract. Define idempotent close semantics and distinguish already-closed from failed.
- Realtime broadcast and audit persistence are orchestrator responsibilities, not present as ports in LiveCapabilityPorts.

These are contract gaps, not permission to bypass the current interfaces with direct provider SDK calls.

## 5. Admin emergency takedown contract

Takedown is a durable moderation command/outbox operation, not a best-effort UI action. It must be authorized, idempotent, retryable and correlated by sessionId, roomId, actor, reason and command ID.

**Preflight:** verify Admin authority; persist the moderation intent; set a durable deny-new-auth/deny-playback marker so no new publisher or viewer grants can be issued while the shutdown proceeds. This marker must be checked by signaling, ingest and playback authorization.

Then execute the required sequence in order:

1. **SfuControlPort.closeRoom({ roomId, reason: 'moderation' })** — close the media room and disconnect publishers/subscribers.
2. **Ingest revocation** — revoke every publisher grant and active ingest for the session, including encoder credentials and any outstanding reconnect grants.
3. **Relay stop** — stop every simulcast/third-party destination relay associated with the session.
4. **Playback revocation** — invalidate viewer grants, signed playback authorization and session playback paths; do not rely only on TTL expiry.
5. **Realtime broadcast** — publish the moderated/terminated state to creator, viewer, Admin and relevant discovery clients only after authorization is denied and media access is revoked.
6. **Audit log** — persist actor, reason, timestamps, per-step result, retries, provider/adapter revision and final completion/failure status.

If a step fails, keep the moderation deny marker active, persist the failed step, retry safely and do not report successful takedown. The audit event must distinguish requested, partially executed and completed. The stream compatibility projection becomes non-live/hidden only through canonical lifecycle reconciliation; do not mutate payment, ticket or creator ownership records as a side effect.

## 6. Session-aware failover policy

- **New session:** select DeGame Native first when its capability health/capacity/region/policy checks pass. If unavailable, choose an explicitly enabled, healthy secondary adapter from Admin Vault/capability registry. Persist selected adapter and version with the session.
- **Active session / same native cluster:** recover the same room/session if cluster topology and media state permit; rotate scoped credentials safely; retain ticket/entitlement and creator identity.
- **Active session / node or provider failure:** keep provider pinning. Attempt same-provider recovery during the reconnect grace. If continuity is impossible, end/fail the old session truthfully and require an explicit new session on the selected provider. Do not transparently transplant an active SFU room across vendors.
- **Provider replacement:** applies to new sessions by default. Existing sessions drain on their original adapter unless an explicit, tested migration protocol is implemented and approved.
- **No silent fallback:** fail closed for paid, invite-only, DRM-protected or region-restricted sessions when the secondary cannot enforce equivalent access controls.

## 7. Phase 3A–3I roadmap

| Stage | Scope | Exit gate |
|---|---|---|
| **3A — Architecture & Contract Reconciliation** | Permanent ADR; canonical session/stream mapping; exact legacy enum mapping; adapter boundary; takedown/failover contract; Ads module boundary. | This document reviewed; no production mutation. **Documentation gate complete.** |
| **3B — Native Signaling & SFU** | DeGame Signaling, Native SFU room lifecycle, room/participant auth, health, ICE/TURN integration, attestation, cluster/node identity. | Native private test room, publisher/subscriber, health and moderation close pass without a third-party SFU. |
| **3C — Native Ingest** | Mobile/browser publisher SDK contracts, WHIP and RTMP/RTMPS ingest, encoder reconnect, stream-key lifecycle and ingest revocation. | Browser/mobile/OBS ingest and session-scoped revoke pass. |
| **3D — Transcoding, Recording & Playback** | Native live renditions, recording, replay processing, HLS/LL-HLS/WebRTC playback, CDN signing and optional DRM. | End-to-end publish → transcode/record → playback/replay, entitlement gates and revocation pass. |
| **3E — Creator Broadcasting Studio** | Go-live preflight, encoder settings, preview/test, stream health, guests, moderation, replay controls and monetisation setup. | Creator lifecycle and reconnect UX pass against Native media plane. |
| **3F — Viewer Experience & Interaction** | Live discovery/watch, chat, gifts, memberships, ticket gates, moderation signals, viewer quality adaptation. | Public/free and gated test sessions pass access, realtime and UX acceptance. |
| **3G — Multi-node & Geographic Distribution** | SFU pools, regional ingest/egress, capacity placement, storage/CDN distribution, node drain and recovery. | Load, soak, node-loss and regional failover tests meet declared SLOs. |
| **3H — Security, Moderation & Emergency Controls** | Admin takedown orchestration, session-wide revocation, abuse/fraud controls, audit, secrets rotation and incident drills. | Full ordered takedown and recovery drills are idempotent and independently verified. |
| **3I — Performance & Production Certification** | Browser/device matrix, OBS compatibility, concurrency/bandwidth tests, cost model, security review, operational runbooks and staged rollout. | Formal release certification and explicit production authorization. |

## 8. Explicit non-actions and release locks

Stage 3A is documentation and read-only contract reconciliation only. It did not edit src/lib/live/ports.ts, create migrations, alter live Supabase, configure provider bindings, deploy Cloudflare/media nodes, enable public LIVE or send email. Paystack remains disabled. Public live email routing remains disabled. Live Supabase remains authoritative. AEELATO and the degame-objects R2 resource remain untouched. No third-party provider is selected as primary.
