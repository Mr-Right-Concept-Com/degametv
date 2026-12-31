# DeGame Strategic Roadmap

**Product:** DeGame | **Domain:** `degame.tv`  
**Experience:** The Premiere Night  
**Ordering:** This roadmap defines strategic phases. Detailed execution order and current cursor are in `QUEUE.md`.  
**Status:** Target programme; current implementation and phase completion are NOT VERIFIED.

## Phase 0 — Repository, database, provider and delivery baseline
Audit current branch/commit, source, routes, UI, functions, schema, migrations, RLS/RBAC, jobs, provider adapters, Vault references, CI, tests, PRs, deployments, secrets exposure and product documentation. Reconcile the target specification against actual implementation. Record implemented, partial, broken, blocked, unverified and absent capabilities. Do not rebuild what works.

**Exit:** Evidence-backed current-state map, duplicate inventory, risk register, PR reconciliation, P0/P1 blockers and ordered queue with exact paths and acceptance criteria.

## Phase 1 — Canonical identity, onboarding, verification and application shell
Reconcile identity and role model; one Creator/Business application journey; canonical KYC/KYB case management; unified review queue; approval-gated Studio permissions; one Watching/Studio/Admin shell; runtime branding and feature gates.

**Exit:** E2E viewer registration, creator/business application, verification status, approval, permission grants and role-denial tests.

## Phase 2 — Catalogue, media assets, rights and publishing
Reconcile canonical catalogue/content/event models, media ingestion, storage, metadata, artwork, trailers, captions, QC, rights, territories and publishing. Implement guided Create foundations and public-page preview where dependencies allow.

**Exit:** Create/update/publish journeys for relevant content types with rights/QC/accessibility checks and persisted lifecycle.

## Phase 3 — Guest-first checkout, tickets and commerce access
Unify checkout orchestration while preserving specialised adapters; server-side pricing; email guest purchase; canonical ticket/pass; QR/secure link; account claim; My Seats; local currency/payment adapters; refunds/reversals; email retry; event settlement statement.

**Exit:** Guest and registered purchases, pending/failure/duplicate/reversal/refund and email failure paths; no false entitlement or ledger drift.

## Phase 4 — Premiere, schedule, lifecycle, playback and replay
Unified player experience with preserved route aliases; secure playback authorisation; time/territory/age/device/concurrency rules; scheduled sale/availability transitions; pre-show/live/processing/replay/VOD/expiry; automatic delisting and replay publication.

**Exit:** End-to-end ticketed premiere and replay lifecycle, including expiry, access denial and scheduler recovery.

## Phase 5 — Creator Studio and Business Control Room
One Create chooser and guided workflows for live, scheduled event, film, series/episode, clip and announcement; preview; AI assistance; readiness checklist; Page/storefront; team roles; audience/CRM; earnings, promotions and analytics surfaces.

**Exit:** Approved creator/business can create, schedule, publish and manage permitted content with working routes, persistence, permissions and tests.

## Phase 6 — Broadcasting and video execution fabric
Browser WebRTC/WHIP, professional OBS/vMix via supported RTMP/RTMPS/SRT, mobile broadcasting, ingest, stream keys, health, adaptive bitrate, low latency, recording, transcoding, packaging, CDN, failover, replay and observability through capability-based providers.

**Exit:** Real provider-backed broadcast and recording/replay tests; unsupported capabilities explicitly marked blocked.

## Phase 7 — Screening room, community and moderation
Pre-show lobby, live player/panel, realtime chat, moderators, safety tools, polls, gifts, announcements, reports, appeals, chat replay and post-live experience. Keep support chat distinct.

**Exit:** Multi-role viewer/moderator/creator journey with safety, abuse, permission and failure-path evidence.

## Phase 8 — Discovery, social graph and Pages
Live directory, premiere calendar, categories, search, follows, Following feed, creator and organisation Pages, recommendations, trending, clips/highlights, raids/shoutouts, notifications and promoted placement disclosure.

**Exit:** Discovery-to-follow-to-notification-to-watch journey with truthful metrics and privacy controls.

## Phase 9 — Creator monetisation and financial operations
Membership tiers, recurring billing, gifted memberships, perks, tips, gifts, purchased coins, promotional rewards, channel rewards, ads/sponsorship, wallet, immutable ledger, commissions, escrow, settlements, withdrawals, refunds and reconciliation.

**Exit:** End-to-end transaction and settlement tests across all commercial types with one financial source of truth.

## Phase 10 — External platform integrations and multistream
OAuth for Twitch, Kick, YouTube and future destinations; scope/refresh/revoke; capability-aware multistream; normalised permitted events; external metric provenance; retries and per-destination health.

