# DeGame Historical Scope Gap Register — 2026-12-29

**Purpose:** Second-pass reconciliation of the founder's accumulated DeGame requirements against the new Founder Scope Reconciliation and the existing canonical product/architecture documents. This register prevents older accepted requirements from being lost merely because they were not repeated in the latest conversation.  
**Status:** CONTROL-DOCUMENT RECONCILIATION ONLY. No implementation or production mutation is claimed.

## 1. Source documents that remain binding

The 2026-12-29 founder scope is an overlay, not a replacement for these already-existing specifications. They must be read together at implementation start:

- `docs/product/MASTER_PRODUCT_SPEC.md` — canonical product definition, personas, navigation, Premiere Night, checkout, ticket/entitlement, onboarding/KYC/KYB, creation, live, Pages, discovery, monetisation, external integrations, AI governance, Admin, providers, privacy/security, notifications, mobile and acceptance.
- `docs/product/DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md` — exact route/screen baseline, 17-screen matrix, 22-journey summary, database/migration/provider/mobile inventory, historical blockers and stage order.
- `docs/product/FOUNDER_REQUIREMENTS_REGISTER_2026-12-18.md` — canonical founder constraints, Expo/mobile, Pages, badges, milestones, progression, referrals, data/migration and verification.
- `docs/product/DEGAME_17_SCREEN_REFERENCE_BENCHMARK.md` and `DEGAME_17_SCREEN_ROUTE_AUDIT.md` — screen-level UX and source/route acceptance.
- `docs/product/OBI_END_TO_END_CREATOR_CASE_STUDY.md` and `docs/obi22-tracker.md` — Obi journey and execution traceability; a discrepancy is recorded in section 3 below.
- `docs/product/ARCHITECTURE_DOMAIN_CONTRACTS.md`, `FRONTEND_BACKEND_BRIDGE.md`, `PROVIDER_FABRIC_CONTRACT.md`, `docs/architecture/DEGAME_UNIVERSAL_PROVIDER_FABRIC.md`, `GLOBAL_OWNERSHIP_AND_RUNTIME_CONTROL.md` — domain ownership, independent hosting, API bridge, provider/runtime governance and security.
- `docs/product/DESIGN_SYSTEM_PREMIERE_NIGHT.md` — existing design authority. New modular/bento direction must extend this, not replace its core experience principles.
- `docs/product/CREATION_FLOW_UNIFICATION.md` and `docs/architecture/ELORAE_CAPABILITY_RECONCILIATION.md` — shared creation and Elorae extraction boundaries.
- `docs/product/DEGAME_LIVE_PLATFORM_BUILD_SPEC.md`, `UNIFIED_LIVE_ENTERTAINMENT_CONTRACT.md`, `KICK_TWITCH_CAPABILITY_RECONCILIATION.md`, `LIVE_DESTINATION_PLATFORM_COVERAGE.md`, `SCHEDULED_EVENTS_PREORDERS_PRIVATE_SCREENINGS_AND_FAN_GIFTS.md` — live, simulcast, destination integrations, events, ticketing, private screenings, fan support, replay, playback and financial rules.
- `docs/product/DEGAME-ADS.md` and `docs/architecture/ADR-026-FIRST-PARTY-MEDIA-SOVEREIGNTY.md` — first-party ad business boundary and sovereign media architecture.
- `docs/architecture/ADR-019-HOSTING-PORTABILITY-AND-SUPABASE-IDENTITY.md`, `ADR-026`, `DEGAME-LIVE-3A-CONTRACT-RECONCILIATION.md`, `DEGAME-LIVE-3B-NATIVE-SFU.md`, `DEGAME-LIVE-MEDIA-PLANE.md` — accepted architecture and media lifecycle contracts.

Do not flatten these into a single newly invented schema. Read exact detailed requirements and reconcile conflicts against accepted ADRs and live source.

## 2. Explicit historical requirements that must remain in the implementation backlog

