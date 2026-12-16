# DeGame — 17-Screen Founder Reference Benchmark

**Status:** Founder-approved visual and interaction benchmark (2026-12-15)  
**Product:** DeGame  
**Reference set:** 17 supplied screenshots, covering mobile and desktop compositions.  
**Rule:** These references are the acceptance benchmark for the corresponding product surfaces. Do not substitute a loosely inspired redesign, omit visible controls, or silently simplify a workflow. Preserve DeGame's canonical domain models, security and provider architecture.

## 1. Brand translation

Reproduce the reference hierarchy, density, composition, spacing, card structure, navigation, responsive behaviour and interaction intent. Translate the reference gold/yellow brand treatment into DeGame's established identity:

- Primary action/brand: DeGame red.
- Foundation: near-black.
- Raised surfaces: charcoal and light black.
- Gold/yellow: restrained premium, selected, notification and secondary highlight only.
- Semantic status: green healthy/success, amber warning/pending, red live/critical/error.
- Status must never be communicated by colour alone.

The references' sample names, users, revenue, viewer counts, stream status, event details, prices, provider names, payment options, logos and QR codes are illustrative visual content, not production data or authorization to activate a provider. Render only records and capabilities confirmed by DeGame services. Never seed production with screenshot metrics.

## 2. Screen inventory — mobile references

| Ref | Surface | Required visible composition and interactions |
|---:|---|---|
| M01 | Admin verification queue / God Mode | Compact admin header; system-health/SLA strip; live platform pulse; KYC/KYB/content queue tabs and pending count; expandable case preview with evidence thumbnails; approve/activate, request information and flag actions; auto-approved and pending cases; entity search/inspection; event quick controls; live logs; bottom navigation for Dashboard, Queue, Inspect, Health and Logs. Sensitive actions require role checks, confirmation, audit and safe rollback. |
| M02 | Creator/business onboarding | Guided four-step progress; Individual Creator and Media Business/Agency account choices; benefit/eligibility summaries; selected state; next action; identity, payout and review progression; help/exit controls; mobile sticky continuation CTA. Creator Studio access remains approval-gated. |
| M03 | Mobile Create Event | Guided event type and stepper; event title; AI-drafted synopsis/tags with creator review; date/time with timezone; pre-show option; paid/member/free access selection; poster/trailer uploads; live ticket/pass preview; save draft, back and continue actions. The actual desktop flow also includes rights/delivery and review/publish. |
| M04 | Creator channel storefront | Channel banner/avatar/verification; creator identity and audience metrics; membership CTA; Watch Live and Follow; Home/Schedule/Replays/Films/Store/About tabs; live event card; current passes/tickets; past premieres and replay cards; viewer bottom navigation. |
| M05 | Creator Studio control room | Watching/Studio/Admin mode switch according to entitlement; live status and end-stream action; live preview; stream health/audio meters; destination toggles; ingest telemetry; moderation/chat pulse; viewer polls; quick create actions; bottom navigation for Control Room, Analytics, Create, Destinations and More. |
| M06 | Mobile live screening room | Immersive live player and controls; live/quality/fullscreen/audio state; event identity; share/clip/audio room actions; chat/polls/gifts/info tabs; live chat; poll with result and permitted vote action; canonical seat pass with countdown and entry action; message composer and gift affordance; viewer navigation. |
| M07 | Mobile live-room repeated reference | Same live-room composition as M06 supplied a second time. Treat as confirmation of the same required screen, not a separate feature or duplicated implementation. |
| M08 | Mobile secure ticket checkout | Event hero and lifecycle; checkout drawer; canonical event pass preview with QR; selected ticket/price; locally available payment methods resolved from configured adapters; delivery email; complete payment action; clear trust/refund information. Never trust client price or show an unconfigured provider as available. |
| M09 | Mobile public Home/discovery | Compact global navigation/search/profile; primary featured live or upcoming event hero; live badge/countdown as supported by authoritative event state; Watch Now/Get Ticket actions; horizontal Live Now cards; premieres schedule; categories/rails; mobile bottom navigation. Home priority adapts to actual platform activity and curation. |
| M10 | Desktop creator/business onboarding | Full-width guided onboarding with account-type comparison; benefits, rates and verification requirements; progress timeline; help and viewer-mode controls; sticky continuation action. Same canonical application and policy as M02. |

