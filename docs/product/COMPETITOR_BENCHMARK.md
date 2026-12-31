# DeGame Competitor Benchmark and Differentiation Matrix

**Product:** DeGame  
**Domain:** `degame.tv`  
**Benchmark baseline:** 2026-12-15  
**Status:** Product target matrix, not a claim that current implementation has reached parity.

## 1. Benchmark objective

Use leading products as capability references while building a coherent DeGame experience. The goal is not to copy proprietary design, branding, ranking systems, APIs or commercial terms. We benchmark user outcomes and operational capabilities, then combine them with DeGame's own strengths.

Benchmark references:
- Netflix and comparable VOD/cinema services.
- Twitch.
- Kick.
- Spixie.
- YouTube Live and creator video ecosystems.

Benchmark scope must be refreshed periodically because competitor capabilities, policies, APIs and commercial models change.

## 2. Capability benchmark

| Capability | Netflix/VOD benchmark | Twitch benchmark | Kick benchmark | Spixie benchmark | DeGame target |
|---|---|---|---|---|---|
| Content discovery | Strong catalogue, search and recommendations | Live directory, categories and channels | Live discovery and creator channels | Event/title discovery | Unified discovery across films, series, live, events, replays, clips and channels |
| Live presence | Not its central product identity | Core live-now experience | Core live-now experience | Event-led live access | Curated Live Now rail, actual viewer metrics, clear live state and adaptive homepage |
| Premiere scheduling | Release calendar and title pages | Scheduled streams/events | Scheduled live programming | Ticketed event pages | Signature weekly premiere timeline, countdowns and event schedule |
| Playback | VOD playback continuity and quality | Live playback and VOD/replay | Live playback and VOD/replay | Paid event viewing | Unified secure player for live, premiere, replay and VOD |
| Guest purchase | Subscription/account-led model | Platform monetisation patterns | Platform monetisation patterns | Ticketed access patterns | Email → pay → ticket → enter; account optional before purchase |
| Ticket/pass | Not a ticket-first model | Not a universal event ticket model | Not a universal event ticket model | Event pass/ticket pattern | One canonical digital pass across email, My Seats, title page and mobile |
| Live creator tools | Not a creator broadcast control room | Creator live studio workflows | Creator live workflows | Event creator tooling | Browser, OBS/vMix, RTMP/RTMPS, WHIP/WebRTC, SRT and mobile as supported |
| Chat/community | Profiles and limited social features | Mature realtime chat and moderation | Live chat and community | Event interaction patterns | Unified live chat, moderation, polls, gifts, community and creator channels |
| Memberships | Subscription access model | Channel subscriptions and community perks | Creator subscription/monetisation patterns | Event-specific commercial models | Creator channel tiers, recurring memberships, gifted memberships and perks |
| Tips/gifts | Not the central model | Bits/tips and creator monetisation patterns | Creator monetisation patterns | Event contributions where offered | One gifting/tipping engine and canonical ledger, with tasteful overlays |
| Clips/highlights | Trailers and previews | Clips and highlights | Clips/highlights | Event content/promotional assets | Clip creation, discovery, sharing and replay linkage |
| Replays/VOD | Core catalogue lifecycle | Stream replay/VOD patterns | Stream replay/VOD patterns | Replay access windows | Automatic Live → Processing → Replay → VOD → Expired lifecycle and paid replay |
| Creator business | Not the primary focus | Creator monetisation and channel tools | Creator monetisation and channel tools | Event sales/creator tools | Creator + Business onboarding, KYC/KYB, rights, team, audience, commerce, payouts and analytics |
| Payments | Subscription billing | Platform-specific monetisation | Platform-specific monetisation | Ticket/event payment | Local and international payment adapters, guest checkout and event settlement |
| White-label / custom domains | Limited | Limited | Limited | Event microsite patterns | Creator/event microsites and approved custom domains inside consistent DeGame trust frame |
| External multistream | Not central | Integrations and external creator workflows | Integrations and external creator workflows | Not central | Capability-aware DeGame + external destinations with external metrics kept distinct |
| Admin controls | Platform operations | Creator moderation and platform operations | Creator/platform controls | Event administration | Mission Control across users, verification, media, commerce, providers, policies, domains and modules |

