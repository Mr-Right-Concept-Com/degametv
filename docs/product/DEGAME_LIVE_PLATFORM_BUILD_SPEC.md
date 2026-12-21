# DeGame Live — Unified Broadcasting Platform Build Specification

- Status: SPECIFIED FOR NEXT BUILD; implementation and production readiness remain OPEN.
- Date: 2026-12-21
- Baseline: main at 1b0a2c86f3cb978ecd23966798090b18a78bf803.
- Goal: combine the strongest user-facing live capabilities associated with Twitch, Kick, YouTube Live and TikTok Live while extending DeGame's existing Studio, event/ticketing, creator, wallet and replay systems. This is a target, not a claim of measured superiority.

## Audit verdict

SOURCE inspection confirms StudioLive, LiveWatch, live_streams, media-provider-control, media-ingest-control, media-ingest-worker and live-stream-webhook foundations. The current provider-control path provisions RTMP/RTMPS encoder credentials. StudioLive does not implement browser WHIP publishing and explicitly communicates that browser publishing is unavailable until a compatible provider contract exists.

The presence of UI, tables, functions or provider bindings does not prove real ingest, browser publishing, mobile broadcasting, transcoding, adaptive bitrate delivery, recording finalization, replay publication, multistream delivery, full chat/moderation or production scale. Those remain OPEN or NOT TESTED.

Existing baseline: commit 1b0a2c86f3cb978ecd23966798090b18a78bf803 fixes authorized owner/team stop_live access with a local authenticated regression harness. It does not complete DeGame Live.

## 1. Numbered triage

| ID | Severity | Location | Root cause | Build standard violated | Evidence | Dependencies |
|---|---|---|---|---|---|---|
| DL-001 | Blocker | Provider registry, Vault, media-provider-control | No live media provider proven provisioned, healthy, credentialed and contract-tested for all required ingest/playback modes | Provider agnostic; central Vault; real services | STATIC; live HTTP NOT TESTED | Vault, provider CRUD/RBAC, credentials |
| DL-002 | Blocker | StudioLive, media-provider-control | Browser Go Live has no browser-to-ingest publishing contract or verified provider endpoint | Finish partial features; shared ports; Zod boundaries | SOURCE; BROWSER NOT TESTED | DL-001, WHIP-capable provider, ICE/TURN |
| DL-003 | Major | Expo/native app | No verified native camera/microphone broadcast lifecycle | Cross-platform; native ports | NOT TESTED | DL-001, shared capture contract |
| DL-004 | Major | Ingest/delivery functions | No verified ingest→validate→transcode→package→deliver pipeline, ABR, low latency or failover | Reliability; capability declarations; observability | SOURCE; HTTP NOT TESTED | DL-001/002 |
| DL-005 | Major | Webhooks/replay | Recording finalization, replay mapping, idempotent/out-of-order event handling and replay authorization unproven | Idempotency; reconciliation; no stranded users | NOT TESTED | DL-004 |
| DL-006 | Major | LiveWatch/realtime | Unified secure chat, presence, reactions, polls, moderation and reconnect not proven | Shared services; RBAC; abuse controls | SOURCE; BROWSER NOT TESTED | identity, realtime, DL-004 |
| DL-007 | Major | Studio/destination integrations | External destination OAuth, secret storage, per-target health/retry and revoke/swap drills unproven | Ports; Vault; registry; audit | NOT TESTED | DL-001, OAuth scopes |
| DL-008 | Major | Gifts/wallet/memberships/ledger | Live monetization not proven as one idempotent, risk-checked, reconciled transaction path | Shared risk engine; financial source order | NOT TESTED | financial reconciliation, risk engine |
| DL-009 | Major | Studio/admin moderation | Moderator roles, enforcement, audit, appeals, rate limits and abuse drills unproven | RBAC, audit, risk, safety floors | NOT TESTED | identity, RBAC, audit, risk |
| DL-010 | Major | Discovery/notifications/public routes | Live discovery, follow notifications, clips, analytics and public metadata/sitemap unproven | Search/jobs/notifications/API/SDK/performance | NOT TESTED | shared search, jobs, notifications |
| DL-011 | Major | Live operations | Capacity, load/failover, reconnects, cost attribution, alerts and incident runbooks unproven | Reliability, cost, observability | NOT TESTED | DL-001–010 |
| DL-012 | Major | Contracts/tests/docs/registers | Capability contracts and acceptance suite incomplete; UI may imply unverified provider features | Zod boundaries; regression guards; docs | SOURCE | capability registry, contract harness |

## 2. Ownership and shared architecture

DeGame owns identity, authorization, creator experience, events/tickets/entitlements, wallet/ledger integration, chat policy, moderation, discovery and analytics semantics. Replaceable providers own only explicitly declared media-plane operations.

