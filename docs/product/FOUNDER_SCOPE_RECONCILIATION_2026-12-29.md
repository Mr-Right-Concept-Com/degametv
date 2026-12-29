# Founder Scope Reconciliation — 2026-12-29

**Product:** DeGame  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Authority:** Founder-approved scope submitted in the 2026-12-29 conversation, reconciled with existing product specifications, ADR-026, the canonical Obi case study and the existing DeGame Native architecture.  
**Status:** SCOPE RECORDED — IMPLEMENTATION NOT VERIFIED. This document is not evidence that any feature, migration, provider, AI classifier, moderation action, UI, runtime or deployment is implemented.

## 1. Purpose and precedence

This document consolidates the newly confirmed platform-wide product, brand, UX and Trust & Safety requirements into the existing DeGame governance system. It extends, and does not replace, the Master Product Specification, Product Constitution, accepted ADRs, domain contracts, The Premiere Night design system, provider-fabric contracts, Obi case study or verification protocol. Existing canonical contracts and source/schema must be inspected before implementation. Where a proposal conflicts with an existing canonical entity, RPC, migration, lifecycle or security boundary, record the conflict and reconcile it through the ADR/control process rather than creating a duplicate system.

The product name is **DeGame**. “DeGameTV” is a technical/domain identifier, not the public brand. Positioning: **Unified Digital Entertainment Ecosystem**; infrastructure ambition: **Entertainment Creation, Distribution & Commerce Infrastructure**. Brand line: **DEGAME — Entertainment Without Boundaries.** This is a global product, with African innovation and market access as a competitive advantage, not a geographic limitation.

## 2. Brand and product identity

Deliver a complete coherent brand system across public marketing, authentication, onboarding, viewer product, creator workspaces, Live Control Room, Pages, organisations, Admin, email, notifications, PWA and supported native clients. Scope includes primary/secondary wordmarks, symbol, horizontal/stacked/light/dark/monochrome variants, app icon/favicon, motion/animation, video watermark, colour and typography tokens, iconography, imagery, tone of voice, social templates, event/premiere creative, press/partner materials and merchandise-ready assets.

The existing DeGame red/black/charcoal/white palette is a starting point to audit, not permission to scatter fixed values. Build one runtime-configurable Brand System with central tokens/assets and authorised Admin controls for supported brand, tenant and future white-label configuration. No duplicated hardcoded brand assets or rebuild requirement for supported runtime configuration changes.

## 3. Product architecture and navigation

One canonical Supabase Auth identity supports audience, creator, broadcaster, event host and organisation capabilities. Do not introduce AeeID, a parallel identity store or duplicate account model. Progressive onboarding collects only necessary identity/profile/preferences and intended experience; creator/business capabilities can be activated later through existing verification, approval and server-side grants.

Primary mobile navigation: **Home, Discover, Create (+), Inbox, You**. Create is the central adaptive action sheet and exposes only currently permitted workflows: upload, short, film/series/episode, live, scheduled broadcast, event, podcast and other supported formats. Desktop/tablet use responsive persistent application/workspace shells, not a forced mobile tab bar. Preserve MainLayout and StudioLayout continuity and avoid route flicker, hydration regressions, unnecessary remounts and loss of page state.

Audit and reconcile every public, auth, onboarding, viewer, Page, Creator, Studio, Live Control Room, organisation, cinema, event, inbox, Admin, settings, PWA and native route. Consolidate redundant or misleading routes and terminology only after dependency, deep-link, permissions and workflow checks. Do not delete a route merely because it is not in primary navigation. Every user-facing control must have a real authorised outcome and complete loading/empty/error/success/denied/retry states.

## 4. Design system and responsive UX

Use the existing **The Premiere Night** system as the identity foundation, enhanced by a Monzo-inspired modular/bento layout approach without copying Monzo branding. Establish semantic tokens, reusable responsive templates, strong hierarchy, readable typography, intentional whitespace, cinematic imagery, restrained red LIVE/critical states, accessible surfaces, purposeful motion and real product demonstrations. Verify small/large phones, tablet, laptop, desktop and large displays, portrait/landscape, safe areas, touch targets, keyboard/focus, reduced motion, screen readers and dense live/player/control-room layouts. No generic filmmaker-only language, fake buttons, blinking navigation, layout shifts or visual-only completion.

## 5. Universal creation, publishing and content identity

