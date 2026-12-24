# Elorae Capability Extraction and DeGame Clean-Room Reconciliation

**Source snapshot:** `Mr-Right-Concept-Com/elorae-livestream-ai@794968feed0d617edb8db8f5beaffd4bf6e1fccb`  
**Destination:** `Mr-Right-Concept-Com/degametv`, canonical `main`  
**Disposition:** Capability-level extraction and adaptation. DeGame has no runtime dependency on Elorae source, APIs, database, credentials, hosting or deployments.

## 1. Extraction rules

Elorae is treated as a source product and capability reference, not a second platform to embed. Reuse behavior and proven interface patterns only after reconciling them with DeGame's canonical identity, catalogue, Pages, live lifecycle, ticketing, payment, entitlement, wallet/ledger, media and provider contracts. Do not import Elorae migrations, Supabase project configuration, auth context, database types, provider credentials, domain names, generated assets or external deployment assumptions.

Source inventory at the pinned snapshot: 253 tree entries; React/Vite frontend; 19 page modules; 23 SQL migrations; 7 Edge Functions; 3 Playwright E2E specifications. The source tree is not a runtime dependency and must remain independently deployable.

## 2. Capability mapping

| Elorae capability/source | DeGame canonical destination | Reconciliation |
|---|---|---|
| Stream discovery, `useStreams`, `DiscoverPage` | `public_screenings_catalog`, `/live`, `/cinema` | Live directory now reads the canonical public catalogue; it separates live from upcoming live events and does not query private stream credentials. |
| Stream player, `StreamPage`, `VideoPlayer` | `/live/watch/$streamId`, `LiveWatch`, protected playback grant | Reuse DeGame's ticket/entitlement-authorized HLS path. Never expose raw ingest keys or private playback URLs. |
| Chat and moderation, `useChat`, `StreamChatSettings` | `screening_chat_messages`, `LiveCommunityPanel`, `screeningCommunity` | Reuse ticket/host RLS and moderation controls. Do not create an Elorae `chats` table or relax access for convenience. |
| Polls, `PollWidget` | `screening_polls`, `screening_poll_options`, `screening_poll_votes` | Reuse host-only creation, canonical vote RPC and ticket/host visibility. Do not copy client-side vote counting as an authorization mechanism. |
| Reactions, `useStreamFeatures` | `live_reactions`, `LiveReactions` | Canonical live-room overlay now inserts the authenticated user's ID, matching the live RLS policy; animation is driven by committed rows polled from PostgreSQL because the inspected live_reactions table is not in the Supabase Realtime publication. |
| Creator spaces, `useCreatorSpace`, `CreatorSpacePage` | `pages`, `page_members`, `follows`, `public_content_catalog`, `/creator/$slug` | Use canonical Page identity, team roles, verification and public catalogue. No duplicate creator profile or follower graph. |
| Follows, `useFollow` | `follows`, `src/features/pages/followAdapter.ts` | Preserve Page/creator follow target semantics and existing RLS. Follow notifications remain an integration/verification task. |
| Communities, `useCommunities` | Pages and Page memberships; screening community for event rooms | Use Page as the durable creator/business community identity. Do not create a second community membership system without a domain decision. |
| Clips, `useClips` | Canonical content/media ingestion, rights, processing jobs and catalogue | Not imported as a table or fake asset feed. Clip creation is blocked until the actual source-time/DVR, media extraction, rights, processing and publication contract is wired. |
| Multistream, `useMultistream`, `MultistreamPicker` | Provider Fabric + `SimulcastRelayPort` | Use capability-discovered, per-account connected destinations. No hardcoded platform picker or claim that a relay is active without provider confirmation. |
| Notifications, `useNotifications` | Existing notification and push outbox/attempt system | Preserve one notification identity, preferences and delivery ledger. |
| Studio jobs and analytics | Existing Studio, event lifecycle, wallet ledger and analytics contracts | Reuse server-derived metrics and financial records; no client-generated earnings or fabricated audience metrics. |
| AI avatar/content, `ai-avatar-content` | Existing provider-neutral AI capability and media pipeline | Exclude generated templates, random titles/counts, stock/Picsum thumbnails and hardcoded model/gateway calls. Only verified provider outputs may be published as AI-generated. |
| Avatar marketplace/economy | No direct import | Excluded pending ownership, licensing, securities/consumer, revenue-share, custody and immutable-ledger review. |
| Payments/tips, `useSendTip`, `payment-webhook` | Canonical checkout, payment verification, wallet, immutable ledger and settlement | Do not copy direct client-side completed transactions or unverified webhook fulfillment. |

## 3. KICK and Twitch integration boundary

KICK and Twitch are optional external destinations, not identity providers for DeGame and not prerequisites for DeGame Live. The DeGame account remains the sole user identity. A creator may connect an external destination through an explicit OAuth consent flow; tokens and refresh credentials remain server-side in the existing Vault/provider-secret model. Destination adapters normalize capabilities, status, webhook/event data and errors. External audience and revenue metrics remain separately labelled from DeGame-native metrics.