### A. Viewer-first entertainment and commerce
- Guest-first discovery and purchase: users can discover, buy/claim and access an event without mandatory registration before purchase; claim/merge into an account without duplicate ticket or entitlement.
- One canonical ticket/pass across email, event page, My Seats/wallet, PWA and native clients.
- Full ticket lifecycle: availability, capacity, seat selection/reservation, holds, checkout, payment pending/success/failure/late success/duplicate/reversal/refund/dispute, issuance, claim, transfer where allowed, revocation, entry, expiry, replay and recovery.
- Atomic reservation/seat confirmation and order-scoped release; server-owned guest seat holds; PII-free public occupancy; no false ticket issuance from frontend/provider redirects.
- Event formats include premieres, cinema/screenings, scheduled live events, private screenings, invite-only guest lists, recurring shows/faith/community programming, challenges/competitions, large-scale shows, artist performances/concerts/tours and eligible creator events.
- Pre-orders, early-bird pricing, sale windows, ticket tiers, same-day/in-progress purchase, private invitations, check-in, refunds, creator settlement holds and fan gifts/tips.
- Content and live playback must enforce rights, territory, age, device, concurrency, entitlement, expiry, revocation and replay windows.
- Signed playback authorisation, origin/edge validation, session leases, DRM where required, cache isolation, heartbeat and concurrency eviction are security boundaries, not just player UI.
- One canonical viewer room and My Seats experience must aggregate all eligible ticket/entitlement products rather than reading one ticket table only.

### B. Creator, business and growth infrastructure
- KYC/KYB and creator/business application, identity evidence, legal representative/beneficial-owner requirements where applicable, secure evidence storage/quarantine, reviewer workflow, appeals, status notifications and server-authorised capability grants.
- **Resolved Obi creator/Page distinction (2026-12-29):** Obi remains one viewer identity. Step 9 is the individual **Become a Creator** application; step 10 is creator identity verification/review and server-authorised Studio capability activation. Page creation is a later, separate action: create or claim the canonical Page, presented publicly as the creator's **Page/storefront**. Business/KYB verification applies separately when the Page represents a legal business or needs business/seller capabilities; seller/payout-beneficiary verification is separately evaluated when monetisation/payout requires it. Creator verification, Page ownership, KYB, seller approval and payout clearance must never be collapsed into one badge or status. No second creator account or parallel Page data model. The canonical case study and Master Product Spec now state this explicitly.
- Progressive onboarding: establish public viewer identity first; creator/business verification and sensitive payout/tax details only when necessary.
- Organization Pages: canonical ownership/claim/join, public storefront, shared content, events, team, roles, permissions, invitation, revocation and audit. Preserve roles and tenant boundaries.
- Badge ecosystem: Trust, Paid and Merit; registry, eligibility/qualification, admin lifecycle, public display and evidence.
- Four independent milestone tracks, virtual achievements and physical plaques (Bronze/Silver/Gold/Diamond), with fulfilment and audit.
- Creator → Affiliate → Partner progression, eligibility/tracker, reviewed fast-track applications and server-controlled entitlements.
- Referral/affiliate growth: fan/promoter links/codes, attribution, conversion analytics, ledger credit/reversal, fraud prevention and clear disclosure.
- Studio team operations, recurring content/events, collaborators, shared organisation operations and permission boundaries.
- Creator dashboard, wallet/earnings, refunds, reserves, statements, payout readiness and truthful financial source attribution.

### C. Live, distribution and community
- Native-first media sovereignty per ADR-026; DeGame Native SFU/ingest/signaling/transcoding/recording/playback/TURN/media control. Provider adapters remain optional secondary/failover destinations, not the default media engine.
- RTMP/RTMPS and supported modern browser/mobile ingest (e.g. WebRTC/WHIP) only where the deployed Native contract supports it; OBS compatibility, stream keys, credential rotation/revocation, test stream, network/device readiness, stream health and recovery.
- Simulcast to supported destinations with creator OAuth, scoped permissions, token revocation, destination eligibility, per-destination health, partial success, retry and truthful reporting. Never claim a destination is live unless provider-confirmed.
- Destination platform coverage includes Twitch, Kick, YouTube, TikTok, Meta, LinkedIn and X only where API, OAuth, legal/partner approval and current capability support are verified. Destination integrations do not replace DeGame's own canonical live stream.
- One live session lifecycle, provider-pinned active sessions, deterministic failover, durable idempotent emergency takedown, replay/VOD processing, clip derivatives and settlement.
- Live community: multi-guest/guest seats where enabled, chat, polls, reactions, reports, host/moderator DELETE/timeout controls, slow mode, access policies and moderation-safe participation.
- Fan Blast/creator announcements, reminders, notification preferences, email/push/in-app delivery, watch parties, check-in and audience continuity where specified.
- Music/artist performance is permitted only with rights cleared for the exact intended recording, composition, sync, performance, territory, platform and monetisation use. Music publishing and live shopping/physical product sales remain explicit out-of-scope boundaries unless a new approved scope changes them.