**Exit:** Real sandbox/approved integration tests and explicit limitations per platform. DeGame-native features remain functional when disconnected.

## Phase 11 — Analytics, AI and recommendations
Creator/business analytics, event settlement reporting, platform metrics, AI-guided Create, moderation assistance, clip suggestions, discovery ranking, verification pre-checks and operational insights with governance and human review.

**Exit:** Metric provenance, permission, privacy, cost, safety and quality tests; AI cannot bypass approval/financial/security controls.

## Phase 12 — God Mode / Mission Control
Platform pulse, alerts, unified verification queue, searchable entity management, controlled impersonation, providers, Vault references, branding, modules, fees, policies, homepage curation, domains, analytics and audit.

**Exit:** Admin E2E for each privileged action, RBAC, step-up, audit, rollback and least-privilege checks.

## Phase 13 — Mobile, PWA and cross-device continuity
Mobile-first viewer experience, PWA installability, deep links, secure pass wallet, full-screen playback, swipe-up panels, push notifications, Flutter/native parity and shared API/entitlement contracts.

**Exit:** Cross-device ticket, identity, playback, notification and lifecycle journeys.

## Phase 14 — Full E2E, security, performance and production certification
Run complete acceptance suite, accessibility, load/soak, resilience, backup/restore, payment reconciliation, provider failure, webhook replay, privacy/security, legal/rights, operational runbooks, monitoring, cost review and release gates.

**Exit:** Exact-commit T1/T2 evidence, all P0/P1 resolved, real provider dependencies proven, incident/rollback readiness and explicit GO/NO-GO. No production certification by documentation alone.

## Cross-phase requirements

- Preserve DeGame USP and The Premiere Night design system.
- Benchmark relevant capabilities against Netflix/VOD, Twitch, Kick, Spixie and YouTube Live without copying proprietary systems.
- Reuse canonical domain systems; no duplicate wallet, ledger, tickets, identity, providers or lifecycle engines.
- Keep providers replaceable, credentials server-side and external services optional where possible.
- Record data migrations, legal/commercial dependencies and limitations.
- Every phase has acceptance criteria, tests and exact commit evidence.
- Phase completion does not imply production readiness unless release gates pass.

## Roadmap governance

Refine phases only after repository evidence. Preserve queue history and dependencies. Do not mark a phase complete because its documentation or UI exists. The detailed target and acceptance journeys live in `docs/product/MASTER_PRODUCT_SPEC.md`.

## Founder blueprint extension — Pages, reputation and creator growth (2026-12-16)

This extension elaborates Phases 1, 5, 8, 9 and 12; it does not replace their canonical domain boundaries.

1. Creator identity and application: one canonical Creator onboarding route; existing KYC/KYB, creator cases, studio accounts, team membership, Vault and audit controls remain authoritative.
2. Pages: first-class Page entity with owner, handle, logo, followers, Page storefront, Page team, legal seller identity, verification, separate Page wallet/settlement ownership and claim/merge/handle redirect governance. Page creation requires verified personal owner; commercial activity requires Page KYB and payout approval.
3. Page permissions: Owner, Producer, Live Operator, Accountant and Analyst capabilities. Reuse studio memberships/invitations when domain semantics match; do not add a duplicate seat system.
4. Badges: three separate trust, paid and merit classes. Paid subscription never implies verification. Registry, eligibility rules, expiry, revocation, grant/revoke and display are admin-configurable and auditable.
5. Milestones and plaques: creator, studio and organizer tracks with configurable audience, ticket sales/check-ins, live, watch and other eligible metrics; virtual achievement first, physical fulfilment only after fraud review and provider confirmation.
6. Creator levels and referral: Creator/Affiliate/Partner progression and referral affiliate earning are distinct systems. Eligibility and commission values are admin-configurable; earnings post only after verified payment and reverse on refund. Use the existing ledger.
7. 17-screen benchmark: map every desktop/mobile reference to an actual route, canonical data source, authorised action and acceptance test. Visual resemblance alone is not completion.

Implementation state: route consolidation and two contrast fixes are source-implemented; Pages, badge registry, milestone/plaque lifecycle, creator progression and referral system remain open. Exact-commit CI is not green; migration replay and protected test-environment blockers remain separately tracked in QUEUE.md and STATE.md.

## 2026-12-16 — Creator lifecycle verification increment

A small source-only verification increment adds Playwright assertions for the legacy `/apply-filmmaker` and `/filmmaker` redirects and unauthenticated `/studio` access (`7d021d9a300d4da04b19f2bf81ab1d5055afbb00`). These assertions are not yet executed by a confirmed workflow run. The next implementation increment is the full Creator/Studio permission matrix: route entitlement, owner/admin/member capability, action-level server authorization, approval state and denial/revocation tests. Page entity design remains dependent on mapping current Studio identity, membership, legal seller and ledger boundaries.