Required shared ports (one contract per capability; provider SDK imports only inside adapters):
- LiveIngestProvisioner: provision, rotate/revoke credentials, supported protocols/endpoints.
- LiveIngestSession: create/close, ingest confirmation, heartbeat and health.
- BrowserBroadcastTransport: WHIP publish, ICE/TURN config delivery, reconnect/teardown. Browser never receives provider master credentials.
- MobileBroadcastTransport: native capture/publish and interruption lifecycle.
- MediaPipeline: validate, transcode, package, renditions, recording finalization and replay asset.
- LivePlayback: signed/authorized playback, HLS/DASH/low-latency modes and token expiry.
- LiveDestination: OAuth authorization, destination provisioning, independent health, retry/backoff and revocation.
- LiveRealtime: chat, presence, reactions, polls, moderation events and acknowledgements.
- LiveTelemetry: authoritative ingest/viewer/delivery metrics with source and timestamp.
- LiveSafety: shared risk decisions, rate limits, policy enforcement, reason codes and audit.

Provider capability flags must be explicit, versioned and contract-tested: ingest protocols; browser WHIP; mobile; RTMP/RTMPS; SRT; codec/container limits; resolution/FPS/bitrate/duration; concurrency; recording; DVR; replay; ABR; low latency; signed playback; captions; simulcast; destination analytics; webhook signatures/replay semantics. Missing capability means false, never inferred.

Credentials and stream keys stay server-side in the central Vault. One-time encoder secrets are returned only to the authorized creator and never stored plaintext in public tables, logs or analytics. All DTOs are Zod-validated and redact provider secrets. Every state-changing endpoint needs authentication, object/tenant authorization, rate limits, audit and idempotency.

## 3. Canonical lifecycle

Use one reconciled state machine:
DRAFT → PROVISIONING → READY → CONNECTING → LIVE → RECONNECTING → ENDING → PROCESSING → REPLAY_READY.
Exception/terminal states: FAILED, CANCELLED, EXPIRED, PROCESSING_FAILED.

Only trusted server/provider events confirm LIVE, authoritative viewer telemetry or replay readiness. Stop is owner/scoped-operator authorized and idempotent. Webhooks require signature verification, timestamp/replay protection, deduplication, monotonic transition checks and missed/out-of-order reconciliation. Preserve last safe state and a clear recovery path.

## 4. Product requirements

Creator Go Live:
- Resumable first-time setup, permission/device preview, camera/mic selection, network preflight and accessible errors.
- Beginner mode: title/category/visibility, camera/mic, preview and Go Live/End.
- Pro mode: encoder setup, one-time stream-key reveal/rotation, scenes/overlays/markers where supported, health/bitrate/FPS/dropped frames, destination status and recording state.
- Never show a feature as available unless configured provider capability and real contract tests prove it.
- Clear recovery for permission denied, device busy, unsupported browser, degraded network, provider outage, reconnect, ingest failure, recording processing and delayed replay.

Viewer:
- Authorized responsive playback, adaptive quality, captions when available, reconnect, latency-mode disclosure, live/DVR/replay transition and ticket-denial recovery.
- Chat/polls/gifts/reactions responsive across mobile/desktop, accessible focus order, reduced motion and WCAG 2.2 AA.
- Viewer counts and analytics are server/provider-derived, timestamped and never fabricated.
- Chat safety includes rate limits, blocked terms, moderator actions, reporting/appeals and applicable age/content controls.

Mobile:
- Native capture behind a shared port; permissions, call interruptions, background/foreground, orientation, thermal/battery/network adaptation, reconnect and safe stop.
- Physical iOS and Android device tests required; emulators alone do not prove camera behavior.

Multistream:
- DeGame is canonical broadcast; external destinations are independent targets with user-granted scopes, encrypted credentials, health, bounded retry/backoff and revoke/disconnect.
- Do not assume every platform permits third-party RTMP provisioning. Documented APIs and creator eligibility govern OAuth integrations. Manual custom RTMP is a distinct option.
- Separate DeGame metrics from destination-reported metrics.

## 5. Ranked implementation and acceptance