### D. Financial, ledger and provider correctness
- One canonical payment, wallet, immutable double-entry ledger, ticket, entitlement, payout and reconciliation foundation. Do not create parallel systems.
- Monetary values in exact integer minor units with explicit currency exponent; no floating point. Balance each journal entry per currency; explicit FX legs/clearing; immutable posted entries; reversals/adjustments instead of edits/deletes.
- Idempotency at business-action, payment-intent, webhook inbox and ledger levels; signed raw-body webhook verification; out-of-order events; reconciliation against provider statements.
- Multi-party revenue splits, collaborator agreements, deterministic minor-unit rounding, tier/regional price books, multi-currency collection, reserves, settlement holds and payout lifecycle.
- Payout dispatch must distinguish accepted/pending from settled; unknown provider outcomes require reconciliation before retry. No double payout.
- Float, escrow and creator advances are subject to legal/safeguarding approval, not assumed available.
- Platform ads include first-party advertiser identity/Advertiser Studio, campaigns, inventory, policy/creative review, budgets, decisioning, delivery, pacing, measurement, fraud, attribution and creator revenue statements. This is larger than simply inserting pre/mid-roll UI.
- Provider fabric covers payment/payout, video/CDN/storage, email/SMS/push, KYC/KYB, OAuth/destination, AI, analytics, DNS/certificates and infrastructure; central capability registry/router, health, quotas, cost, failover, webhook inbox, Admin Vault and replaceable adapters.
- Frontends/CMS and billing vendors cannot declare payment success, issue tickets, grant creator permissions or author financial truth. DeGame API owns business decisions and canonical records.
- Marketing/CMS, viewer, Studio and Admin can be independently hosted through a versioned API bridge, with strict CORS/auth/session and realtime/event contracts; preserve Supabase Auth identity.

### E. Platform-wide safety, privacy and operational controls
- Trust & Safety report coverage includes user/account, creator, organisation, content, comment, chat, live stream/room, ticket/listing, payout and payment dispute targets.
- Separate user reports from automated flags; rate limits, duplicate protection, target validation, evidence retention/deletion, reporter privacy, escalation, assignment, appeal history and immutable decisions.
- AI moderation provider approval, confidence thresholds, model/rule version, human override, false-positive handling, fail-safe behavior, policy/jurisdiction controls and evidence minimisation.
- Age assurance is not a DOB checkbox; apply legally appropriate privacy-minimising assurance and enforce at server/API/playback boundaries.
- KYC evidence malware quarantine, object access control, retention/deletion policy, cross-user denial and reviewer-only access.
- Tenant isolation, least privilege, RLS, explicit column grants, role separation, step-up confirmation for high-impact Admin actions, audit and break-glass controls.
- Privacy-safe telemetry, support/incident reporting, abuse/fraud/risk, observability, provider cost/quota monitoring, restore drills, rollback/kill switches and data portability.
- Notifications/support include email, SMS, push, in-app, preference/unsubscribe, retries, delivery audit and user-visible recovery; email provider is configurable and templates are managed in Admin rather than tied to provider.
- Public content/SEO ownership, analytics consent, data export and account deletion/privacy workflows.

### F. Native mobile and cross-device
- Expo / React Native iOS and Android path is a first-class product target, alongside responsive web and installable PWA.
- Audit existing Expo and legacy Flutter clients; choose and document canonical supported client strategy, migration/interoperability and deprecation plan. Do not create a competing mobile identity/data stack.
- Cross-device continuity: account, ticket/pass, playback, drafts, creator operations, notifications, settings and session recovery.
- Native-specific requirements: app links/deep links, push, media permissions, camera/mic, backgrounding, upload recovery, app install/update, device security and app-store readiness.
- PWA onboarding must explain install and native app pathway without misleading users about current availability.

### G. Quality and execution discipline
- Every slice requires independent T1–T5 and PostgreSQL verification per current ADR-017/approved current protocol; actual source and live schema read-back; authenticated positive and negative tests; runtime evidence; accessibility and visual checks where UI changes.
- Do not use external CI status as the sole acceptance authority. Preserve the repository's self-contained verification methods and the user's prohibition on mentioning external build environments as prerequisites.
- No fake data, placeholder UI, dead buttons, optimistic false success, client-authoritative state, fabricated metrics, or feature claims unsupported by real connected capabilities.
- Every action has loading, empty, validation, denied, error, retry, success and recovery states.
- No hardcoded providers, credentials, endpoints, model IDs, commissions, thresholds, branding or tenant IDs. Runtime configuration and Admin Vault must support safe replacement without rebuild for supported settings.
- Preserve the direct-to-main workflow and existing environment; no fresh clones, branches or PRs unless the existing environment is genuinely unavailable or explicitly requested.
- Do not rewrite/delete applied migrations; reconcile remote and repository history and use forward-only reviewed migrations.
- One live Supabase database remains authoritative. Do not create shadow DBs, duplicate tables or alternate identity/wallet/ledger/payment/entitlement systems.
- Do not claim feature complete from a route existing, component rendering, migration file existing, test being added, or a skipped test. Completion requires runtime evidence.