## 3. Screen inventory — desktop references

| Ref | Surface | Required visible composition and interactions |
|---:|---|---|
| D01 | Mission Control / Verification Queue | Admin header and global search; system health, live viewer and revenue summaries; pulse, queue, financial intake and provider health cards; unified KYC/KYB/content/high-risk queue; case table with AI pre-check and quick evidence preview; God Mode entity inspector; scoped quick actions; live logs and alerts. All metrics must have provenance and privileged operations must be audited. |
| D02 | Desktop Create Event | Studio shell with navigation/progress; guided event-type chooser; central event form; real-time public-page/pass preview; title, AI-assisted synopsis/tags, date/time, ticket/access tier and media upload; draft, back and continue controls; subsequent steps for ticketing, rights/delivery and review/publish. |
| D03 | Desktop creator channel storefront | Full-width channel banner and profile; verified/official identity; follower and content counts from real data; membership/live/follow actions; channel navigation; current live event with player and CTA; upcoming premiere; current passes; membership perks; replay rail. |
| D04 | Desktop Creator Studio control room | Persistent Studio navigation; live session state and end control; large preview; stream destinations/simulcast toggles; RTMP/SRT control surface where supported; bitrate/ingest/audio/frame-drop telemetry; concurrent viewer/chat/engagement metrics; moderation and destination health. |
| D05 | Desktop event landing and checkout | Public event microsite with title, trailer/player, date and lifecycle; trust/rights/quality information; checkout side panel; canonical ticket preview; order summary; configured local/global payment methods; total and complete-payment action; policy and refund information. |
| D06 | Desktop live screening room | Large player; event title/host and engagement actions; chat, polls, gifts and seat map panels; viewer messages; poll interaction; canonical My Seats/ticket passes and reservations; gifts/tipping; responsive collapse to mobile layout. |
| D07 | Desktop public Home/discovery | Global navigation; featured live/upcoming event hero; primary CTA and watchlist; horizontal Live Now rail; seven-day premiere schedule; category rails and discovery continuation. All content and activity are sourced from canonical services. |

## 4. Shared workflow contracts

1. **Creator/business onboarding:** choose account type → identity/business evidence → payout setup → review → approval → Studio entitlements. A selected card is not approval.
2. **Event creation:** choose event type → details/media → ticketing/access → rights/delivery → readiness review → publish/schedule. Drafts persist; publish is server-authorized.
3. **Ticket purchase:** resolve event/ticket → server-side price and eligibility calculation → idempotent order → provider adapter → verified payment result → canonical ticket/entitlement → notification and ledger reconciliation.
4. **Live viewing:** resolve event and playback policy → authorize viewer → issue protected playback session → community interactions → ticket/seat validation → lifecycle/replay handling.
5. **Studio broadcasting:** configure ingest → provision credentials through media adapter → provider-confirmed stream lifecycle → destination-specific health → moderation/analytics → recording/replay.
6. **Mission Control:** inspect case/entity → permission and policy check → step-up/confirmation where required → transactional action → audit event → visible result and recovery path.

## 5. Cross-platform parity

- Desktop web and mobile web are first-class responsive experiences.
- PWA must preserve installability, deep links, safe areas and offline/poor-network recovery.
- iOS, Android and desktop clients consume the same versioned DeGame-owned API and entitlement contracts.
- Do not treat desktop as a scaled-up phone or mobile as a compressed desktop.
- Essential viewer, creator and security tasks remain available on mobile; desktop gains information density and multi-panel controls.
- Respect keyboard, touch, reduced-motion, focus, screen-reader, captions and contrast requirements.

## 6. Non-negotiable engineering acceptance