## 2026-12-16 — Creator/Studio security hardening update

The Studio team management Edge Function now uses a shared, tested permission policy. The Studio account owner alone can grant/revoke ADMIN or manage ADMIN invitations; ADMIN can manage ordinary member roles/invitations; non-admin members cannot mutate team membership; OWNER cannot be modified. Source commits: `a890a1125fa7fc23cf2e7da35d6d3509649abdf2`, `4b238758b5c4d3a660073744d94d975497e7ade6`, `be567ec5055fb7cc4799771cec53986a0eca82af`, `38112ae4e5683ff65c274293b67113c9f179fd49`, `bc4d08c772b606e4b4255a5db885b7c8391a093a`.

Verification: exact-commit CI reports lint, typecheck, production build, public browser tests (4/4), accessibility and Edge Function contract/type checks passing. Protected authenticated E2E remains unexecuted because CI OIDC bootstrap variables are not configured. Local database migration replay remains blocked by the guarded historical metadata migration; no production schema was changed.

Page modelling remains a separate additive design task: the live schema has no Page table; `channels` is not a substitute. Reuse existing Studio identity/memberships, creator verification, tenant boundaries and financial ledger without duplicating wallet/journal systems.


## Founder direction addendum — native product and operating constraints (2026-12-18)

The native roadmap is not merely a shell or preview deliverable. It must reach cross-device product parity using the canonical DeGame domains:

1. Viewer: discover live/upcoming/replay events, guest-first purchase, canonical pass wallet, secure playback, live access, account lifecycle and support.
2. Creator/Partner: onboarding, verification/approval, Studio/Page/partner capabilities, permissions, referrals, earnings and financial reversal.
3. Platform operations: remote push, deep links, DeGame-controlled OTA, signed update/rollback governance, app release configuration and observability.
4. Cross-device: same identity, tickets, entitlements, rights and financial truth across web/PWA and iOS/Android; no separate native backend or duplicate systems.

Workstreams may run concurrently where independent. The current mobile source has an interim web checkout handoff and local notification utilities; native checkout, remote push, secure playback/live, OTA and store/device acceptance remain explicit roadmap exits. The Founder Requirements Register is the canonical detail for these acceptance obligations.

## Unified live-entertainment programme addendum — 2026-12-18

Cross-cutting programme across existing phases, not a separate backend:
- **Discovery:** Live Now, upcoming premieres, replays, Page identity, microsites, countdown and lifecycle-aware CTA.
- **Commerce/access:** Free RSVP, PPV, Hybrid, tiers, guest purchase/claim, reservation, payment reconciliation, canonical pass, refunds/reversals.
- **Watch room:** one adaptive entitlement-aware player, lobby/gate, protected live/VOD, data-aware renditions, device/session and rights policy.
- **Studio/broadcast:** event builder, rights/QC/publishing gate, ingest, control deck, moderation, polls/tips/gifts/merch, gate switch and simulcast.
- **Post-show:** recording finalization, transcode/package/QC, replay entitlement/expiry, clips, analytics and ledger-backed settlement.
- **Native:** Expo shares identity/API/tickets/entitlements; native checkout, player, remote push, deep links, OTA and device/store acceptance are separate gates.

See the Unified Live Entertainment Contract. Example schema, Redis mechanics and split percentages are not adopted. Phase exits require ADR-017 T1–T5 + PG and external/device evidence as applicable.


## Cross-product acceptance spine — Obi

The founder-approved [Obi End-to-End Creator Case Study](../product/OBI_END_TO_END_CREATOR_CASE_STUDY.md) is the integrated acceptance journey across viewer-first identity, creator progression, content, live/IRL, VOD, events, community, monetisation, Pages/teams, finance and native continuity. It is not a new product phase that supersedes dependency order. Existing roadmap phases and queue items remain authoritative; Obi scenario coverage is attached to each relevant phase after the current baseline, mobile audit and A2 safety gates. Music publishing and live shopping/physical product sales are excluded from this scope.

## 2026-12-19 — Founder confirmation: 17-screen + Obi integrated target

All 17 supplied reference screens are required product surfaces; Obi's 22-step viewer-first creator case study is the cross-product acceptance spine. This is integrated scope across existing phases, not a new phase or permission to reorder dependencies. Deliver responsive visual fidelity and real E2E behavior over canonical DeGame services/data/authorization/persistence/provider adapters. Scope spans discovery/storefronts, commerce/passes/membership, live playback/community, content/event creation, broadcast/control room, creator/organisation/team/finance and Admin/verification/moderation. Add independent negative, security, accessibility, recovery and cross-device coverage. Design uses dark-charcoal foundation, configured `brand.primary`, red LIVE/critical semantics and restrained gold premium accents; M06/M07 are one implementation. Current baseline and ordered mobile/A2 gates remain prior to this programme.