One adaptive creation engine supports video, shorts, films, series, episodes, trailers, music videos, podcasts, educational content, live broadcasts, events, sports/gaming and other supported entertainment formats. Tailor metadata and workflow by content type while reusing canonical media ingestion, rights, QC, catalogue, publishing, Page and entitlement services. Preserve draft-first publication and explicit preview/readiness checks.

Every content asset has a persistent identity and lineage. A live session may yield replay/VOD, clips, shorts and promotional derivatives linked to the original. Preserve ownership, rights, territory, age classification, moderation state, monetisation attribution and analytics across derivatives. Creator progression remains capability/qualification levels (Creator, Affiliate, Partner), not parallel identities. Organisations receive profiles, verification, team roles, shared catalogue, distribution, events, revenue and analytics using canonical organisation/team/RBAC contracts.

## 6. Live, Pages and Creator workspace

DeGame Live must compete credibly with Twitch and Kick while extending beyond them. Viewer scope includes adaptive playback, chat, follows, creator subscriptions and gifted subscriptions, gifts, tips, badges, clips, sharing, theatre/fullscreen, supported PiP, notifications, polls, appropriate predictions, loyalty, raids/handoffs, replay/VOD and chat access policies.

Broadcaster scope includes instant and scheduled live, title/category, preview, stream key lifecycle, OBS/RTMP/RTMPS/SRT where supported, browser/mobile WebRTC/WHIP, health, recording, markers, chat/moderation, audience metrics, clips, replay processing, ticket/access policies and recovery. Preserve ADR-026: **DeGame Native is the primary first-party media engine** (signaling, SFU, ingest, transcoding, recording, playback, TURN and media control); third-party media providers are optional secondary adapters. Do not substitute an external provider as the default or bypass the Native control-plane contracts.

Each creator has a persistent public Page with identity, banner, live status, about, featured content, videos, shorts, clips, schedule, followers/subscribers, community, memberships, events and supported customisation. Creator Studio is a persistent workspace for overview, content, live, clips, audience, community, monetisation, events, analytics, moderation and settings. Organisation workspaces add team and operational roles.

## 7. Commerce, monetisation and entitlement

Coordinate but keep distinct: platform advertising, DeGame Premium, creator subscriptions/memberships, gifts, tips, one-time tickets, sponsorships and other earnings. Reuse one canonical wallet/ledger/settlement foundation with separate product identities, accounting attribution, fee/commission, tax, refunds, disputes, chargebacks, receipts, eligibility, payout and audit semantics. Do not create a second wallet, ledger, payment, ticket or entitlement system.

Hybrid live access must allow a creator to convert the **same active live session** from open/free to ticketed/gated without ending/restarting the broadcast. Preserve stream identity and entitled viewers; enforce access for new viewers, handle grace periods and purchases, and prevent gated-content leakage. Explicitly ticketed content is excluded from ordinary platform-served ads unless a separate disclosed and permitted sponsorship arrangement is explicitly configured.

Eligible free/open content may enter the ad-supported path automatically, subject to rights, policy, consent, geography, inventory, frequency caps and creator controls. Do not promise revenue without eligible inventory/impressions. DeGame Premium provides the advertised ad-free/reduced-ad experience across supported eligible surfaces, with clear disclosure of exceptions. Paystack remains disabled; do not activate payments or move funds without the required approval.

## 8. Platform-wide Trust & Safety — unified reporting and manual review

Implement one platform-wide reporting engine, one Admin manual-review queue and one set of server-authorised actions. Coverage is not limited to creator uploads. Target types proposed by the founder:
`content`, `comment`, `chat_message`, `live_stream`, `live_room`, `user_account`, `creator_profile`, `organisation`, `ticket_listing`, `payout_request`, `payment_dispute`, `other`.

Reason taxonomy: `spam`, `nudity`, `violence`, `harassment`, `hate_speech`, `scam_fraud`, `copyright`, `impersonation`, `underage_safety`, `misinformation`, `other`. Status lifecycle: `open`, `in_review`, `action_taken`, `dismissed`, `appealed`. Priority: `low`, `normal`, `high`, `critical`.

Proposed canonical `platform_reports` fields: `id`, `target_type`, `target_id`, `reporter_id`, `reason`, `details`, `evidence_urls`, `status`, `priority`, `auto_flagged`, `assigned_to`, `reviewed_by`, `reviewed_at`, `resolution_note`, `created_at`, `updated_at`. Before adopting this exact schema, inspect existing `content_reports`, report/appeal/audit tables, enums, target FKs and RPCs. Prefer safe forward migration/reconciliation and compatibility views/aliases where required; do not blindly replace a table or lose historical reports. Polymorphic target references need server-side target existence/visibility validation and safe handling of deleted targets.

