# Kick and Twitch Capability Reconciliation for DeGame

**Date:** 2026-12-25  
**Disposition:** Accepted as a product-research and queue-planning input; implementation NOT VERIFIED.  
**Product:** DeGame — The Premiere Night  
**Scope:** Absorb useful capability patterns from Kick and Twitch into DeGame's existing canonical product. This is not a request to clone either platform or create separate Kick/Twitch products.

## 1. Product decision

DeGame remains the first-party destination for discovery, events, live viewing, creator Pages, Studio, community, clips, commerce, ticketing, memberships, wallet/ledger, moderation and administration. Kick and Twitch are optional external destinations/integrations. Their capabilities must be reconciled into existing DeGame domains and journeys, not implemented as parallel systems.

**Experience principle:** The Premiere Night remains the visual and interaction authority: time-aware discovery, event framing, creator-owned presentation, one canonical pass, low-friction entry and a persistent application shell. Borrow proven workflows and capability depth; do not copy competitor names, layouts, visual identity, proprietary content or claims.

## 2. Research findings and evidence

### Kick
- Channel pages combine identity and follower context, a live/offline banner, chat, creator-customized About panels, social links, VODs, clips, recent categories and a moderator dashboard. Source: Kick channel-page guide.
- Moderation includes chat rules, blocked terms, emote-only mode, moderator dashboard panels, chat actions, bans/unbans/timeouts and channel switching. Source: Kick moderation guide.
- Kick's current public developer API documents OAuth authorize/token/revoke/introspection, categories, channels, livestreams, chat posting/deletion, channel rewards, moderation bans, event subscriptions, users and KICKs leaderboard. Source: Kick public API Swagger.
- Kick Events API supports webhooks for follows, subscriptions, gifted subscriptions and chat messages. Delivery authenticity must be checked using the signature header and a public key fetched dynamically from Kick's public-key endpoint; message ID is an idempotency key. Never hardcode the public key. Sources: Kick Events introduction and webhook security docs.
- Kick's creator ecosystem also documents schedules/events, VODs, subscriptions/gifts, badges, analytics and partner/verification progression. Feature availability and eligibility vary; do not encode competitor eligibility as DeGame eligibility or promise parity without an operation-level test.

### Twitch
- Twitch Helix API supports channel, chat, stream and other creator operations; OAuth 2.0 scopes are operation-specific. EventSub provides webhook, WebSocket and conduit transports for real-time events such as stream online, follows, subscriptions, cheers and reward redemptions.
- Twitch API reference includes clip creation/retrieval, VODs, stream markers, schedules, chat moderation and EventSub subscription management. Clip creation requires the appropriate broadcaster authorization/scope, is asynchronous, and may be restricted by broadcaster settings and viewer eligibility.
- Twitch Creator Dashboard unifies stream management, content/VOD/clip management, monetization, moderation, followers, schedules and creator education. Channel roles such as editor and moderator have distinct delegated permissions.
- Twitch monetization and Affiliate/Partner eligibility are policy-controlled and may change. DeGame must maintain its own eligibility and payout rules rather than hardcoding third-party thresholds.

### Primary official sources
- Kick developer entry: https://help.kick.com/en/articles/8159966-kick-dev
- Kick API reference: https://api.kick.com/swagger/index.html and https://docs.kick.com
- Kick Events API: https://github.com/KickEngineering/KickDevDocs/blob/main/events/introduction.md
- Kick webhook security: https://github.com/KickEngineering/KickDevDocs/blob/main/events/webhook-security.md
- Kick channel page: https://help.kick.com/en/articles/7127622-understanding-your-kick-channel-page
- Kick moderation: https://help.kick.com/en/articles/10162074-moderation-features-guide
- Twitch API: https://dev.twitch.tv/docs/api/
- Twitch API reference: https://dev.twitch.tv/docs/api/reference
- Twitch EventSub: https://dev.twitch.tv/docs/eventsub/
- Twitch clips: https://dev.twitch.tv/docs/api/clips/
- Twitch Creator Dashboard: https://help.twitch.tv/articles/en_US/Knowledge/creator-dashboard
- Twitch channel roles: https://help.twitch.tv/articles/en_US/Knowledge/Managing-Roles-for-your-Channel

This is a dated research snapshot, not a guarantee that every feature is available in every region/account or that every endpoint/scope is approved for DeGame's use. Re-check current platform terms, API schemas, scopes, quotas, branding rules and commercial permissions immediately before implementing each integration.

## 3. DeGame canonical capability map