- Every visible button, tab, switch, menu, search, upload, card action and CTA has a real, permission-checked behaviour or is visibly disabled with an accurate reason.
- No placeholder metrics, fabricated streams, fake verification outcomes, fake payments, mock production data or decorative success.
- No duplicate identity, catalogue, event, ticket, entitlement, checkout, wallet, ledger, settlement, gifting, notification or provider registry.
- Every vendor and infrastructure dependency is called through DeGame-owned capability ports and isolated server-side adapters. No provider credentials or provider-specific business logic in browser/domain/database rules.
- Loading, empty, error, denied, pending, retry, success, expired and offline states are designed and tested.
- Admin impersonation, approvals, payout controls, suspension and fee/policy changes enforce least privilege, audit, confirmation and recovery.
- Screens are checked against the supplied references at representative mobile and desktop viewports with visual regression evidence.
- A screenshot or polished mock is not proof of a working feature. Each workflow needs API/database/security and real E2E evidence.
- Implement incrementally by canonical domain and route; reuse and reconcile existing source and schema before adding components or tables.

## 7. Implementation sequence

1. Establish the 17-screen reference inventory and DeGame red/black tokens.
2. Reconcile current route/component/service/schema coverage for all 17 screens.
3. Build the shared responsive shell and public Home/discovery.
4. Complete viewer channel, event landing, checkout, ticket/pass and live room.
5. Complete creator/business onboarding and guided event creation.
6. Complete Studio control room and destination/telemetry workflows.
7. Complete Mission Control, verification queue and entity inspector.
8. Complete native/PWA parity, accessibility, visual regression and full authenticated E2E.

The ordered repository queue and domain dependencies remain authoritative. This benchmark does not authorize unsafe schema changes, provider activation, production deployment or fabricated T2 evidence.


## 8. P0 implementation evidence tracker (updated 2026-12-16)

This tracker records source changes separately from runtime/backend acceptance. A screen is not complete merely because its route or visual shell exists.

| Reference | Current source disposition | Evidence / remaining acceptance |
|---|---|---|
| M03 | **PARTIAL — [STATIC-VERIFIED]** | Existing `src/pages/studio/StudioSubmit.tsx` provides a multi-step creator submission flow, validation, draft persistence, media upload and server-backed submission/publishing paths. Full M03 parity still requires a dedicated review of timezone-aware event scheduling, ticket-tier configuration, public pass preview and rights/delivery readiness UX. |
| D02 | **PARTIAL — [STATIC-VERIFIED]** | Same canonical Studio submission flow is responsive, but the desktop split-form/live preview and complete ticketing/rights/delivery/review presentation are not yet evidenced as matching D02. |
| M06 | **PARTIAL — [STATIC-VERIFIED]** | `src/pages/LiveWatch.tsx` provides protected playback authorization, retry recovery, creator contribution UI/feed and gift overlay. Commit `31c022ecc7455e8435455c5d512b981a256991eb` adds working share, mute/unmute and retry controls; clipping is explicitly disabled with reason. Live chat, polls and seat reservations remain unavailable. |
| M07 | **PARTIAL — [STATIC-VERIFIED]** | M07 is the same live-room interaction contract as M06; no separate duplicate feature is required. It inherits the M06 implementation and gaps. |
| D06 | **PARTIAL — [STATIC-VERIFIED]** | Desktop uses the same `LiveWatch` route and contribution feed. Full desktop chat/polls/gifts panel/seat map and responsive multi-panel parity remain open. |
| M08 | **PARTIAL — [STATIC-VERIFIED]** | `src/pages/BuyTicket.tsx` has server-mediated live checkout, configured payment-method discovery, pending/failed/verified payment-status handling, free claims and canonical ticket confirmation paths. Remaining: reconcile order/tier/tax/fee quote semantics, exact canonical QR/pass display, refund/trust detail and exact D05/M08 visual acceptance. |
| D05 | **PARTIAL — [STATIC-VERIFIED]** | Checkout reuses the same server-authoritative purchase flow as M08; a complete public event microsite and desktop side-panel composition are not yet evidenced. |

### Database capability inspection

Connected read-only schema inspection found canonical `screening_comments`, `live_reactions`, `event_contributions`, `tickets`, `screening_tickets`, `guest_payment_orders`, `live_payment_orders`, `screenings`, `live_streams` and `screening_playback_sessions` objects. Existing contribution checkout and payment verification functions are present in source. The inspected public schema did **not** expose dedicated broadcast-chat, live-poll, seat-map or seat-reservation tables/RPCs. `screening_comments` is a screening comment facility, not a confirmed stream-chat/moderation contract; it must not be silently repurposed as one. No duplicate tables or production migrations were created.

