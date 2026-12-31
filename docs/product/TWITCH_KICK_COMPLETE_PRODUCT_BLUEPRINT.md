# DeGame — Twitch × Kick Complete Product Blueprint
**Control date:** 2026-12-31  
**Repository:** `Mr-Right-Concept-Com/degametv` · **Execution branch:** `main`  
**Status:** ACCEPTED PRODUCT SCOPE / IMPLEMENTATION NOT CERTIFIED  
**Scope boundary:** This document operationalises the founder-supplied Twitch × Kick research only. It does not add or conduct Bigo Live or YouTube product research. Existing DeGame scope and all previously accepted controls remain binding.

## 1. Authority and non-duplication

This is an additive product-control document. It supplements, and never replaces, the Product Constitution, Master Product Specification, Premiere Night Design System, Competitor Benchmark, Architecture and Domain Contracts, Provider Fabric Contract, Frontend/Backend Bridge, Unified Live Entertainment Contract, Founder Requirements Register, Complete Product Inventory, Obi case study, 17-screen audit, accepted ADRs, PRP-00–PRP-16 and the current Source-of-Truth Reconciliation.

The existing controls remain authoritative for identity, domain truth, architecture, data, money, security, execution order and verification. If this blueprint conflicts with an existing invariant, the invariant wins and the discrepancy must be recorded for founder resolution. This blueprint is not permission to create parallel systems.

**Mandatory reuse rule:** inspect → reuse → reconcile → extend → refactor only where justified → verify. Reuse canonical identity/Auth, Creator/Studio/Page, organisation/team, catalogue/content/media, event/scheduling/countdown, live broadcast session, ingest/playback, chat/community, moderation, follow/membership, payment/order, ticket/entitlement, wallet/immutable ledger, settlement/payout, notification, analytics, provider registry/Vault, Admin/CMS and audit systems. No duplicate channels, live sessions, chat engines, tickets, entitlements, wallets, ledgers, creator accounts, content catalogues or provider registries.

## 2. Product outcome

DeGame must deliver a complete live-entertainment ecosystem in which a viewer can discover, watch, participate, follow, belong, support, share and return; a creator can prepare, broadcast, collaborate, moderate, publish, monetise, understand performance and grow; a moderator can protect a community; an organiser can coordinate multi-creator events; and authorised Admin operators can govern the platform through audited first-party controls.

The product combines Twitch's community depth and mature live interaction patterns with Kick's creator-facing monetisation clarity, streaming flexibility, event/multiview patterns and creator progression. DeGame extends these patterns through its established Premiere Night experience, one-ticket-everywhere, same-session access conversion, ticketed events, VOD/replay, creator business tools, commerce, canonical wallet/ledger and Admin operating system.

## 3. Capability inventory and acceptance contracts

Every capability below must be mapped to existing routes, components, API contracts, domain services, tables/views, RLS/RBAC, provider adapters, jobs/events, tests and client support. Status must be one of DOCUMENTED, REAL, PARTIAL, BLOCKED, NOT-CERTIFIED or VERIFIED. A UI element or mock is not implementation evidence.

### 3.1 Viewer, discovery and retention
- Home surfaces: personalised live channels, followed creators, recommended creators, trending and emerging creators, categories, clips, VODs, upcoming broadcasts, premieres/events, recently active channels and editorial/curated shelves.
- Browse/search: creators, Pages/channels, live broadcasts, categories, tags, languages, clips, VODs, events and scheduled items; filter by language, category, live/upcoming/replay, region where appropriate, and content labels.
- Personalisation: explicit preferences, follows, watch history, watch duration/retention, category/language affinity, clip interactions, event interest, hidden/not-interested feedback and notification choices. Explain and respect privacy controls; do not infer sensitive traits.
- Following: followed creators, live-now status, upcoming schedule, recent VODs/clips and notification preferences.
- Watch experience: responsive player, quality selection where supported, captions where available, playback recovery, reconnect state, accessible controls, theatre/fullscreen modes, chat visibility/collapse, stream metadata and clear access state.
- Account retention: continue watching, watch history, saved/favourite content, reminders, relevant notifications, mute/block/hide and report controls.
- Guest-first public viewing remains low-friction. Account creation is required only for actions or access policies that need identity; preserve existing guest checkout and claim contracts.