## Phase 3 Live Media Programme — ADR-026 First-Party Media Sovereignty (2026-12-28)

DeGame Native is the primary media engine; all external media platforms remain optional secondary adapters.

- **3A Architecture & Contract Reconciliation:** complete and committed; ADR-026 and canonical session/stream mapping recorded.
- **3B Native Signaling & SFU:** core private vertical slice implemented; still in progress pending durable shared state, adaptive simulcast/congestion control, coturn, Admin Vault/capability wiring, device/OBS interop and multi-node verification.
- **3C Native Ingest:** browser/mobile WebRTC, WHIP, RTMP/RTMPS, reconnect and session-wide ingest revocation.
- **3D Native Transcoding, Recording & Playback:** live renditions, recording, replay, HLS/LL-HLS/WebRTC, signing, DRM and revocation.
- **3E Creator Broadcasting Studio:** preflight, preview, go-live, health, guests, moderation and replay controls.
- **3F Viewer Experience:** discovery/watch, chat, gifts, memberships, ticket gates and quality adaptation.
- **3G Multi-node & Geographic Distribution:** regional placement, capacity, node drain, resilience and load/soak.
- **3H Security, Moderation & Emergency Controls:** durable takedown, revocation, abuse controls, audit and incident drills.
- **3I Performance & Production Certification:** browser/device/OBS matrix, concurrency, bandwidth, SLOs, security, cost and explicit release approval.

No stage authorizes production DDL, media deployment or Public LIVE by itself. Paystack remains disabled, public live email routing remains disabled and live Supabase dxijsbbdtwtbwdaajiyn remains authoritative.


## Founder programme extension — 2026-12-29

The consolidated [Founder Scope Reconciliation](../product/FOUNDER_SCOPE_RECONCILIATION_2026-12-29.md) extends the existing phases; it does not replace their dependency order or acceptance rules. Cross-cutting outcomes now explicitly include: global DeGame brand system; modular/bento responsive UI/UX across every public/auth/viewer/creator/Studio/Live/organisation/Admin surface; Home/Discover/Create/Inbox/You mobile navigation; universal creation and persistent content identity/derivative lineage; Twitch/Kick-class viewer and broadcaster live experiences on DeGame Native; hybrid open-to-ticketed live transition; distinct ads, Premium, creator memberships, gifts, tips and ticket entitlements; and platform-wide Trust & Safety with unified reports/review/appeals, moderation rules, provider-agnostic AI moderation and age assurance.

Obi's canonical 22-step journey remains a parallel acceptance spine, without renumbering or alteration. Elorae AI remains a parallel clean-room workstream whose authoritative definition must be recovered before implementation. Each capability is implemented as a vertical slice against existing canonical contracts and independently verified under ADR-017. No programme item changes the current NO-GO, Paystack-disabled, public-live-email-disabled or production approval gates.


## Historical requirements and dependency reconciliation — 2026-12-29
The programme must also preserve all requirements in `../product/HISTORICAL_SCOPE_GAP_REGISTER_2026-12-29.md` and the detailed canonical specifications. Explicitly include: guest-first ticket checkout and account claim; seat reservation/holds and atomic order release; private screenings/preorders/early-bird/check-in/refunds; protected playback leases/DRM/territory/device/concurrency; KYC/KYB and evidence quarantine; Organization Pages, team roles, badges, four milestone tracks/plaques, Creator→Affiliate→Partner and referral attribution; destination OAuth/simulcast and truthful per-destination health; multi-currency immutable double-entry accounting, split agreements, reserves and payout reconciliation; first-party Advertiser Studio and measurement; Expo/native clients and cross-device continuity; notifications/support/privacy/SEO/consent; API bridge and independent hosting; provider health/cost/failover and restore/rollback operations.

Before Obi execution reconcile J22: tracker heading is undefined but its body contains auth/pass/playback/native OTA and cross-device recovery scope; inventory item 22 is cross-device journey repetition. Map to the canonical case study without inventing/renumbering. Preserve explicit scope boundaries: music publishing and live shopping/physical product sales remain excluded unless re-approved; artist performances require exact-use rights clearance. Bento design extends Premiere Night. Mobile navigation must retain access to My Seats, Studio and Admin.

## Founder-approved Page / Creator / ticketing architecture — 2026-12-29

Page is DeGame's sole user-facing term for the public creator/organisation destination, equivalent in role to YouTube/Twitch/Kick channels but broader. Do not use Channel in UI, navigation, onboarding, marketing, routes or product documentation. Legacy technical database/API identifiers may remain only for compatibility until reviewed; do not blindly rename schema or create a parallel Channel model.