### Exact commit and verification record

- Starting main HEAD: `5cc3c911f7d6e43ce391140e428196b37090fea8`.
- `31c022ecc7455e8435455c5d512b981a256991eb` — `src/pages/LiveWatch.tsx`: share action (Web Share/clipboard fallback), audio mute toggle, explicit disabled clip capability, playback recovery action and honest unavailability notice for chat/polls/seats.
- [STATIC-VERIFIED] Source and connected schema/policy inspection only; no schema writes.
- [UNVERIFIED] No local build, lint, typecheck, browser runtime or authenticated E2E was executed in this connector session.
- GitHub combined status reports a Vercel context as `success`; this is not evidence that all repository quality gates or P0 acceptance tests passed. No GitHub Actions workflow run was returned for this commit.

**Overall P0 status: IN PROGRESS.** None of M03/M06/M07/M08/D02/D05/D06 is certified complete by this tracker.\n\n## 2026-12-16 — P0 live-room implementation checkpoint\n\n- **Schema migration:** `d1f1c3a8a7700ebdf6128184ada76fbe70fe8110` — canonical chat, polls, seats and reservations migration; previously applied and read-back verified against connected Supabase. [SUPABASE-VERIFIED] tables, RLS, RPC grants, requested seat FK columns and forbidden client structural grants. No authenticated end-to-end interaction test was run.\n- **Service layer:** `282743bccc6dd40e61abf5b85d1503aaa346eeaf` — `src/services/screeningCommunity.ts` wraps canonical chat/poll/seat tables, vote/reserve RPCs and realtime subscriptions with polling fallback.\n- **UI component:** `b1486c942e34778f71a307b202a88be80bcfc5aa` — `src/components/events/LiveCommunityPanel.tsx` adds chat, host pin/hide controls, poll voting/creation and verified-ticket seat reservation UI.\n- **Route integration:** `af840a122674cabb00a479fefa9a905306939600` — `src/pages/LiveWatch.tsx` resolves the stream-to-screening association from `live_streams.metadata.screening_id`, and derives host controls using `screenings.content_id → content.creator_id` plus the live-stream creator owner.\n- **M06/M07/D06:** PARTIAL — [STATIC-VERIFIED] source paths are connected to canonical services; [SUPABASE-VERIFIED] underlying migration was applied/read back. Stream metadata association, RLS interaction, seat availability visibility, visual composition and live role behavior remain [UNVERIFIED].\n- **M03/D02/M08/D05:** PARTIAL — existing creator submission and server-mediated checkout are retained; exact ticket-tier/seat-hold/order reconciliation, canonical QR display, publish-readiness and full benchmark acceptance remain [UNVERIFIED].\n- **NOT TESTED:** local lint, typecheck, production build, unit tests, browser runtime, mobile/desktop visual regression and authenticated multi-role E2E.\n- **Overall:** No P0 screen is certified complete. Do not infer runtime PASS from commits or schema readback.\n