Acceptance: a new visitor reaches a relevant playable public stream quickly; a returning viewer resumes their followed/upcoming/recent content; hidden content is not re-recommended; all shelves represent real persisted or provider-confirmed data, including honest empty/error states.

### 3.2 Public creator channel / Page
One canonical creator Page is the creator's public entertainment destination. Reuse existing Page ownership, handle, follow, catalogue and permission contracts.
- Identity: avatar, banner/offline artwork, display name, handle, bio/about, creator category, language, social links, verification/trust state and live/offline/scheduled status.
- Primary actions: follow, membership/subscribe, gift membership, support/tip, share, notifications and report.
- Content areas: Home, Live, Videos/VODs, Clips, Events, Schedule, Community, About, memberships and creator offerings/store where supported by existing commerce.
- Creator-configurable presentation: approved themes/brand tokens, featured content, featured event, panels/sections, media and links, ordering and visibility. Platform trust, safety, access, pricing and disclosure controls cannot be hidden.
- Live layout: player is primary; chat and creator identity/actions remain accessible; side panels collapse responsively.
- Offline state: schedule, upcoming countdowns, recent content and clear follow/reminder actions.

Acceptance: owner edits persist and render publicly; non-owners cannot edit; team permissions are scoped; public pages respect suspended/unpublished state and never invent counts or creator verification.

### 3.3 Creator onboarding and operating workspace
Preserve the established progression: canonical account → creator application/verification where required → review/approval → capability grant on the same identity → Page ownership/team → Studio access. No duplicate creator identity.
- Creator setup: profile, channel, category, language, branding, social links, content labels and policy acknowledgements.
- Streaming setup: supported encoder/RTMP or other ingest configuration through provider adapters; issue, rotate and revoke credentials securely; explain ingest URL/key without exposing secrets in logs or client diagnostics.
- Readiness: provider/ingest status, configuration validation, permissions, moderation coverage, scheduled metadata and actionable errors. Readiness must be measured, not a decorative green badge.
- Stream preparation: title, description, category, tags, language, thumbnail/artwork, schedule, audience/content labels, access mode, monetisation options, chat/moderation settings, notification settings and collaborators.
- Creator dashboard: overview, live control room, content library, clips, schedule, events, community, moderation, memberships, monetisation/earnings, analytics, media library, team, settings and help.
- Searchable command/settings navigation and quick actions are required where they improve operational efficiency.
- All operations work on responsive web; native/mobile capabilities are declared by platform capability and verified on devices.

Acceptance: a newly approved creator can configure a channel, test ingest, start a real broadcast, moderate it, end it, access resulting content and understand next steps without leaving DeGame for routine tasks.

### 3.4 Live Control Room and broadcast lifecycle
A single canonical broadcast session and lifecycle must power all live surfaces. Preserve the existing canonical live session contract and provider-neutral Native media engine rules.
- Pre-live: create or select the scheduled item/event; configure metadata, artwork, category, access, ticket/entitlement policy, chat, moderation, collaborators, simulcast destinations if configured, recording and notification preferences; preview and run readiness checks.
- Go live: authenticated creator/authorized operator starts the canonical session; ingest provider confirms actual stream; public LIVE state derives from verified lifecycle/status, not client button state.
- During live: preview/program status, viewer metrics with provenance, ingest/playback health, dropped frames/bitrate/latency where provider supports it, chat, activity feed, quick actions, polls, predictions, rewards/points, gifts, memberships, tips, moderation, guests, announcements, raid/handoff and event controls.
- Resilience: reconnect, ingest interruption, provider outage, stale status, worker retry, duplicate webhook and session recovery. Do not create a second session on retry.
- End: authorized stop, provider-confirmed end, recording finalisation, processing/QC, VOD availability, clip lineage, analytics finalisation, ledger/settlement reconciliation and notifications.
- Mobile/IRL: camera/mic permissions, front/rear camera, screen share where supported, quality/bitrate/resolution/frame-rate controls within device/provider capability, preview, chat reply, moderation, stats, torch/stabilisation where supported, background/lock behavior and safe end/reconnect.
- Desktop broadcasting: standard encoder workflows and documented compatibility. Do not claim compatibility without test evidence.
- Multistream/external destinations are optional configured capabilities, not hardcoded platform integrations.