| Phase | Deliverable | Acceptance evidence |
|---|---|---|
| P0 | Vault/provider admin RBAC, capability registry, Zod contracts, audit/idempotency, lifecycle and observability | RUN unit/contract/RBAC/tenant tests; provider swap/removal; no-secret-leak scan |
| P1 | Real provider adapter and RTMP/RTMPS ingest/playback | HTTP against provisioned non-production provider; authenticated encoder; webhook lifecycle; recording/replay |
| P2 | Browser WHIP broadcasting | BROWSER real camera/mic; RFC 9725 interoperability; ICE/TURN matrix; reconnect/stop |
| P3 | Native mobile broadcasting | DEVICE physical iOS/Android; interruptions/background/reconnect/thermal/network |
| P4 | Media pipeline | Real multi-rendition HLS/DASH; recording/replay readiness; expiry and signed playback |
| P5 | Viewer realtime | Authenticated chat/presence/reactions/polls/moderation/reconnect; tenant isolation and abuse drills |
| P6 | Studio professional controls | BROWSER encoder/device/health/markers/recording/destination state; accessibility |
| P7 | Monetization | RUN wallet/ledger idempotency, risk shadow mode and financial reconciliation; no double debit/credit |
| P8 | Multistream | HTTP each authorized destination; revoked OAuth, expired credentials, outage/retry and removal |
| P9 | Discovery/growth | E2E live directory/follow/notification/clip/analytics and public metadata/sitemap |
| P10 | Reliability/release | Load/soak, regional failover, incident/rollback/kill switch, cost budgets and full regression |

No phase is FIXED until its acceptance evidence is recorded. Static review alone is never PASS.

## 6. Test matrix and permanent guards

Required coverage: provider contract and negative capability tests; lifecycle property tests; duplicate/delayed/reordered/forged webhook tests; owner/operator/moderator/viewer/outsider/revoked/cross-tenant authorization matrix; Vault/secret redaction/key rotation; real provider ingest/playback; browser permission/device/network/ICE/reconnect/teardown; physical mobile lifecycle; playback quality/signed URL expiry/ticket denial/replay; chat abuse/moderation/appeals/rate limits; wallet idempotency/risk/refund/reconciliation; multistream disconnect/revoke/retry/swap; WCAG 2.2 AA; low-end mobile performance; load/soak/cost.

Permanent guards: no-vendor-import-outside-adapters, no-hardcoded-secret/config, no-duplicate-capability, contract-diff, schema/migration boundary, and UI capability gating against tested provider declarations.

## 7. External blockers and owner decisions

1. Media provider subscription/credentials: real provider API credential, webhook secret and non-production access required. Until Vault-configured and health-tested, real ingest/recording/playback are BLOCKED. Run a bake-off for WHIP, RTMPS/SRT, mobile SDK, HLS/DASH, recording/replay, simulcast, regional performance, pricing and exportability.
2. ICE/TURN: browser WHIP/WebRTC requires a tested provider-managed or independently operated ICE/TURN path and bandwidth budget.
3. External destination permissions: Twitch/Kick/YouTube/TikTok integrations need platform-specific developer access, OAuth scopes/review and creator eligibility.
4. Native acceptance: physical iOS/Android devices and signing/build distribution needed.
5. Financial/risk approval: gifts/subscriptions/paid participation must use existing financial source order, shared risk engine and reconciliation; no parallel wallet.

No production schema change is authorized by this spec. If required, prepare an expand/contract proposal under docs/proposed-migrations and stop before production DDL under repository governance.

## 8. Research and decisions — 2026-12-21

- IETF RFC 9725 (March 2025), WHIP: standards-track HTTP offer/answer WebRTC ingest. https://www.rfc-editor.org/rfc/rfc9725
- Cloudflare Stream live docs (last updated 2026-10-15): live input via RTMPS/SRT, provider-managed encoding/delivery/recording; does not prove browser WHIP. https://developers.cloudflare.com/stream/stream-live/start-stream-live/
- Mux live docs: RTMP/RTMPS/SRT, HLS playback and recording asset lifecycle. Mux FAQ says direct WebRTC ingest is not supported for its Live Streams product; browser-to-RTMP conversion is required for that route. https://www.mux.com/docs/guides/start-live-streaming and https://www.mux.com/docs/guides/live-streaming-faqs
- Decision: WHIP, RTMP/RTMPS and SRT remain separate capabilities. Do not select an RTMP-only provider if browser Go Live is a launch requirement. Run a measured provider bake-off before a paid provider choice.
- No code/assets/trade dress/proprietary copy adapted. Legal review remains required for third-party terms, rights, privacy, recording consent and UGC moderation.

## 9. Deferred scope and launch gate

P0 and P1 precede production Go Live claims. P2/P3 are key browser/mobile requirements. P4–P9 complete parity and monetization. P10 is mandatory. Existing UI may expose only verified capabilities.

Launch-ready means zero open blocker/major/minor findings for enabled scope; every enabled capability has required RUN/HTTP/BROWSER/DEVICE evidence; unsupported capabilities are not advertised; provider, finance, security, legal and operations sign-offs are recorded; rollback/kill switch and cost alerts are proven.