Authenticated users can submit reports through a server-authorised RPC. Enforce one open report per reporter/target, abuse/rate limits and safe evidence URL validation. Escalate based on distinct reporters/open reports (example threshold 3), not raw duplicate submissions. Underage safety, credible severe threats and high-confidence severe abuse route critical. Avoid exposing reporter identity or sensitive evidence to reported users.

Only authorised `super_admin` / `platform_admin` roles can see/manage the full queue. Users can see only their own reports and the appeal/status information they are entitled to see. Browser clients have no direct write access to protected report, review, moderation, audit or rules tables. All decisions and state transitions are enforced server-side. Audit records are immutable and cover submission/escalation/assignment/decision/takedown/restore/suspension/warning/appeal and actor/reason/time/target/result.

Required RPC contracts to reconcile with existing creator RPCs:
- `submit_platform_report(target_type, target_id, reason, details, evidence_urls)`
- `admin_review_platform_report(report_id, action, resolution_note)`
- `submit_moderation_appeal(report_id, appeal_note)`

Review actions: `start_review`, `dismiss`, `takedown_content`, `end_live_stream`, `suspend_account`, `ban_account`, `warn_user`, `restore_target`. Delegate to existing canonical creator moderation/account/live control functions where appropriate; do not duplicate their authority or bypass ADR-026 emergency media takedown/revocation. Appeals return to the same queue, but appeal history and decision history must remain immutable; model repeated appeals/decisions without overwriting audit history. Define who may appeal (affected owner/creator/account/org), appeal windows, eligibility, one appeal per decision and restore safeguards.

## 9. AI-assisted moderation, word rules and age assurance

Admin-editable `moderation_rules` proposal:
- `rule_type`: `blocked_word`, `regex_pattern`, `spam_link`, `scam_phrase`
- `scope`: `global`, `live_chat`, `comments`, `titles_descriptions`, `bios`
- `action`: `censor`, `hold_for_review`, `block_submit`, `auto_flag`
- `severity`: `low`, `normal`, `high`, `critical`
- fields: `id`, `pattern`, `rule_type`, `scope`, `action`, `severity`, `is_active`, `created_by`, `created_at`, `updated_at`.

Rules are read server-side and applied before content reaches feeds/chat. Censor matching spans with `***` where appropriate; hold/block/flag according to rule, context and policy. Protect regex evaluation from ReDoS, normalise Unicode safely, version/cache rule sets and audit edits. Admin rule RPC: `admin_manage_moderation_rule(action, rule_id, rule_payload)` (exact signature must be reconciled with chosen typed contract).

AI moderation is provider-agnostic through the existing provider fabric/Admin Vault. The `moderate-content` Edge Function proposal accepts text and/or permitted media metadata/frame references and returns typed `status`, `age_rating`, `content_warnings`, `confidence`, `flags`. Three routing bands: safe → approved; uncertain/mature → age gate or hold/flag for human review; critical → block/terminate only under explicit, high-confidence policy and create a critical queue item. Human review and appeals remain authoritative for nuanced decisions. Never claim a classifier detects all harmful material. Minimise retained evidence, redact secrets/PII, restrict media access, record model/rule version and confidence, provide failure-safe behavior, and avoid sending private media to an external model without configured provider approval and policy/legal basis.

Proposed media metadata on canonical content and live session/stream entities (not assumed table names): `age_rating` (`general`, `teen_13`, `mature_18`), `content_warnings` text array, `is_nsfw`, `ai_moderation_status` (`pending`, `approved`, `flagged`, `blocked`, `human_approved`), `ai_flags` JSONB and nullable `ai_confidence_score`. Inspect current canonical content/media/session schemas before migration. Creator self-labelling is a signal, not a substitute for moderation or verified age assurance. A date-of-birth checkbox alone is not proof of age. Age-gate access using a legally appropriate, privacy-minimising age-assurance method and explicit jurisdiction policy; do not collect/store unnecessary identity documents. Apply blur/scrim/18+ badge UX where required, and test signed-out, underage, unverified, verified, session acknowledgement, direct URLs, API, playback tokens and cached content. Never rely on frontend overlays as the security boundary.

## 10. Trust & Safety frontend and Admin UX

Build one reusable `ReportModal` available from content, comments, chat, live rooms/streams, account/profile, organisation and ticket/listing surfaces. Two-step reason/details/evidence flow, 1,000-character detail limit, up to three validated evidence URLs, clear duplicate-report notice and success confirmation. Do not leak raw server errors.