**Same-session access conversion (mandatory DeGame differentiator):** an active broadcast can transition among public/free, membership-only, ticketed, premium, private/invite-only or other approved access policies without stopping/restarting the canonical session. The policy change is versioned, server-authorised and effective at a well-defined boundary. Existing viewers, new joiners, purchased entitlements, refunds/revocations, guests, cached playback tokens and active playback sessions must follow explicit policy rules. Re-evaluate authorization server-side; never trust a client flag. No stream/session ID, ingest key, recording or chat history is duplicated by a mode change. The creator sees a clear preview/confirmation of consequences before switching.

Acceptance: real ingest and playback; verified state transitions; session ID remains identical during access changes; unauthorized viewers are denied; entitled viewers continue according to policy; access tokens expire/revalidate; no stream restart; full audit trail and race/idempotency tests.

### 3.5 Community, chat and recognition
- Real-time channel chat with identity, timestamps, badges, emotes, mentions, supported replies/threads, pinned messages and system announcements.
- Channel-scoped roles: owner, admin/manager, moderator, VIP/special community role, subscriber/member and viewer. Roles are capabilities, not decorative labels.
- Modes: slow, followers-only, members/subscribers-only, emote-only, restricted/approved users and account-age restrictions where policy permits.
- Moderation: delete message, timeout, ban/unban, block, purge, banned terms, spam/rate limiting, suspicious link handling, AutoMod-style risk scoring/hold-for-review, moderator queue, reports, escalation and appeals.
- Moderator dashboard: live chat queue, user context limited to permitted data, quick actions, audit trail, handoff and creator escalation.
- Recognition: badges for verified/trusted, founding/OG, VIP, moderator, member/subscriber, event attendee, supporter and earned milestones. Award criteria and expiry must be explicit and server controlled.
- Loyalty/points: earned through configured eligible engagement; creator-defined rewards; balances and redemptions are auditable and non-cash unless a separately approved financial product says otherwise.
- Polls and predictions: creator/moderator controlled, start/end, options, eligibility, result settlement, anti-abuse and audit. Points used for predictions are non-cash and must not become gambling or cash-equivalent by implication.
- Community milestones/hype events: configurable thresholds, countdown, eligible support actions, rewards and anti-fraud. Do not copy brand-specific naming/trademarks.
- Raids/handoffs: creator-authorised audience handoff with destination validation, consent/notice, rate limits and abuse prevention.
- Shared chat/collaboration: merge display contexts without merging ownership, permissions, financial accounts or moderation accountability.

Acceptance: message delivery/reconnect/order/rate limits, moderation positive and denied roles, spam/abuse handling, audit, report lifecycle, points accounting and prediction settlement are tested with real persistence and realtime delivery.

### 3.6 Collaboration and multi-creator experiences
- Invite guest/creator with scoped role, consent, expiry and revocation.
- Host/guest permissions, backstage/waiting room, preview, mic/camera controls, layout/split-screen, participant status, moderator handoff and remove participant.
- Multi-creator broadcast and shared audience/chat experiences without conflating creator identities or payout ownership.
- Event-based multiview with participant invitations, event host, participant ordering, announcements, CTA, shared event page and supported concurrent streams. Web/mobile limits are capability-configured and tested; never claim a universal count.
- Cross-channel raids/handoffs and collaboration attribution.
- Consent, recording notice, rights and safety policies for all participants.
- Failure handling when a participant disconnects, withdraws consent, is suspended or loses entitlement.

Acceptance: invited user can join only with valid permission; host can remove/revoke; participant disconnect/reconnect does not corrupt the canonical event/session; audience can watch permitted streams; per-creator financial and moderation attribution remains correct.