## 3. Critical canonical inconsistencies and unresolved decisions

1. **Obi J22 title/mapping discrepancy:** `docs/obi22-tracker.md` labels the heading `J22 — undefined`, but the section is not empty: its scope text covers shared auth/pass/playback/creator APIs, native OTA lifecycle, web/PWA/Expo UI, offline/network drop, expired session/pass, interrupted update/rollback and web/device E2E. Separately, `DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md` item 22 is the cross-device repeat of core viewer/creator journeys across web/PWA/native, including failure, recovery and denied-access cases. The likely overlap must be verified against the canonical Obi case study; do not assume these are identical or invent a new journey. Preserve the existing J22 scope and map it explicitly to inventory item 22 (or document the justified distinction) without renumbering J1–J21. This is a P0 documentation integrity blocker before Obi execution.
2. **Elorae definition:** `ELORAE_CAPABILITY_RECONCILIATION.md` describes extraction/reconciliation and states what is not certified, but the exact clean-room product definition and acceptance boundary still require an authoritative decision. Do not equate Elorae with the DeGame AI bubble or invent a standalone scope.
3. **Brand authority:** `DESIGN_SYSTEM_PREMIERE_NIGHT.md` says use Admin-configured `brand.primary` and existing dark cinema tokens. The new bento direction is an enhancement to this design system, not a competing palette or a replacement of Premiere Night principles.
4. **Navigation authority:** the newly proposed Home/Discover/Create/Inbox/You mobile bar must be reconciled with Master Product Spec's existing public navigation, unified authenticated shell and My Seats/Studio/Admin modes. Do not erase canonical My Seats, creator Studio or Admin entry points; make them discoverable within the proper shell.
5. **Music and commerce boundaries:** music publishing and live shopping/physical product sales are explicitly out of scope in the canonical Obi document. Artist performances/concerts are in scope only with rights cleared for the exact use. Preserve until founder explicitly changes the boundary.
6. **Ads maturity:** new ad-supported free content and Premium requirements extend the first-party DeGame Ads boundary. Advertiser Studio, campaign/inventory/policy/decisioning, creator contracts, attribution and measurement must not be omitted.
7. **Live feature claims:** destination integrations are conditional on platform APIs, OAuth scopes, developer approvals and verified capability. Distinguish DeGame Native broadcast from simulcast destinations and from a provider's acceptance.
8. **Trust & Safety target set:** the founder's first list omitted `payment_dispute` while the later expansion included it. This register adopts both `payout_request` and `payment_dispute` as target categories for reconciliation; confirm existing finance dispute workflow ownership so reports do not duplicate the canonical dispute system.
9. **18+ assurance:** a profile boolean or DOB confirmation is not age verification. The chosen assurance method, jurisdiction matrix, retention, appeals and legal review remain explicit design gates.
10. **Current implementation truth:** dated inventory and audit files contain historical statuses. Re-read current main and live DB before treating any historical pass, failure, provider state, route or migration fact as current.

## 4. Required source-recovery sequence before implementation

1. Read current `MASTER_PROMPT`, `CONTROL_INDEX`, `STATE`, `QUEUE`, `LEDGER`, `NAV_MAP`, current roadmap, product inventory and all linked detailed specifications.
2. Read all accepted ADRs, especially ADR-017, ADR-019 and ADR-026, plus current Native media stage docs and runtime wiring matrix.
3. Read the entire Obi case study, complete inventory's numbered 22 journeys and tracker; resolve J22 discrepancy with explicit provenance.
4. Read Elorae capability reconciliation and recover authoritative user-approved clean-room definition from repository/history.
5. Inventory current main source: routes, components, query keys, API contracts, Edge Functions, RPCs, tables, policies, migrations, provider registry/Vault, worker routes, mobile clients, tests and runtime configuration.
6. Read-only inspect live Supabase current migration history/schema/functions/grants/RLS/triggers and Cloudflare deployed topology; do not mutate during baseline.
7. Build one requirement-to-code/schema/route/API/provider/role/test/evidence matrix. Mark each item implemented/partial/missing/blocked/obsolete with exact source evidence and dependency.
8. Reconcile duplicate/contradictory requirements through ADR/control docs before implementation. Preserve all still-valid requirements in QUEUE.
9. Implement dependency-ordered vertical slices with one authoritative contract per domain and full regression after each relevant change.
10. Run complete multi-persona, cross-device, negative-security, financial, media, moderation and recovery E2E. Release only after all approved gates and sign-offs.