A Page combines video catalogue, Shorts, collections, community, livestream player/chat/schedule/VOD/clips, follows and memberships, plus films/series, podcasts, events and ticketing. Capability-aware public sections: Home, Videos, Shorts, Live, Films & Series, Podcasts, Events, About. The Page header carries avatar/logo, cover, name, handle, description, applicable Trust indicator, Follow, eligible Membership and Share actions. Studio manages Page operations; Page is not a second personal account.

Keep three concepts distinct: Account is the person's canonical identity; Creator is a progressive capability attached to that same identity; Page is a distinct public destination and organisation/permission boundary. Creator progression is Creator → Affiliate → Partner. Page creation does not approve creator capability, KYB, seller status or payout eligibility. Organisation Pages can exist independently of an individual creator account.

Page authenticity: owner-requested grey LinkedIn-style indicator, gated by KYB/company review and approval of the Page's company payout account. It indicates reviewed organisational authenticity; it is not paid and is not inherited from an individual's creator approval. Team-member workplace affiliation is available only while the person actively belongs to a currently verified Page. Trust badges: Identity Verified, Page Verified, Team Member Verified. Paid: DeGame Plus, Studio Pro. Merit: Partner, Top Creator, Top Organizer, Rising Star/earned recognition. Paid never implies Trust. Show one contextually selected badge beside a name in chat/comments; show the full applicable set on profile/Page.

Milestones: Audience, Tickets, Live and Watch; each Bronze/Silver/Gold/Diamond. Award virtual plaques first; physical plaques follow eligibility review and fulfilment. Affiliate/referral capability applies to creators and fan/promoter ticket referrals. Attribution is server-authoritative; credit settles only after verified payment and reverses on refund/chargeback.

Commercial boundary: DeGame is platform and ticketing infrastructure, not seller of goods/services. Do not create a general goods/services marketplace or make DeGame merchant of record. The creator/organiser/Page is seller of record; ticket detail, checkout and receipt identify “Sold by [verified legal name]”. A Page cannot sell tickets or withdraw until KYB/company review and its company payout account are approved. Legacy paid-VOD purchase language conflicts with the ticketing-only commercial boundary: keep unresolved and do not implement paid digital-content checkout until founder explicitly reconciles it.

## FOUNDER CORRECTION — Unified Page, content classification and paid screenings (2026-12-29)

This founder correction supersedes conflicting earlier wording in this file, including the earlier statement that paid-VOD was unresolved or excluded. The approved model is:

**One Page system, differentiated by category.** A viewer uses their existing personal account. They apply for Creator capability; individual Creator approval and KYC precede eligibility to create a Creator Page. On approval, they can create/manage the Page using the same viewer account through the account's Page/profile switcher and Studio. No second login or creator identity. Page is the one public destination system; Page category/type distinguishes Public Figure, Individual Creator, Company/Studio, Event Organizer, Church/NGO, School and other approved categories. Category controls applicable fields, capabilities, trust checks and Page presentation; it must not create separate Page products or siloed content systems. Organisation Pages have owner/team RBAC and separate KYB/company payout records. A Creator's personal KYC does not substitute for Page KYB where the Page is a legal organisation or business.

**Content is unified, not boxed into Film/Series silos.** Film, series, episode, short, clip, livestream, replay, podcast, premiere/screening and other supported formats are content types/metadata, not mandatory top-level Page destinations or separate product silos. A single Create/Studio publishing flow captures content format, category, genre/topic, audience, language, rights, metadata, availability, access model and monetisation as context-aware labels/tags. The same content can be surfaced in Page Home, Videos, Live, Discover, search, collections or event/premiere contexts according to its metadata and availability. “Films & Series” may be a contextual collection/filter when relevant, never a restrictive content silo or mandatory Page tab. Creators can upload a video for a scheduled ticketed screening/premiere, publish free or eligible paid VOD, and convert an eligible completed livestream recording into replay/VOD with its own access/ticket configuration. These are first-class supported creator workflows, inspired by dedicated online screening/premiere platforms; they are not excluded by the platform-not-merchant boundary.

**Creator ticketing and paid content:** An approved, individually KYC-cleared Creator can create and manage a Page using the same viewer account. That creator may sell tickets on their Page for eligible screenings, premieres and events after the relevant seller/payout onboarding is approved. For an individual creator, KYC and personal payout verification are required; for a business/organisation Page, KYB, ownership/authority review and the Page's company payout account are required. Eligibility must be enforced per seller/payee and transaction, not inferred merely from Page creation or a badge. A creator can configure paid VOD/replay and paid premiere/screening access through the platform's ticketing/entitlement system. DeGame provides platform infrastructure; the creator/organiser is the seller of record, and ticket/paid-screening checkout and receipts disclose “Sold by [verified legal name]”. No general physical goods/services marketplace is introduced. Payment provider success alone never grants access; server-verified settlement creates the entitlement, with refunds/chargebacks and revocations handled by the canonical ledger.