## 3. Competitor-specific lessons

### Netflix and VOD leaders
Benchmark:
- Strong catalogue organisation and search.
- Consistent playback and watch continuity.
- Clear artwork, metadata and title detail.
- Personalised discovery and useful recommendations.
- Reliable playback across devices.

DeGame adaptation:
- Keep catalogue quality and playback discipline.
- Add time-sensitive premieres, live states, ticket purchase and replay windows.
- Do not copy subscription-only assumptions; DeGame supports event tickets and multiple commercial models.

### Twitch
Benchmark:
- Live discovery and creator channels.
- Realtime chat and moderation.
- Creator broadcast control room.
- Clips, subscriptions, engagement and community culture.
- Operational stream telemetry and live status.

DeGame adaptation:
- Match relevant live creator and community workflows.
- Make cinema-style ticketing, premiere schedules, replay sales, guest access and creator business operations first-class.
- Build independent native live capabilities; external Twitch integration is optional.

### Kick
Benchmark:
- Creator-led live experience.
- Low-friction broadcasting and audience interaction.
- Channel monetisation and creator discovery patterns.

DeGame adaptation:
- Match the clarity and speed of live creator workflows while maintaining stronger integrated ticketed cinema, creator/business verification, financial reconciliation and configurable safety/operations.
- Do not reproduce another platform's policies or business model without an explicit decision.

### Spixie
Benchmark:
- Ticketed event discovery and purchase.
- Event microsites/storefronts.
- Guest access and event/replay purchase journey.
- Clear event access windows.

DeGame adaptation:
- Preserve and extend these patterns as native DeGame capabilities.
- Unify ticketing with live streaming, films, series, channels, creator monetisation, audience and analytics.
- Do not leave ticketing as a separate microsite product.

### YouTube Live / creator video ecosystems
Benchmark:
- Broad creator publishing and live distribution.
- Search/discovery, subscriptions/follows, replay and clips.
- External distribution and channel audience patterns.

DeGame adaptation:
- Unified channel, publishing, live, replay and clip experiences.
- Optional external integrations and multistreaming, with API limitations and metric provenance visible.

## 4. DeGame's own USP — non-negotiable differentiation

1. **The Premiere Night:** time and access are the interface; countdowns, live states, ticket actions and premiere calendar are signature elements.
2. **One ticket, everywhere:** one canonical ticket/pass across email, event page, dashboard and mobile.
3. **Guest-first commerce:** no forced registration before an eligible purchase.
4. **Live-to-cinema lifecycle:** one engine from scheduled event to live, recording, replay, paid VOD and expiry.
5. **Cinema + live + creator economy:** films, series, sports, concerts, broadcasts, clips, memberships, gifts and commerce in one product.
6. **Creator and Business OS:** verification, rights, Studio, teams, audience, storefronts, analytics, settlement and distribution.
7. **Local-first, globally capable payments:** configurable Paystack, Flutterwave, Stripe and mobile-money adapters, subject to provider availability and legal compliance.
8. **Creator-led microsites:** distinctive key art and brand colours within a consistent DeGame frame.
9. **Provider-agnostic ownership:** replaceable video, payment, KYC/KYB, email, storage, CDN and integration providers.
10. **God Mode:** runtime control over brand, providers, modules, fees, policies, curation and platform operations.
11. **Unified identity and application shell:** Watching, Studio and Admin are modes, not separate products.
12. **Transparent access and trust:** ticket validity, viewing window, device limits, territory, age and refund policy are visible before purchase.

## 5. Parity measurement

A capability is benchmarked only when it has:
- A defined user outcome and acceptance criteria.
- A complete DeGame-native or explicitly external integration path.
- Security and permissions.
- Failure/retry/abuse handling.
- Tests and operational evidence.
- A documented limitation where a competitor/provider capability is not available.

Suggested status labels:
- NOT IN SCOPE.
- TARGETED.
- EXISTING — NEEDS REVALIDATION.
- PARTIALLY IMPLEMENTED.
- IMPLEMENTED — NOT E2E VERIFIED.
- VERIFIED.
- EXTERNAL DEPENDENCY / CAPABILITY LIMITED.