### 3.7 Monetisation and creator economics
Implement as one coherent commercial system using canonical checkout, payment adapters, ticket/entitlement, wallet, immutable ledger, settlement and payout contracts:
- Recurring memberships/subscriptions with tier benefits, renewal, cancellation, grace period, failed payment, upgrade/downgrade and refund rules.
- Gift memberships with recipient eligibility, delivery, expiry and non-duplicate fulfilment.
- Direct tips/support with transparent fees, currency, receipt and refund/dispute treatment.
- Interactive gifts/virtual goods with configurable catalogue, preview/effect, purchase, activation, inventory/limits, leaderboards and creator attribution. Purchased currency, earned points and promotional rewards must remain distinct.
- Paid live access, ticketed events, premium/private access and paid VOD; use the one canonical ticket/pass/entitlement everywhere.
- Advertising: consent/eligibility, inventory, placement, frequency caps, ad-free membership rules, measurement, revenue share and creator reporting. No ad integration or revenue claim without provider and policy certification.
- Sponsorships/brand campaigns, affiliate links and creator offerings where approved; disclosures and settlement.
- Bounties/challenges: defined sponsor, eligibility, deliverables, verification, deadline, review, reward and dispute/appeal. No fabricated funded rewards.
- Creator incentives/programmes with transparent eligibility, rates, activity criteria, caps, audit and versioned terms. No copying competitor programme names or promising a 95/5 or other split without an approved DeGame fee schedule.
- Earnings centre: gross, fees, taxes where applicable, refunds, chargebacks, reserves/holds, net, pending, available, paid and payout history; currency-separated.
- Financial statements, downloadable records, reconciliation and support/dispute paths.

All money movement must be server-side, idempotent, provider-confirmed, auditable and reconciled. One canonical wallet/ledger/settlement/payout engine. No provider webhook directly mutates withdrawable balance without verified posting. Corrections use compensating entries. Prices, fees, FX and eligibility are recalculated server-side.

Acceptance: complete viewer purchase/support → verified transaction → entitlement/benefit → creator ledger → earnings view → payout eligibility → provider settlement → statement; plus failure, duplicate, refund, reversal, dispute and reconciliation-zero tests.

### 3.8 Content lifecycle: live to durable media
- Recordings/VODs with visibility, retention, rights, processing, captions, thumbnails, playback, expiry and deletion policies.
- Clip capture from live/VOD with creator and viewer permissions, moderation, source-time lineage, attribution and share controls.
- Clip editing/cropping, portrait/vertical variants, title/caption/thumbnail, trim, aspect ratio and preview.
- Highlights, recap collections, creator stories/updates and posts where consistent with existing content model.
- Reuse the canonical media library, ingestion, transcoding, storage, CDN, rights/QC and catalogue.
- Publishing lifecycle: draft → review (where required) → publish/schedule → distribution/discovery → revise/unpublish/archive; version history and takedown.
- Cross-surface distribution within DeGame; external distribution only through explicitly configured adapters and platform permissions.
- Copyright/rights, territory, term, consent, music/audio restrictions, reporting, takedown and appeal.
- Content analytics: views, unique viewers, watch time, retention, completion, shares, clip conversion and discovery source with metric provenance.

Acceptance: broadcast creates real recording/VOD; clip points to source time and canonical media; published content appears on channel/discovery; access and rights policies apply; takedown removes/restricts distribution and preserves audit evidence.

### 3.9 Analytics and creator intelligence
- Stream metrics: peak/average concurrent, unique viewers, hours watched, duration, stream count, chatters/messages/rate, follows gained, audience retention and provider health.
- Audience: returning viewers, watch duration, cohort/retention, geography/language/device only where lawful and sufficiently aggregated, category and discovery source.
- Community: chat activity, participation, points/rewards, polls/predictions, membership and gift conversion.
- Content: VOD/clip performance, completion, watch-time, shares, source stream and content lifecycle.
- Commercial: subscriptions, gifts, tips, tickets, ads, campaigns, fees, refunds, reserves, payouts and net revenue.
- Creator intelligence: best times, growth trend, conversion funnel, performance comparison and actionable recommendations with evidence/provenance.
- Shareable media kit with creator-approved fields and freshness timestamp.
- Separate native DeGame metrics from imported/external platform metrics. Do not fabricate or silently combine them.

Acceptance: every displayed metric has definition, source, aggregation window, update delay, privacy threshold and provenance; reconciles to canonical records; no mock/placeholder figures.

### 3.10 Notifications and return loops
- Live-now, scheduled reminder/countdown, followed creator update, membership/gift receipt, event/ticket updates, collaboration invite, moderation/security and transaction notifications.
- Channel preferences, quiet hours, device/channel opt-ins, unsubscribe, deduplication, delivery retry and status.
- Notifications originate from domain events and a single orchestration service; they are not transaction truth.
- Respect muted/blocked creators, user preferences and legal consent.

Acceptance: event-driven notification delivered once or safely retried; preference/quiet-hour/unsubscribe enforced; in-app state and delivery logs reconcile.