## 5. Acceptance dimensions that must not be lost

Each capability must be accepted across:
- Product behavior and user journey.
- Visual design and interaction states.
- Responsive layout and native parity.
- Identity, roles, tenant isolation and server authorization.
- Canonical schema/RPC/API/domain events.
- Provider configuration, health, failover and recovery.
- Audit, privacy, legal/policy and abuse prevention.
- Financial integrity and entitlement where applicable.
- Accessibility, performance, observability and operations.
- Tests, runtime evidence, rollback and documentation.

This register adds traceability and prevents scope loss. It does not assert that any listed capability exists or is production-ready.


## Founder clarification — superseding corrections (2026-12-29)

These explicit founder decisions supersede contradictory terminology or assumptions elsewhere in this register and product docs:

1. Use **Page** exclusively as product terminology. Do not use Channel/Channels in UI, navigation or product copy. Legacy technical objects named channels must be inspected and mapped; do not assume they are the canonical Page model or rename them without migration analysis.
2. Page authenticity is a requested grey LinkedIn-style indicator. Page owner requests it; KYB/company review and company payout-account approval are prerequisites. Active employees/team members of an approved Page may show verified workplace affiliation; revoked/inactive membership removes that affiliation state.
3. Creator is an integrated progressive capability of the existing viewer identity. It is not a disconnected verification product or second identity. Creator → Affiliate → Partner are capability/qualification levels. Page KYB and company payout approval are separate gates for ticket-selling/withdrawal.
4. DeGame is platform infrastructure, not the merchant/seller of goods or services. The relevant commerce capability is ticketing. The eligible Page/creator/organiser is seller of record, shown as **Sold by [verified legal name]**. No general goods/services marketplace. Legacy paid-VOD purchase scope conflicts with this ticketing-only commercial boundary and must be explicitly reconciled before implementation.
5. Badge groups are Trust (Identity Verified, Page Verified, Team Member Verified), Paid (DeGame Plus, Studio Pro), Merit (Partner, Top Creator, Top Organizer, Rising Star/earned recognition). Paid never implies Trust. One contextually selected badge beside names in chat/comments; full applicable set on profile/Page.
6. Independent milestone tracks: Audience, Tickets, Live, Watch; each Bronze/Silver/Gold/Diamond. Virtual plaques first, physical plaques only after review. Affiliate/referral applies to creator progression and fan/promoter ticket referrals; credit only after verified payment, reversed on refund/chargeback.

## Founder-approved Page destination architecture — 2026-12-29

DeGame's public creator/organisation destination is Page, not Channel. It combines the strongest YouTube public-media destination capabilities (video catalogue, Shorts, collections, community) with Twitch/Kick live capabilities (live player, chat, schedule, VODs, clips, follows and memberships), extended by films/series, podcasts, events and ticketing. Capability-aware Page sections are Home, Videos, Live, Events and About. Shorts, clips, podcasts, films/series, episodes, replays, collections, premieres and screenings are contextual content types, filters or collections, not compulsory fixed Page tabs. Page header includes identity/artwork, name/handle, description, relevant Trust indicator, Follow, eligible Membership and Share actions. Studio is the management environment.

Account is the canonical personal identity. Creator is a progressive capability attached to that same identity. Page is a separate public destination and organisation/permission boundary. Creator progression: Creator → Affiliate → Partner. Page creation is not creator approval, KYB, seller approval or payout clearance. Organisation Pages can exist without an individual Creator account.

Grey Page authenticity indicator is requested by the Page owner and requires KYB/company review plus approved company payout account. Verified workplace affiliation is available only to active members of a currently verified Page. Trust badges: Identity Verified, Page Verified, Team Member Verified. Paid: DeGame Plus, Studio Pro. Merit: Partner, Top Creator, Top Organizer, Rising Star/earned recognition. Paid never implies Trust. Chat/comments show one contextually selected badge; profile/Page shows the full applicable set. Audience, Tickets, Live and Watch milestones use Bronze/Silver/Gold/Diamond; virtual plaques first, physical plaques after review. Affiliate referral includes creators and fan/promoters; credit settles only after verified ticket payment and reverses on refund/chargeback.

DeGame is platform and ticketing infrastructure, not seller of goods/services. The creator/organiser/Page is seller of record, disclosed as “Sold by [verified legal name]”. Page ticket sales and withdrawals require KYB/company review and company payout-account approval. No general goods/services marketplace. Paid-VOD checkout conflicts with the ticketing-only boundary and remains unresolved; do not implement until explicitly reconciled.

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