Never use “Twitch parity”, “Kick parity”, “Netflix parity” or “Spixie parity” as a blanket claim. Report parity by capability and exact evidence.

## 6. Strategic guardrails

- DeGame's value proposition must remain recognisable even if Twitch/Kick/YouTube integrations are disconnected.
- External APIs and policy changes must not break DeGame-native ticketing, wallet, playback or creator identity.
- Do not make external metrics appear to be DeGame-native.
- Do not promise low-latency, DRM, SRT, multistream or payment capabilities until provider-specific tests pass.
- Sponsored/promoted placements must be labelled.
- Avoid gambling-like engagement mechanics unless explicitly reviewed and approved.
- Maintain a periodic benchmark review as part of product strategy and release planning.


## Expanded Kick and Twitch benchmark — 2026-12-25

The detailed, current capability extraction and DeGame-specific acceptance mapping now lives in [KICK_TWITCH_CAPABILITY_RECONCILIATION.md](./KICK_TWITCH_CAPABILITY_RECONCILIATION.md). That document supersedes any implication that this high-level benchmark alone is a complete integration specification. It covers channel/page anatomy, live discovery and schedules, creator control rooms, chat/moderation, VODs/clips, analytics, monetization patterns, OAuth/API/EventSub/webhooks, multistream boundaries and marketing/education surfaces. Treat all third-party capabilities as reference patterns subject to current API, policy, region, eligibility and terms checks; do not claim parity or copy competitor branding. Implementation remains governed by QUEUE.md and the T1–T5 + PG protocol.

## Expanded live capability parity — Twitch, Kick, YouTube Live and TikTok LIVE
**Founder direction:** 2026-12-31. This extends—not replaces—the earlier benchmark. It is a target matrix, not a claim of current parity.

### Capability families to match
- **Live creation and ingest:** creator dashboard start, supported browser/mobile capture and external encoders through capability adapters, preflight, stream-key lifecycle, health, reconnect and recovery.
- **Live control room:** preview, title/category/tags, audience/access mode, stream health, latency, bitrate, audio/video, moderation, destinations and incident controls.
- **Scheduling:** scheduled live/content, timezone-safe countdowns, reminders and creator-confirmed LIVE state; scheduled time alone never fabricates a live broadcast.
- **Discovery and channels:** live directory, categories, search, creator/channel pages, follows, notifications, permitted recommendations and labelled promoted placements.
- **Realtime interaction:** low-latency chat, reactions/emotes, pinned messages, policy-appropriate slow/follower/member modes, polls, Q&A, moderation queues, bans/timeouts, reports and reconnect recovery.
- **Guests and collaboration:** invited guests, co-host/multi-guest sessions, permissions, consent, safety controls and disconnect/rejoin.
- **Clips/highlights:** timestamped live/replay clipping, trim, title, rights/visibility, creator review, sharing and discovery.
- **Replay/VOD:** recording/ingest, processing, publishing, chapters where supported, clips, access windows, rights, retention, deletion and paid/free replay.
- **Monetisation:** tips, gifts, paid reactions where lawful, memberships/subscriptions, gifted memberships and perks, reconciled through DeGame's canonical wallet/immutable ledger.
- **Ticketed access:** DeGame differentiator—free/open live can transition to ticketed/gated during the same session without ending/restarting; existing eligible ticket/pass remains canonical; enforce entitlements server-side.
- **Analytics:** real viewers/concurrency/watch-time/retention/chat/engagement/revenue with provenance, time window, privacy and reconciliation; never fabricate.
- **Notifications:** follow/live/schedule/reminder/creator updates with preferences, deduplication and delivery evidence.
- **Mobile/IRL:** mobile camera/mic permissions, background/reconnect, vertical/landscape presentation, safe-area controls and device checks.
- **Safety/governance:** age/region/content policy, rights, reporting, moderation, appeals, trust/safety cases, incident controls and audit.
- **External distribution:** optional multistream/destination adapters with external metrics kept distinct and failure isolation; never depend on competitor APIs/accounts.