| Competitor capability pattern | DeGame destination | Required outcome / boundary |
|---|---|---|
| Creator channel page, live/offline state, bio, panels, social links | Canonical Page + creator storefront | One Page identity, creator-controlled presentation within DeGame design system; live state is server-derived |
| Live directory, categories, schedule, events | Discover + Live + event catalogue | Live Now / Starting Soon / Scheduled / Replay / Ended states; no fabricated live status |
| Live player, chat, reactions, polls, guest participation | Existing Live room and community contracts | Ticket/entitlement admission, server authorization, reconnect/recovery, moderation and rate limits |
| VODs, highlights, replay shelves | Canonical media catalogue and playback | Recorder finalization, rights/QC, processing, entitlement, expiry and protected playback |
| Clips, portrait/landscape derivatives, crop editor | Canonical clip/media pipeline | Source-time provenance, DVR/recording availability, rights, async processing, review and publication; no fake clip records |
| Featured clips and discovery feeds | Discover + Page shelves | Creator/editor/moderator permissions; ranking is explainable and policy-governed |
| Creator dashboard / stream manager | Studio Live control room | Stream health, lifecycle, chat, activity, quick actions, schedules, moderation and recovery in existing Studio shell |
| Channel roles and delegated editors | Page/team RBAC | Least privilege, scoped roles, audit, invitation, revocation and tenant isolation |
| Moderator dashboard, blocked terms, slow/follower/subscriber-only/emote-only modes | Live Community + Studio moderation | Unified role policy, action log, appeals/review, safe defaults and abuse controls |
| Follows, subscriptions, gifts, cheers, reward events | Canonical follows, memberships, gifts, wallet/ledger, notifications | No duplicate currency/ledger; distinguish external platform events from DeGame transactions |
| Creator analytics and media kit | Studio analytics | First-party server-derived metrics; external platform metrics separately labelled with source, timestamp and freshness |
| Creator education, milestones, monetization progress | Studio growth/education | DeGame policy and eligibility source; transparent requirements and progress |
| OAuth, API and event notifications | Provider Fabric + Vault + webhook/event ingress | Explicit consent, minimum scopes, revocation, secret rotation, signature validation, replay protection and idempotency |
| Multistream/outbound destinations | Existing simulcast/relay capability | Per-account connected destinations; only show supported/healthy capabilities; explicit platform terms and creator consent |
| Marketing and onboarding pages | DeGame public site and Creator/Studio education | One coherent DeGame story; pages below, no separate Kick/Twitch microsites |

## 4. Required DeGame surfaces

These are product-surface requirements to reconcile against existing routes before any route is added.

1. **Live discovery:** live-now and upcoming filters, categories, event schedule, creator cards, featured events and responsive empty/loading/error states.
2. **Creator Page:** profile/brand, live/offline state, About panels, social links, upcoming schedule, VOD/replay shelves, featured clips and memberships, all backed by canonical Page/catalogue records.
3. **Live room:** player, chat, reactions, polls, guest/collaboration controls, ticket/pass state, captions where available, reconnect state, reporting and safety affordances.
4. **Creator Studio Live:** preflight, stream setup, schedule, stream manager, health, title/category, activity, chat, quick actions, VOD/clip review, end-stream and replay status.
5. **Clip Studio:** capture request, source timestamp, rights checks, trim/crop, portrait/landscape output, captions, thumbnail, moderation/review, draft/publish, featured placement and analytics.
6. **Community/moderation:** role-scoped moderator console, queue, chat rules, blocked terms/links, timeouts/bans, slow/follower/member-only modes, audit trail, appeals and safety escalation.
7. **Creator growth and analytics:** stream summaries, audience and engagement trends, content performance, milestones, eligibility explanations and shareable media kit with provenance.
8. **Integrations:** connected destinations, OAuth consent/scopes, status, disconnect/revoke, multistream selection, event/webhook health and test-mode diagnostics. Never expose credentials.
9. **Marketing/education:** public Live, Creators, Clips, Community, Studio, Monetization, Integrations/Multistream, Safety & Trust, Help/Creator Academy and partner/brand pages. These must use DeGame's design system and real capabilities; no invented features, earnings or partner logos.

## 5. Integration and security contracts

- Kick and Twitch are optional distribution/integration adapters, not DeGame identity providers and not prerequisites for first-party DeGame Live.
- DeGame Auth remains the only canonical identity. External account linking is explicit, user-consented, tenant/account scoped and revocable.
- OAuth state must be one-time, expiring, bound to the initiating user/session and protected against CSRF; use PKCE where supported. Store access/refresh tokens only in the existing server-side Vault/secret-reference model. Browser DTOs expose only sanitized connection metadata.
- Declare exact scopes per operation. Do not request broad scopes for convenience. Handle token refresh, expiry, revocation, account unlink and permission downgrade.
- Kick webhook verification must validate the signature over the exact raw request body using the dynamically fetched platform public key; enforce timestamp/replay window and unique message-ID idempotency. Cache keys only with safe rotation/expiry behavior.
- Twitch EventSub must validate callback challenge/signature and message timestamp, deduplicate message IDs, track subscription state and handle revocation/disabled deliveries. Support only transports actually implemented and operationally verified.
- Provider adapters normalize event types, status, errors, quotas, scopes and supported operations. Capability declaration does not prove operation support.
- Outbound RTMP/RTMPS and platform API publishing are distinct integration modes. Do not assume a public API grants multistream, ingest, clip download, VOD import, monetization or chat permissions. Confirm each platform's current terms and technical approval.
- Separate DeGame-native audience/revenue from externally reported platform metrics. Never merge third-party payouts into DeGame wallet/ledger or issue DeGame entitlements from an untrusted external event.
- Respect platform trademarks, content rights, music licensing, privacy, retention, regional availability, creator consent and rate limits.