**Page identity and badge rules remain:** grey Page authenticity indicator is requested by Page owner and requires the relevant KYB/company review and approved company payout account; active team members may display workplace affiliation only while membership of a currently verified Page remains active. Trust, Paid and Merit badges remain distinct; paid status never grants Trust. One contextually selected badge beside a name in chat/comments; full applicable set on profile/Page. Creator KYC identity verification is a separate Trust state from organisation Page authenticity. Milestones remain Audience, Tickets, Live and Watch with Bronze/Silver/Gold/Diamond; virtual plaques first, physical plaques after review. Affiliate progression and fan/promoter referral rewards apply to eligible paid ticket/screening sales; settle only after verified payment and reverse on refund/chargeback.

**Page UX and navigation:** retain one public Page shell with category-aware presentation and content-aware surfaces. Core destinations can include Home, Videos, Live, Events and About; other groupings such as Shorts, podcasts, films/series, replays, collections or premieres are shown contextually based on actual content and Page capabilities. Do not force Film/Series into fixed top-level Page tabs. Preserve global Home, Discover, Create, Inbox, You; My Seats, Studio and Admin remain contextual destinations. Studio's unified Create flow supports upload/publish, short/clip, film/series/episode metadata, live, schedule/broadcast, replay/VOD, podcast and event/screening/premiere.

**Implementation/reconciliation requirements:** update Master Product Spec, Obi journeys and all control docs to this correction. Audit old paid-VOD exclusion language and supersede it; do not leave contradictory acceptance criteria. Reconcile personal Creator KYC/payout and organisation Page KYB/company payout as distinct seller profiles. Add E2E for creator approval → same-account Page creation → content classification/tagging → free/paid upload → scheduled paid screening → live broadcast → recording/replay → paid VOD → ticket purchase/entitlement/refund → seller-of-record display → payout eligibility. This is a product-scope decision only; it does not authorize production schema/payment/credential changes or deployment.


## FOUNDER CORRECTION — Universal scheduled countdown and Event-to-Live transition (2026-12-29)

This rule is founder-approved and applies across product, UX, domain contracts, implementation planning and acceptance. It supplements the unified Page/content/ticketing decisions above and supersedes any narrower wording that limits countdowns to formal Events.

### Universal scheduling and countdown
- Any item with a meaningful scheduled start time may display a countdown. This is a general scheduling capability, not an Event-only feature.
- Eligible scheduled items include formal Events, scheduled livestreams, premieres/screenings, content releases, broadcasts, podcast sessions and other scheduled activities. The item retains its own domain type; a countdown does not convert it into an Event.
- Countdown display and transitions use the canonical scheduled timestamp and configured timezone, with explicit timezone presentation, DST-safe handling, server-authoritative time and resilient refresh/recovery. Do not derive authoritative state solely from a client clock.
- Scheduled items expose lifecycle-aware actions such as Notify Me, View Details, Get Ticket, Add to Calendar or Enter, according to item type, availability and entitlement.

### Event-to-Live lifecycle
- A DeGame Event may move from scheduled/upcoming to ready/pre-live and then Live when its authorised creator/organiser starts the broadcast on the event day/time. Reaching the scheduled time alone must not fabricate a live stream or automatically grant access.
- The creator/organiser uses the live control room to start, monitor and end the broadcast. The Event page transitions into the live experience while preserving its event identity, schedule, ticket tiers, audience context and canonical URL.
- A viewer holding a valid ticket/pass whose product terms include live access uses that same ticket entitlement to enter/watch the live session. Validate entitlement server-side against settlement, ticket status, event/live-session association, validity window, territory/age/device/concurrency policy and any revocation/refund/chargeback state. A client-side ticket display or payment-provider success response is never sufficient.
- Distinguish ticket products and entitlements explicitly: live-entry access, in-person/other event access where applicable, replay/VOD access, and any bundled access. Do not assume every Event ticket includes every access mode.
- Handle scheduled start without broadcast, late start, postponement, cancellation, stream failure/reconnect, early end and rescheduling. Notify ticket holders using preferences and policy; never silently mark a non-started event as Live.
- When recording is available, the completed live session may enter processing and become replay/VOD according to the creator's configured rights, availability window and access model. Replay/VOD access is separately evaluated; it may be included in a ticket or sold separately only where the offer explicitly says so.