- Follow-up hardening commit `58ed5c3c577f3f684df1ac240d3b8cd52ec3cfe9` (`src/components/events/LiveCommunityPanel.tsx`): poll vote totals are shown only to the host under current RLS visibility; seat UI explicitly states that availability is server-validated and other viewers' reservations are not exposed by the current read policy. [STATIC-VERIFIED]
\n\n## 2026-12-16 — canonical stream-screening FK and live-room resolver\n\n- `1b3dafd56439091271f35a5515741d95a93566f7` — added nullable `live_streams.screening_id` with FK to `screenings.id ON DELETE SET NULL` and partial lookup index; applied to connected Supabase. [SUPABASE-VERIFIED]\n- Read-back confirmed UUID nullable column and exact FK definition `FOREIGN KEY (screening_id) REFERENCES screenings(id) ON DELETE SET NULL`. [SUPABASE-VERIFIED]\n- `f149acabc4979bd22aa75baea862cd0a546d643a` — `src/services/screeningCommunity.ts` now exports deterministic resolver using only `live_streams.screening_id → screenings.id → content.creator_id`; requires `live_streams.creator_id === content.creator_id` before returning a screening. [STATIC-VERIFIED]\n- `d009abd4e20a607f2a8c5a187fa07251fd61a34c` — `LiveWatch.tsx` uses that resolver and fails closed when unlinked, missing, or owner-mismatched. [STATIC-VERIFIED]\n- M06/M07/D06: PARTIAL. Community panel and canonical service already present; route now uses explicit FK. Moderator role matrix, host delete, checkout-created holds, full seat occupancy visibility, and actual authenticated interactions remain unverified.\n- M08/D05: PARTIAL; server-side payment verification exists in existing functions, but selected-seat checkout hold and canonical QR pass end-to-end remain unverified.\n- M03/D02: PARTIAL; existing `StudioSubmit.tsx`/`create_creator_screening` path remains, but live stream FK assignment, seating/tier editor, readiness gate and preview acceptance are not yet demonstrated.\n- NOT TESTED: build, lint, typecheck, unit tests, browser runtime, visual regression, authenticated E2E.\n

## 2026-12-16 — P0 implementation checkpoint (main)

- [STATIC-VERIFIED] `b7099f27a2340935538fec60f1dcaebb82e7db36` — `supabase/functions/media-provider-control/index.ts` now writes the validated creator-owned `screening.id` into `live_streams.screening_id` at stream creation; stop/replay reconciliation reads the canonical FK rather than metadata.
- [STATIC-VERIFIED] `8e9664ecaa0605a63a974acdf6cb7e04dfce8887` — `src/pages/studio/StudioSubmit.tsx` supplies the edge function's required stable per-screening idempotency key, persisted in local storage for retry consistency.
- [STATIC-VERIFIED] `53c0ef6b94a309a66de1e073b03be0c4970f219a` — `supabase/functions/process-live-payment/index.ts` resolves the stream through `live_streams.screening_id = screenings.id`, not the JSON metadata key.
- [SUPABASE-VERIFIED] The previously applied migration `1b3dafd56439091271f35a5515741d95a93566f7` and read-back confirm nullable UUID FK `live_streams.screening_id → screenings.id ON DELETE SET NULL`. No new migration was applied in this checkpoint.
- Studio still uses the canonical `create_creator_screening`, existing publish RPC and `media-provider-control`; seating/tier editor, transactional readiness/publish gate, and live event/pass preview are not completed. Existing screening RPC currently creates the screening as published before subsequent pricing/provisioning steps; this remains a publish-readiness risk.
- Checkout still has no selected-seat UI/hold binding in `BuyTicket.tsx`. `reserve_screening_seat` requires an authenticated user and one canonical ticket/order binding; guest checkout cannot use it as currently written. Existing payment-status and completion RPCs verify payment and issue tickets, but they do not confirm/release seat reservations or issue a canonical `screening_tickets` QR for live-payment orders. Do not show a QR as verified on this evidence.
- Live room still lacks a public aggregate occupancy endpoint; reservation RLS exposes rows only to the owner or host. Existing message moderation supports pin/hide for the host through the current update policy, but moderator-role support and hard-delete action are not implemented. The current insert policy also contains a suspicious self-comparison in its screening-ticket EXISTS predicate; treat community write security as an open blocker, not verified safe.
- P0 screen statuses: M03 PARTIAL; D02 PARTIAL; M08 PARTIAL; D05 PARTIAL; M06 PARTIAL; M07 PARTIAL (same live-room surface); D06 PARTIAL. No P0 screen is complete.
- P1/P2 remain open: M01, M02, M04, M05, M09, M10, D01, D03, D04, D07.
- [UNVERIFIED] Build, lint, typecheck, unit tests, browser runtime, visual regression, payment provider callback, seat hold lifecycle, canonical QR rendering and authenticated multi-role E2E were NOT TESTED in this checkpoint.

## 2026-12-16 — P0 community RLS ticket-scope correction