### 3.11 Admin and platform operations
Extend the existing Admin/God Mode/CMS and provider control plane; do not build a separate operator app.
- Manage creators/channels, verification, restrictions, appeals, content, live sessions, event participants, reports, moderation escalations and safety incidents.
- Configure capability/feature flags, discovery shelves/categories/tags, policies, monetisation fee schedules, creator programmes, gift catalogue, ad policy and notification templates.
- Provider capability registry for ingest, video, storage, CDN, chat/realtime, email, push, payments, payouts, analytics and anti-abuse. Runtime-selectable adapters; secrets exclusively through the central Vault/secret references; no hardcoded provider or credential.
- Operational dashboards: stream health, processing queues, provider health, webhook lag, payment reconciliation, ledger variance, payout status, abuse queues and notification delivery.
- UUID search, resource CRUD, safe archive/restore, dependency-aware delete, bulk operations, audit and rollback.
- Role/tenant/object scope, step-up auth, reason capture, immutable audit, dual control for high-risk actions and recovery.
- Admin may configure approved capabilities but may not bypass entitlement, ledger, safety or rights invariants or execute arbitrary SQL/code.

Acceptance: real Admin action changes canonical service state, appears in audit, is reflected on relevant product surfaces, and is denied to unauthorised roles.

## 4. Screen and surface inventory
Map each item to an existing route before creating one. Preserve established five destinations (Home, Messages/Inbox, Create, Discover, You), the shared shell, Creator Studio, Pages and Admin.
1. Home/discovery landing.
2. Browse/category and search results.
3. Live discovery and recommended channels.
4. Following and followed-channel live/upcoming list.
5. Channel home/live/videos/clips/events/schedule/community/about.
6. Live player + chat (desktop/tablet/mobile layouts).
7. Clip capture/editor/share.
8. VOD/replay player and library.
9. Viewer profile, history, saved content and preferences.
10. Creator onboarding/application/status.
11. Creator channel editor and media library.
12. Creator dashboard/overview.
13. Live Control Room/pre-live readiness.
14. Live Control Room/in-session monitoring and quick actions.
15. Mobile Go Live/IRL studio.
16. Chat/moderation console.
17. Community points/rewards/polls/predictions.
18. Collaborator/backstage/guest control.
19. Event host workspace and participant/multiview page.
20. Content/VOD/clip publishing manager.
21. Monetisation/earnings/membership/gift/tip configuration.
22. Analytics/creator intelligence/media kit.
23. Notifications/preferences.
24. Admin live operations, safety/moderation and provider operations.
25. Existing event/ticket/checkout/My Seats/replay and wallet journeys remain integrated, not duplicated.

This inventory extends, rather than replaces, the existing 17-screen route audit and 82-route inventory. It is not permission to create 25 duplicate routes or screens.

## 5. Required end-to-end certification journeys
Each journey must include success, denial, invalid input, timeout, retry, duplicate submission, concurrency/race and recovery where relevant. Evidence must include exact commit SHA, source read-back, persisted DB state, API response, authorization proof, runtime/browser/device observation and ledger/audit reconciliation. No mock data counts.