### Canonical journey and acceptance
Announcement/schedule → universal countdown → registration/ticket sale → event-day readiness → authorised creator/organiser starts live → Event page becomes the live destination → server-verified live-ticket entitlement grants entry → broadcast ends → recording processes → replay/VOD becomes available under its configured entitlement → expiry/refund/revocation reconciles correctly.

Acceptance must cover: countdowns on both Event and non-Event scheduled items; timezone/DST and client-clock skew; ticket purchase and guest/account retrieval; valid/invalid/refunded/charged-back tickets; live entry before/during/after the session; no-stream/late-start/postponed/cancelled/failed broadcast; duplicate start/end webhooks and retry/idempotency; replay readiness and separate/bundled VOD access; notification delivery/retry; and cross-device continuity. Server/domain state is authoritative. Do not mark implemented or verified from documentation, UI presence or build success alone.

This is a documentation/product-scope decision only. It does not authorise production schema changes, payment/provider activation, credential changes or deployment.

Roadmap sequencing: inventory existing scheduling/event/live/ticket/replay contracts first; reconcile before adding schema or services; implement universal countdown and Event-to-Live as one connected journey; verify server-side ticket entry and replay/VOD access including failure and recovery paths.


## FOUNDER BRAND DIRECTION — DeGame Brand System v1.0 (2026-12-29)

The founder supplied DeGame Brand Guidelines v1.0, logo pack, social-square pack and four landscape/portrait logo-intro videos, and explicitly approved platform-wide adoption on 2026-12-29. The source PDF retains its original Draft for Approval label. The canonical brand line is **Entertainment Without Boundaries.** DeGame is a Content & Entertainment Platform, not a filmmakers' platform. The promise is **Create. Share. Discover. Experience. Earn.**

### Visual identity
- Midnight Black `#080808`, Charcoal `#171717`, Pure White `#FFFFFF`, Soft Grey `#A1A1AA`, Marquee Gold `#FFB400`, Live Red `#ED1C18`.
- Gold is the primary action/highlight colour. Live Red is reserved for LIVE status, the logo dot outline and recording states; it is not a general primary action or brand fill.
- Poppins is the recommended display/body family. Use the supplied custom wordmark unchanged; never recreate it with a font.
- Use supplied wordmark on headers, supplied `de` mark for compact/icon surfaces. Never show both together in one lockup. No stretching, recolouring, rotation, cropping, shadow or redraw.
- Brand divisions use DeGame + one word (DeGame Live, Cinema, Studio, Discover, Community, Events, Business); no separate division logos.

### Whole-platform application
Branding applies to public pages, navigation, authentication, onboarding, viewer/creator dashboards, Creator Studio, Pages, Live, Events and scheduled countdowns, Cinema, Discover, ticketing/checkout, My Seats, wallet, Inbox, community, Admin/Admin Vault, email/notifications, SEO/Open Graph, error/loading/empty states, mobile and PWA/native experiences.

### Central configurable Brand System
The versioned `platform_branding_registry` is the single source of truth. Authorised platform administrators change platform name, tagline, logos (dark/light wordmark and mark), favicon, PWA icon, social image, primary/accent/live/background/surface/text/muted colours, display/body fonts, support identity and host metadata through Admin. Updates are capability-gated, version-checked and audited; supported runtime changes propagate without rebuilding. Tenant profiles inherit DeGame unless explicitly overridden. Asset URLs must resolve before publishing; URL fields do not upload files. DNS/TLS and provider routing remain separate controls.

### Source status and release boundary
- Official SVG wordmark/mark/favicon/app-icon assets are mirrored in `public/brand/`.
- Web CSS, Tailwind, runtime BrandingProvider, Admin Brand Profiles, PWA manifest and manifest endpoint have source updates to align with the supplied identity.
- Expo/native palette defaults have been aligned to the same core palette.
- Runtime database configuration, capability-backed admin CRUD, all-surface visual QA, native runtime loading, production deployment and installed-PWA refresh are not certified by these source commits. Reconcile the existing branding capability migration and live registry before claiming production readiness. Do not apply DDL or deploy as part of this documentation decision.
- The supplied PDF retains its original Draft for Approval label as source provenance; the founder explicitly approved adoption of v1.0 as DeGame's platform identity on 2026-12-29. Treat it as the current platform standard; subsequent changes require explicit founder approval.

Brand rollout sequencing: (1) preserve supplied masters and source docs; (2) finish central runtime/admin config contract; (3) map every app surface to tokens and supplied assets; (4) reconcile and rehearse capability migration against the actual live schema; (5) verify admin changes propagate without rebuild; (6) run web/PWA/native/email/media visual and accessibility QA; (7) deploy only to the approved Cloudflare platform after explicit release gate.


## Founder-approved platform brand rollout — 2026-12-29