Build reusable `AgeGateOverlay` for media cards, previews and players. It must be backed by server-side entitlement/age checks; client blur is only presentation. Provide human-readable content warnings, accessible continue/back actions and clear verification failure states.

Live chat rendering uses server-returned censored text. Held/flagged messages are hidden or marked according to the rule; sender/moderator visibility is role-aware. Report action is available to viewers; delete/timeout only to authorised host/moderator/admin actors. No client-side-only moderation.

Admin creator area becomes a coherent URL-synced workspace with tabs `?tab=creators`, `?tab=reports`, `?tab=rules`, preserving compatibility where possible. Creator tab includes search, tier/status filters, review/approval/suspension/tier/live permissions and content drawer actions via existing RPCs. Reports tab has URL-synced Open/Appealed/In Review/Resolved filters, priority/source badges, unique reporter count, target preview, evidence/AI context, required resolution note and role-authorised actions. Rules tab has audited CRUD/toggle and safe regex/pattern validation. Keep persistent Admin shell and server RBAC.

Realtime changes to reports, moderation rules, moderation target state and creator permissions invalidate the relevant Admin, reporter/owner, content/live, profile/dashboard and analytics queries. Reconcile exact TanStack Query keys with the current query-key registry; do not scatter string keys or subscribe broadly without lifecycle cleanup.

## 11. Proposed report and moderation contracts (implementation must reconcile)

Founder-proposed report RPCs:
- `submit_platform_report(target_type, target_id, reason, details, evidence_urls)`
- `admin_review_platform_report(report_id, action, resolution_note)`
- `submit_moderation_appeal(report_id, appeal_note)`
- `admin_manage_moderation_rule(action, rule_id, rule_payload)`

Creator management functions already referenced by the user:
- `admin_manage_creator`
- `admin_moderate_creator_content`
- `admin_set_creator_live_permission`

These are names to inspect, not proof of existence or exact PostgreSQL signatures. Record actual schema-qualified signatures, argument types, return types, grants and execution roles only after live read-back. Never infer signatures from frontend calls.

Realtime invalidation proposal:
- `platform_reports` INSERT/UPDATE → `['admin','platform-reports']`, `['user','reports']`, `['admin','analytics-overview']`
- `moderation_rules` INSERT/UPDATE/DELETE → `['admin','moderation-rules']`
- moderation changes to canonical content/live → content, live-stream, creator-content and admin-creator query families
- creator status/tier/live permission → admin-creators, profile and dashboard query families.
Reconcile to actual query keys and subscription implementation.

## 12. Obi 22-step case study

The canonical acceptance authority remains `docs/product/OBI_END_TO_END_CREATOR_CASE_STUDY.md`. Preserve its exact 22-step sequence and existing descriptions. Do not fabricate, renumber, compress or replace the journey. Map every step to existing DeGame contracts, routes, schema, APIs, UI, permissions, provider capability and E2E evidence. Obi is a cross-product case study, not the only acceptance suite. The exact canonical 22 steps must be re-read from that file before implementation and each step tracked independently.

## 13. Elorae AI clean-room workstream

Elorae remains a separately tracked workstream. Recover its authoritative clean-room definition, scope and acceptance contract from repository documentation/history before implementation. Do not assume that the existing DeGame AI assistant is equivalent to Elorae or invent its product definition. Give Elorae its own product identity, information architecture, onboarding/auth, workspace, AI interactions, conversation/project management, integrations, settings/admin, security/isolation boundaries and independent responsive/E2E acceptance once its canonical spec is recovered. Reuse shared DeGame infrastructure only through explicit supported contracts. Track blockers and source references in QUEUE/STATE/LEDGER.

## 14. Verification and release

Every slice follows accepted ADR-017 and current superseding ADRs: exact source read-back, static/release checks, direct PostgreSQL evidence when applicable, authenticated/negative functional tests, actual runtime proof, and honest status labels. No UI-only or migration-file-only acceptance. Record exact commit SHA, paths, commands, outputs, DB read-back, test IDs, limitations and next action. Use existing canonical live project `dxijsbbdtwtbwdaajiyn` as operational authority, subject to current governance and approved non-destructive access. No production DDL, RLS, credential/provider activation, payment movement, email routing activation or destructive operation without the specific required approval.

Preserve these current locks until expressly changed: Paystack disabled; public live email routing disabled; public LIVE NO-GO; no production deployment until the verified release gate and required approvals pass. This scope document authorises documentation reconciliation only, not production database changes, provider activation, customer communication, funds movement or deployment.