The relay path must use the existing DeGame broadcast session and a provider capability contract. A destination is selectable only when the configured adapter advertises the required capability, the creator's connection is valid, required scopes/terms are satisfied, and the destination has passed a real health/authorization test. Never hardcode destination IDs, endpoints, scopes, OAuth credentials or model/provider names in product logic. Never claim multistream is active merely because a creator selected a destination.

## 4. Implemented in this extraction pass

- Added a first-party live discovery page backed by the canonical public screening catalogue.
- Added a public creator directory backed by the canonical `pages` table and its existing anonymous SELECT grant/RLS policy; directory cards link to the existing creator storefront route.
- Replaced the `/live` redirect with the live discovery route and linked primary navigation to it.
- Restricted the upcoming directory to actual live-event records; film screenings are not mislabeled as upcoming live streams.
- Reused the existing live-room reaction overlay and corrected its insert contract to supply the authenticated user ID required by live-reaction RLS.
- Added a Vault-backed, server-only creator OAuth connection schema and Edge Function lifecycle: authenticated start, one-time hashed state, PKCE verifier in Vault, callback consumption, provider identity lookup, access/refresh token Vault references, sanitized creator connection listing, and credential retirement on disconnect. The migration is committed but intentionally not applied to production.
- Added a Studio Live Destinations screen and navigation route. It displays only enabled administrator-configured OAuth destinations and creator-owned connections; it never receives OAuth tokens.
- Added a creator-token destination API adapter with provider-configured HTTP methods, per-operation query mappings, header templates, account identity mapping, stream-key/ingest URL extraction, server-side token refresh, provider status checks and Vault-only ingest credential persistence.
- Added KICK and Twitch provider registry profiles from their documented API contracts. Added a separate Admin-managed `live_relay` capability and relay adapter for start/stop/status, with server-side source and destination credentials, provider-confirmed relay IDs/status, and creator controls in Studio. The relay provider remains unconfigured; the UI correctly keeps simulcast disabled until a healthy relay binding exists.
- Added a platform coverage contract for KICK, Twitch, YouTube Live, Facebook Live, Instagram Live, LinkedIn Live, X Live, TikTok LIVE and custom RTMP/RTMPS, distinguishing approved API integrations from manual-only/eligibility-gated workflows.
- Added contract tests for the Vault-backed schema, OAuth lifecycle and creator screen; added OAuth scope-array parsing for providers that return scopes as arrays.
- Broadened root and catalogue wording beyond a region-specific, film-only proposition.

## 5. Explicitly not certified

No local typecheck, lint, unit suite, production build, browser E2E or runtime session was available through the current GitHub API/Supabase-only execution path. The Vercel sandbox was unavailable due to its usage cap. GitHub source writes and read-backs are not a substitute for T2 static, T4 functional or T5 runtime evidence. Supabase checks performed in this pass were read-only schema, policy, grant and catalogue inspections. No production DDL, migration, user, wallet, payment, provider or media mutation was performed.

Remaining implementation gates: execute and verify the new OAuth migration through the reconciled migration ledger; configure and verify each platform's app credentials, scopes, identity response mapping and approved API access; configure and verify the KICK/Twitch app registrations and additional platform approvals; deploy/configure a real relay service implementing the `live_relay` contract; apply and verify the migration; run live source-to-destination E2E tests; actual media clip extraction/processing; creator follow/notification E2E; live chat/poll/reaction auth and moderation E2E; full Elorae feature-by-feature regression; static/build/runtime verification. The OAuth source is not yet certified at runtime. Production live and payments remain governed by existing NO-GO locks.



## 6. Unified creation and capability journey control

The canonical creator workflow is now specified in [Creation Flow Unification](../product/CREATION_FLOW_UNIFICATION.md). Elorae's stream-first creation experience is reconciled into DeGame's single `/studio/create` destination rather than adding a separate Go Live product silo:

- Content creation and live-event creation share one workspace shell and URL-backed intent tabs.
- They converge on canonical creator identity, draft submission, media ingest, rights declaration, event/release planning and confirmation.
- Live-specific encoder provisioning happens after the event record exists and only through the configured provider capability.
- Destination OAuth and simulcast relay remain optional integrations; they do not replace DeGame identity or native live delivery.
- Community, chat, polls, reactions and moderation remain event-room capabilities connected to the same screening and authorization lifecycle.
- Clip extraction, full AI Studio, notifications/follow parity and the remaining Elorae journeys are not marked complete merely because a destination screen or adapter exists.

The repository now includes a 17-screen Playwright route matrix and a credential-gated unified creation journey at `tests/e2e/17-screen-and-creation-flow.spec.ts`, with a focused source-verification workflow step. This is test implementation, not a passing E2E result. Full authenticated Elorae parity remains open until the relevant creator/viewer/moderator/admin fixtures and real media/live provider dependencies are available and the tests pass.