## 6. Acceptance gates

A feature is not complete because a screen, adapter manifest or marketing paragraph exists.

- **T1:** exact main commit, source/diff/import/route/secret review, file read-back.
- **T2:** lint, typecheck, focused/unit/integration tests, build, dependency/security checks, accessibility and route stability.
- **T3 + PG:** schema/migration/hash reconciliation, grants, RLS/FORCE RLS, policies, indexes, functions, triggers and read-only Postgres evidence. No production DDL/DML by this document.
- **T4:** authenticated browser journeys including success, denial, invalid/expired/revoked token, missing scope, provider outage, duplicate/replayed webhook, retry/idempotency, disconnect and recovery.
- **T5:** actual runtime/API/provider operation, logs, observable state and device/browser proof.
- Record exact external API version, OAuth scopes, platform terms checked, provider binding, test account, sanitized evidence and any unavailable operation.
- No provider activation, live payments, production database mutation, customer communication or deployment is authorized by this research document.

## 7. Ordered build queue insertion

These items are subordinate to the existing 22-step Obi queue. They are not marked implemented and do not reorder unrelated prerequisite work.

| ID | Order | Work item | Dependencies | Exit evidence |
|---|---:|---|---|---|
| DG-LIVE-EXT-01 | 1 | Audit existing Live/Studio/Page/clip routes, APIs, schema and provider wiring against this capability map; remove duplicate/legacy surface candidates from scope, not from source | Current source-of-truth overlay, NAV_MAP, runtime matrix | T1 source inventory + discrepancy list |
| DG-LIVE-EXT-02 | 2 | Consolidate channel Page and live discovery journeys (live/offline, schedules, category, VOD/clip shelves) using canonical Page/catalogue | 01, Page/catalogue contracts | T1–T4; PG read-only evidence |
| DG-LIVE-EXT-03 | 3 | Complete first-party live room and Studio stream manager (chat, polls, guests, reconnect, health, lifecycle, activity) | 01, media-plane, live authorization | T1–T5; no fake live state |
| DG-LIVE-EXT-04 | 4 | Complete unified moderation/RBAC (roles, blocked terms, chat modes, action log, appeals) | 03, team/RBAC and safety contracts | T1–T5, denied/cross-tenant tests |
| DG-LIVE-EXT-05 | 5 | Complete clip/VOD pipeline (source capture, rights, trim/crop, portrait/landscape, QC, publish, featured shelves) | 02–04, media ingest/recording/rights | T1–T5; rights and source-time provenance |
| DG-LIVE-EXT-06 | 6 | Complete creator growth/analytics/education and shareable media kit | 02–05, analytics provenance | T1–T5; metrics source/freshness |
| DG-LIVE-EXT-07 | 7 | Build unified external destination connection management and platform-specific adapters for Kick/Twitch | 01–06, provider fabric, Vault, OAuth callback hardening | OAuth/scope/revocation/event tests; provider sandbox evidence |
| DG-LIVE-EXT-08 | 8 | Implement outbound simulcast/relay per verified platform capability and current terms | 07, media-plane relay, destination health | Provider-confirmed start/status/stop; failure and reconnect tests |
| DG-LIVE-EXT-09 | 9 | Integrate external event ingestion/notifications (follows, live, subscriptions, gifts, chat events) with dedupe and source labels | 07, notification outbox, webhook/EventSub security | Signature/challenge, replay, idempotency and delivery evidence |
| DG-LIVE-EXT-10 | 10 | Complete DeGame marketing and creator education pages for Live, Creators, Clips, Community, Studio, Monetization, Integrations, Safety and Help | Real feature inventory and design system | Route/accessibility/content truth audit; no unsupported claims |
| DG-LIVE-EXT-11 | 11 | End-to-end certification and launch readiness for integrated Live ecosystem | 01–10, all T1–T5 + PG | Evidence ledger, residual risk, explicit release decision |

**Queue rule:** execute the next eligible item only after its dependencies and required gates are satisfied. Existing Obi 22-step journeys and migration/runtime blockers retain precedence where they overlap. Keep all new items NOT STARTED until source audit proves otherwise. Existing partial work may satisfy individual subcriteria only with current evidence.

## 8. Research/implementation limits

- Research performed 2026-12-25 from official Kick and Twitch developer/help documentation.
- No external provider account was connected or activated.
- No source code, database, migration, provider binding, credential, workflow or deployment was changed by this research artifact.
- No GitHub Actions workflow was dispatched or run as part of this research.