- DG-TK-01 Visitor discovers and watches a public live stream; actual ingest/playback and truthful LIVE status.
- DG-TK-02 Viewer registers/verifies/signs in, follows a creator, persists notification preference and sees Following state.
- DG-TK-03 Viewer searches/browses categories, languages and clips; hidden/not-interested preference is enforced.
- DG-TK-04 Creator applies, is reviewed, receives capability on same identity, owns Page and enters Studio.
- DG-TK-05 Creator configures stream metadata, category, language, labels, schedule and moderation; preview/readiness is truthful.
- DG-TK-06 Creator starts broadcast through configured adapter; viewer watches real stream; session lifecycle and health are provider-confirmed.
- DG-TK-07 Viewer sends chat; realtime delivery/reconnect/order/rate limit and moderation are persisted and tested.
- DG-TK-08 Moderator deletes, times out, bans, unbans and escalates; non-moderator denied; audit complete.
- DG-TK-09 Auto moderation holds risky content; moderator resolves; false-positive/appeal and abuse paths are safe.
- DG-TK-10 Viewer earns/redeems points; reward inventory/eligibility and ledger of non-cash points reconcile.
- DG-TK-11 Creator runs poll/prediction/community milestone; settlement is deterministic and non-cash.
- DG-TK-12 Creator invites guest/collaborator; consent, join, removal, disconnect/reconnect and permissions work.
- DG-TK-13 Creator raids/hands off audience to another channel; destination and abuse policy enforced.
- DG-TK-14 Creator creates/schedules broadcast/event; countdown and reminder operate for any scheduled item under existing DeGame rule.
- DG-TK-15 Event organiser invites multiple creators; participant controls, announcements and multiview work on supported clients.
- DG-TK-16 Viewer purchases membership/subscription; payment confirmation, benefit and renewal/cancel/reversal work.
- DG-TK-17 Viewer gifts membership; eligible recipient receives one entitlement and creator attribution is correct.
- DG-TK-18 Viewer sends virtual gift/tip; catalogue, effect, payment, receipt, canonical ledger and creator earnings reconcile.
- DG-TK-19 Creator/organiser sells event ticket; guest/account claim and one canonical ticket/pass entitlement persist.
- DG-TK-20 Creator changes active broadcast access from free to ticketed/member/premium/private and back as policy permits; same session ID and ingest continue, entitlement revalidation is correct.
- DG-TK-21 Stream ends; recording processes into VOD; clip/highlight/recap lineage and public visibility are correct.
- DG-TK-22 Viewer creates clip; creator moderation/takedown, source lineage, vertical variant and share URL work.
- DG-TK-23 Creator reviews analytics and shareable media kit; metrics have provenance and reconcile to source.
- DG-TK-24 Creator reviews earnings and payout; holds, fees, refunds, chargebacks, settlement and statement reconcile.
- DG-TK-25 Viewer receives relevant live/event/transaction notifications; preferences, quiet hours and deduplication are enforced.
- DG-TK-26 Admin configures provider through registry/Vault; rotate/rollback/health/failover without rebuild; secrets never exposed.
- DG-TK-27 Admin manages channel/content/live incident and appeal; permission, step-up, reason and immutable audit work.
- DG-TK-28 Cross-device web/PWA/native continuity for account, Page, live playback, chat, entitlement, notifications and creator controls within supported capabilities.
- DG-TK-29 Discovery → clip → channel → live → follow/member → return visit funnel is measurable and privacy compliant.
- DG-TK-30 Full creator lifecycle from first setup through broadcast, collaboration, VOD/clip publishing, monetisation, analytics and next scheduled broadcast.

## 6. Non-functional and security requirements
- Typed versioned contracts; validate untrusted inputs at every boundary.
- Server-side authz, RBAC/RLS, tenant/object scope and creator/team permissions.
- Signed webhook verification, replay protection, idempotency and provider reconciliation.
- Secrets in central Vault only; safe rotation, versioning, rollback and redacted audit.
- Media rights, consent, retention, takedown and appeals.
- Realtime rate limits, anti-spam/anti-bot, abuse monitoring and moderator safety.
- Playback token expiry/revalidation and entitlement cache invalidation.
- Accessible controls, keyboard support, captions where available, reduced motion and readable responsive layouts.
- Low-bandwidth/mobile resilience, reconnect, retry and clear failure states.
- Observability for ingest, playback, chat, processing, payment, notification and provider health.
- Data minimisation, retention limits, export/portability and privacy controls.
- No hardcoded vendors, project IDs, URLs, secrets, fee splits, country assumptions or platform brand names in domain logic.

## 7. Competitive translation rules
Competitor mechanics are inspiration, not copied intellectual property, names, visual assets, code, proprietary algorithms or commercial promises. Use DeGame-native terminology, visual language and policies. The research figures (including competitor revenue splits, prices, programme eligibility and product limits) are reference observations only, not DeGame commitments. DeGame fees, eligibility, currencies, gift values, ads and payout rules require explicit Admin policy and legal/financial approval.

## 8. Definition of Done
A capability is complete only when its actual user journey is implemented across UI, API, domain service, persistence, server authorization, provider adapters, jobs/events, notifications, observability and supported clients; positive and negative tests pass; real runtime evidence exists; data/finance reconcile; docs and navigation map reflect verified reality; and ADR-017 T1–T5 + PostgreSQL evidence is recorded at the exact commit. A screen, source assertion, mock, build pass, CI badge or documentation entry alone is not completion.

**No feature may be marked complete because it is described here. No launch or deployment is authorised by this document.**