### Platform-specific benchmark lenses
- **Twitch:** channel/community culture, live directory, chat/moderation depth, creator control room, clips, channel subscriptions, discovery and optional integrations.
- **Kick:** low-friction creator live workflows, clear channel identity, creator monetisation and straightforward audience participation.
- **YouTube Live:** scheduled and instant live, discovery/search, live chat, replay/VOD continuity, clips, analytics, moderation and external encoder workflows.
- **TikTok LIVE:** vertical/mobile-first live, discovery/feed entry, creator/audience interaction, guest/co-host workflows, gifts/reactions, moderation and mobile production ergonomics. Native equivalents are first-class; third-party API/distribution remains optional and policy-bound.

### Parity scoring and evidence
For each capability × reference platform × DeGame client (web/PWA, Android, iOS, desktop), record status: NOT_SCOPED, PLANNED, IN_PROGRESS, IMPLEMENTED_T1, VERIFIED_E2E, PROVIDER_BLOCKED, POLICY_RESTRICTED or INTENTIONALLY_DIFFERENT. Evidence includes exact commit, tests, real journey, role/tenant denial tests, device matrix, provider/policy constraints and telemetry. Never use one aggregate percentage to conceal critical missing journeys.

### DeGame remains additive
Parity must not remove DeGame's event-first and creator-business value: one canonical ticket/pass, guest-first purchase, event/premiere/screening lifecycle, scheduled-item countdowns, ticketed live access, free-to-paid transition during an active broadcast, replay/VOD commerce, creator/business Pages, teams, wallet/ledger/settlement, first-party media and first-party Ads.


## Founder-approved Twitch × Kick product research expansion — 2026-12-31

The founder-supplied Twitch × Kick research is operationalised in [Twitch × Kick Complete Product Blueprint](./TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md) and [Twitch × Kick Implementation Control Overlay](../governance/TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md). The blueprint translates competitor patterns into DeGame-native acceptance requirements across discovery, channel identity, creator operations, live streaming, community, moderation, collaboration, monetisation, content lifecycle, analytics, mobile and Admin. Competitor commercial terms, product limits and proprietary naming are not DeGame commitments. Do not copy protected assets/algorithms or promise competitor revenue splits. This addition does not include new Bigo Live or YouTube research scope and does not remove any earlier benchmark or DeGame requirements.


## Twitch × Kick research completeness addendum — 2026-12-31

The second-pass DeGame capability translation is controlled by [Twitch × Kick Blueprint §9](./TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md#9-research-recheck--detailed-parity-items-and-previously-easy-to-miss-requirements-2026-12-31). Beyond headline parity, benchmark and implement sub-capabilities for discovery shelves/preferences; channel/Page editor and player controls; broadcast preflight, Stream Manager and mobile creator mode; chat safety/AutoMod-style hold queues; points/rewards, polls, predictions, collective support milestones, raids and recognition; guest collaboration, Shared Chat and multiview; virtual goods/gifts/gift memberships, creator programmes, bounties, ads/campaigns and payout statements; recording/VOD/clip/portrait/highlight/recap/story lifecycle; analytics provenance/media kit; and notification preference/delivery operations.

This is a capability benchmark, not a claim that every competitor feature is universally available or that DeGame must copy its implementation. Record native/provider-assisted/policy-blocked/intentional-difference status with exact evidence. Competitor prices, revenue shares, eligibility, programme names, exclusivity and client limits are research snapshots, never DeGame commercial commitments. DeGame's own brand, legal policy, provider-neutrality and canonical domain invariants remain controlling.


## Twitch × Kick final completeness control — 2026-12-31

The final cross-document audit is [Twitch × Kick Final Completeness Recheck](../governance/TWITCH_KICK_FINAL_RECHECK_2026-12-31.md). The legacy DG-LIVE-EXT-01–11 workstream is mapped into the single PRP-17A–N execution programme; it is not a second implementation queue. PRP-17L covers optional external OAuth/API/EventSub/relay integrations, PRP-17M covers truthful public marketing and creator education, and PRP-17N covers cross-cutting assurance. Use Page as DeGame's user-facing creator destination. Existing capability/security research and all prior DeGame requirements remain cumulative. This is not implementation or parity evidence.