## 15. Initial implementation decomposition

Create dependency-ordered queue slices after inspecting current code and contracts:
1. Scope/source reconciliation: inspect all current brand/product/design/route/domain contracts; resolve conflicts and duplicate inventory.
2. Brand system: central tokens/assets/configuration and public/auth/app/Admin conformance.
3. Navigation and UX shell: mobile five-destination navigation, desktop workspace shells, route/state stability.
4. Global content language and information architecture audit.
5. Universal creation and content identity lifecycle.
6. Page, creator Studio, organisation/team experiences.
7. Live viewer and broadcaster parity, using DeGame Native.
8. Hybrid live access transition and canonical entitlement continuity.
9. Unified monetisation/ads/Premium/gifts/tips/ledger reconciliation.
10. Platform-wide reporting schema/RPC/RLS/audit/appeals design and safe migration plan.
11. Word rules and server-side moderation pipeline.
12. AI moderation provider adapter, policy routing, evidence and failure modes.
13. Age assurance and protected playback/feed enforcement.
14. Reusable report/age-gate/chat UI.
15. Admin unified creator/reports/rules workspace and realtime invalidation.
16. Obi exact 22-step traceability and implementation.
17. Elorae clean-room spec recovery and independent product implementation.
18. Cross-surface security, accessibility, responsive and full E2E.
19. Release readiness, operational runbooks, backup/recovery and approved deployment.

These are programme groups, not permission to bypass dependencies or bundle unverified work. Implement in queue order, with up to the repository-mandated batch size and stop-the-line verification per slice. Do not mark an item complete based on this document.


## 16. Historical requirements preservation
This document must be read together with `HISTORICAL_SCOPE_GAP_REGISTER_2026-12-29.md`. That register restores previously approved requirements not repeated in the latest founder brief, including the 17-screen baseline, guest-first ticket/seat lifecycle, private screenings/preorders, protected playback/DRM, KYC/KYB, Pages/teams, badges/milestones/plaques, creator progression/referrals, simulcast/OAuth, double-entry multi-currency ledger/splits/reserves/payouts, first-party Advertiser Studio, Expo/native continuity, notifications/privacy/SEO, API bridge/independent hosting and operations/recovery. It also records explicit exclusions and unresolved cross-document decisions. Do not interpret this document as superseding the detailed canonical specifications.


## Founder clarification — Page, KYB, creator capability and badge rules (2026-12-29)

- **Terminology:** The product entity and all user-facing terminology are **Page**. Do not use Channel/Channels in UI, navigation or product copy; no parallel Channel model. Legacy technical objects named channels must be inspected and mapped, not blindly renamed or assumed canonical.
- **Page authenticity:** A Page is distinct from a personal account. Its owner may request the grey LinkedIn-style authenticity indicator. Grant it only after KYB/company review and approval of the company's payout account. It communicates authenticity of the represented Page/company. Employees/team members may show verified workplace affiliation only while active members of a verified Page.
- **Creator capability:** Creator is an integrated progressive platform capability attached to the viewer's existing identity, not a disconnected verification product or second account. Approved Creator capability unlocks permitted creation/publishing/live/event-organiser tools. Creator → Affiliate → Partner are capability/qualification levels. Page KYB/company payout approval remains separately required before that Page sells tickets or withdraws.
- **Commercial boundary:** DeGame is a platform, not the seller of goods/services. Its relevant commerce capability is ticketing infrastructure. The eligible creator/organiser/Page is seller of record and must be identified as **Sold by [verified legal name]**. Do not build a general goods/services marketplace or make DeGame merchant of record. Legacy paid-VOD purchase language conflicts with the clarified ticketing-only commercial boundary and must be explicitly reconciled before implementation; do not silently implement it.
- **Badges:** Trust = Identity Verified, Page Verified, Team Member Verified; Paid = DeGame Plus, Studio Pro; Merit = Partner, Top Creator, Top Organizer, Rising Star/earned recognition. Paid never implies Trust. Show one contextually selected badge beside names in chat/comments and the full applicable set on profile/Page. Admin controls catalogue, eligibility, grant/revoke/expiry and audit.
- **Milestones and referrals:** Separate Audience, Tickets, Live and Watch tracks, each Bronze/Silver/Gold/Diamond. Virtual plaques first; physical plaques only after review/fulfilment approval. Affiliate applies to creator progression and fan/promoter ticket referrals. Referral credits settle only after verified payment and reverse for refund/chargeback.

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