- [STATIC-VERIFIED] Migration commit `f6c1a6c6eadd030811394af271c102f99d582727` corrects two community RLS predicates that previously compared `st.screening_id` to itself. Chat inserts and poll reads now correlate the active, non-refunded ticket to the exact parent screening.
- [SUPABASE-VERIFIED] Migration `fix_screening_community_ticket_scope` applied successfully. Read-back confirms both predicates correlate `st.screening_id` to the respective chat-message/poll screening ID.
- [SUPABASE-VERIFIED] Read-back of `information_schema.role_table_grants` returns zero `TRUNCATE`, `TRIGGER`, or `REFERENCES` grants to `anon` or `authenticated` on the six community tables inspected.
- This closes the cross-screening ticket-scope defect only. It does not certify full moderation, public occupancy, seat-aware checkout, or visual/runtime acceptance.
- M03/D02 PARTIAL; M08/D05 PARTIAL; M06/M07/D06 PARTIAL. NOT TESTED: build, lint, typecheck, unit tests, browser runtime, visual regression, authenticated E2E, payment/refund/seat lifecycle.


## 2026-12-16 — Founder revised execution mandate

The founder has superseded the previous immediate migration-first sequence for available development time. The active product order is:

P0 17-screen experience → P1 Organization Pages → P2 Trust/Paid/Merit badges → P3 four-track milestones and physical plaques → P4 Creator/Affiliate/Partner progression → P5 fan/promoter referral affiliates → P6 cross-surface integration → P7 authenticated, visual, accessibility and runtime testing.

Migration reconciliation is deferred to Lovable when credits refresh. This does not authorize editing historical migrations, altering remote migration history, applying production DDL, weakening RLS or making frontend features depend on unreconciled schema. Source contracts and additive migration proposals may be prepared only when they do not create an unsafe runtime dependency. Existing Supabase Auth, database, team membership, catalogue, payment, wallet and ledger contracts remain canonical and provider-replaceable behind adapters.

The route-by-route audit is recorded in `docs/product/DEGAME_17_SCREEN_ROUTE_AUDIT.md`. It is source-level only; no screen is newly certified complete. Existing `/studio/page` is a private Studio-account workspace, not yet a public Page storefront. Badge, achievement, plaque, progression and referral subsystems are not certified implemented. Original M01–M10 and D01–D07 references remain mandatory acceptance designs; M06/M07 share one canonical live-room implementation.



## 2026-12-16 — P0 Home Live Now implementation

- `77bd10148b74b8e06897c6eb8480f002066d2a3d` adds the Live Now section to `src/pages/Index.tsx`.
- Uses only `public_screenings_catalog.lifecycle` from the existing public catalogue view; no direct browser access to owner-scoped `live_streams`, no client-inferred live state, no fabricated stream IDs or viewer counts.
- Real cards navigate to `/movie/:slug` and the existing `LifecycleBanner` event entry/checkout behavior.
- Canonical Supabase read-only inspection confirmed the view exposes lifecycle/event type and is restricted to published public/unlisted non-invite-only screenings. No active live_streams rows were present at inspection time.
- T1 exact source readback passed (blob `7b3dba0feaf3fdcde7ded805f54a9b589e33b3ba`). T2/T4/T5 not run; visual and runtime acceptance remains open. No screen marked complete.



## 2026-12-16 — P0 discovery live-filter alignment

- **Commit:** `a4d30b97fbbefeb66269188d4935d4d1254bc1fc` — `src/pages/Cinema.tsx`.
- The `/cinema?type=live` filter now includes either existing live event type or the canonical public catalogue lifecycle value `live`, so it agrees with the Home Live Now projection.
- Query adds the already-existing `lifecycle` column from `public_screenings_catalog`; no schema change.
- T1 exact commit readback passed; blob `bd03d177378e761d02c664feadcf02b7533751f5`; diff limited to the screening schema, selected column and client filter.
- T2/T4/T5 NOT RUN in this connector session; no build/browser/runtime claim. T3 contract compatibility is covered by the previous read-only Supabase inspection confirming the public view exposes `lifecycle`.
- Disposition: [STATIC-VERIFIED] only; Cinema discovery remains UNVERIFIED and not complete.