Adopt Brand Guidelines v1.0 across the complete platform. Source defaults, runtime normalization and Admin preview are committed. Remaining work: save the new `platform.default` profile through authenticated Admin Brand Profiles (current public record is still legacy version 2), verify every runtime surface, perform the product-copy Channel→Page sweep while preserving technical legacy identifiers, and complete desktop/mobile/accessibility QA. No production brand registry write or deployment has been performed in this pass. Do not mark the rollout complete until runtime values and rendered surfaces are verified.


## Whole-platform production readiness overlay — 2026-12-31

The founder-approved [Production Readiness Programme](./PRODUCTION_READINESS_PROGRAM_2026-12-31.md) adds the dependency-ordered PRP-00–PRP-13 delivery track to the existing product roadmap and Obi vertical journey. It does not remove, reorder or replace previously accepted roadmap scope. The sequence is: baseline/safety reconciliation; Vault/API stabilization; Creator permissions/RBAC; Admin control plane; public/auth/account; universal assets; responsive/accessibility; viewer; creator/Page/org/Studio; Admin operations; Zod/forms/copy; live/ticketing/commerce/provider certification; PWA/native/desktop parity; independent release certification. All phases remain OPEN until evidence meets the programme's Definition of Done. Preserve ADR-026 Native-first media, provider neutrality, canonical domain models and existing safety gates.

## Strategic extension — live parity, bento product system and Admin CMS (2026-12-31)
Additive to the existing roadmap; no established milestone is removed.

1. **Live capability parity:** evidence-backed Twitch, Kick, YouTube Live and TikTok LIVE capability families across creation/ingest, creator studio, discovery, chat/moderation, collaboration, clips, replay/VOD, monetisation, analytics, notifications, mobile/IRL and safety—while retaining DeGame event/ticket/pass, guest checkout, same-session gating, replay commerce, creator business, wallet/ledger and first-party media/Ads.
2. **One premium design language:** evolve The Premiere Night into Monzo-inspired clarity plus responsive bento composition, rich content, deliberate typography, meaningful iconography and concise copy. Preserve DeGame's own brand and event-led experience.
3. **Admin as platform CMS/control plane:** target ≥90% routine content/configuration management through first-party no-code Admin workflows, including pages/blocks/templates, rich media, menus, taxonomy, metadata, campaigns, scheduling, preview/approval/publish, revisions/rollback, feature/runtime configuration, provider controls and UUID resource CRUD.
4. **Governed God Mode:** explicit time-bound elevation, step-up authentication, audit, dual control and recovery; never bypass domain, tenant, financial, legal or safety controls.

Delivery is tracked by PRP-14, PRP-15 and PRP-16 and queue items DEG-PRP-14A–16C. Completion requires exact-commit T1 and real T2 evidence.


## Phase 15 — Twitch × Kick complete live-entertainment capability programme (PRP-17)

This additive phase extends existing Phases 1–14 and PRP-00–PRP-16; it does not replace or reorder current dependency/safety gates. The detailed target is [Twitch × Kick Complete Product Blueprint](../product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md), the governance authority is [Twitch × Kick Implementation Control Overlay](./TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md), and the ordered work packages are in [PRP-17 Queue Addendum](./PRP-17_TWITCH_KICK_QUEUE_ADDENDUM.md).

Scope: viewer discovery/following/channel/watch; creator onboarding/Page/Studio; Live Control Room and same-session access conversion; chat/community/moderation/points/polls/predictions/raids; collaboration and event multiview; memberships/gifts/tips/ticketing/ads/campaigns/bounties on canonical finance; recording/VOD/clips/recaps; analytics; notifications; Admin operations and supported-client parity.

**Exit:** all DG-TK-01–30 journeys pass with real persisted state, server-side authorization, provider-confirmed live/media/payment behavior where applicable, canonical ledger/entitlement reconciliation, supported-device evidence and ADR-017 T1–T5 + PostgreSQL records. Documentation and UI presence alone do not close this phase. Bigo Live and YouTube research are explicitly outside this phase's new scope; all pre-existing DeGame scope remains.


## Final scope reconciliation — PRP-17L–N (2026-12-31)

The [Twitch × Kick Final Completeness Recheck](./TWITCH_KICK_FINAL_RECHECK_2026-12-31.md) resolves cross-document ownership gaps. PRP-17 is the single integrated programme; DG-LIVE-EXT-01–11 map into PRP-17A–N as cumulative traceability requirements, not a parallel programme. PRP-17L owns optional external platform integrations, PRP-17M public marketing/help/creator education, and PRP-17N cross-cutting privacy, accessibility, localisation, age/content assurance, rights, anti-fraud, legal/commercial, reliability and incident assurance. This does not alter phase dependencies, release gates or the OPEN / NOT IMPLEMENTED status.
