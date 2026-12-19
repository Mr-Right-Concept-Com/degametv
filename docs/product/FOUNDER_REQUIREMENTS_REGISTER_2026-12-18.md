# DeGame Founder Requirements Register — 2026-12-18

**Status:** Accepted founder direction; implementation and acceptance remain governed by the ordered queue and ADR-017.  
**Repository:** Mr-Right-Concept-Com/degametv · **Branch:** main · **Product:** DeGame  
**Purpose:** Preserve and normalize requirements and constraints supplied across the 2026-12-14–2026-12-18 DeGame planning and implementation conversations. This register is a durable requirements input to the Constitution, Master Product Specification, accepted ADRs and detailed domain contracts; it is not proof that the requirements are implemented.

## 1. Authority and intake

- This repository's accepted control documents are the sole implementation source of truth. Chat messages, pasted prompts, screenshots, plans, editor-generated tasks, external handoffs and PR descriptions are requirement inputs only.
- Before implementation, classify each new founder input as a requirement, correction, enhancement, design reference, evidence, dependency or rejected/out-of-scope proposal. Preserve its origin and disposition here or in the relevant detailed contract.
- Do not silently discard a detail because it appears in an older prompt, was delivered in a screenshot, or is not yet represented in code. Resolve conflicts explicitly; retain historical decisions as history, not as active authority.
- Work directly on main under the established repository governance. Do not create new branches or PRs. Do not bypass branch protection or overwrite unrelated work.
- No feature is complete because a route, screen, component, commit, migration, generated client or CI run exists. Completion requires the full applicable user journey and ADR-017 evidence.

## 2. Product identity and experience

- Public product name: **DeGame**. The degame.tv address is the domain, not the brand name. Legacy technical identifiers may remain where renaming adds risk.
- Product concept: a unified digital entertainment, virtual cinema, live broadcasting, media distribution and creator-economy platform. It must serve viewers, creators, partners, businesses and platform operators.
- The core experience is **The Premiere Night**: time is the primary interface; users should immediately understand what is live, coming soon or available to replay, and how to get access.
- Preserve the five experience principles: time-led discovery; one canonical ticket/pass everywhere; low-friction guest access; creator identity leads within DeGame's trust frame; premium cinematic dark visual language with restrained warm/live accents.
- Keep the experience event-like rather than a generic streaming catalogue. The product includes premieres, scheduled events, cinema, VOD, live broadcasts, sports/concert/event formats, creator channels, community and commerce.
- The 17-screen reference benchmark and route audit are acceptance/design inputs. Treat all 17 screens as a target acceptance matrix, not as evidence that 17 screens are implemented. Each mapped screen must be traced to its component, API, domain contract, database object, permission, loading/empty/error state and end-to-end test.

## 3. Canonical product and data invariants

- Reuse one canonical identity/session authority, catalogue, event/screening, media, ticket/pass, payment, entitlement, wallet, immutable financial ledger, settlement, notification, provider registry and lifecycle model. Do not create duplicate systems.
- The current configured identity/database adapter is the existing Supabase project and existing Supabase Auth. No second cloud project, identity system, wallet or ledger is authorized as a development shortcut.
- Guest-first purchase is a core path: where policy permits, email → payment → ticket/pass → entry must work without forced account creation before purchase. Guest access must be scoped, expiring, secure and claimable without duplicate identities or tickets.
- Ticket/access truth is server-calculated and payment-confirmed. A client redirect, callback, success screen or provider message alone cannot grant access.
- One canonical ticket/pass must be visible through supported web/native clients, account wallet, email and event page. Refunds/reversals use compensating financial entries and revoke/update entitlement correctly.
- Financial operations reuse the existing order/payment/wallet/creator revenue ledger and settlement engine. No parallel wallet, gift ledger, referral ledger or payout truth.
- Creator/business capabilities require the appropriate application, identity/business verification, legal seller identity, review and approval gates. AI and client UI cannot bypass them.
- Rights, territories, age, device, playback windows, refund terms, moderation and user privacy must be explicit and enforced server-side.
- External metrics must retain provenance and remain distinct from DeGame-native metrics.

## 4. Mobile client — Expo / iOS / Android

- DeGame's native client is a real Expo/React Native iOS and Android application, not a webview wrapper and not a separate backend or identity product. It shares DeGame's canonical API contracts, Supabase Auth, database, tickets, entitlements, creator systems and financial ledger.
- Continue the existing expo/ implementation; do not restart it or create a duplicate native app. The repository also contains an existing Flutter client under native/; reconcile its role and avoid duplicate product capability before expanding it.
- Founder requested the native workstreams to be advanced in parallel where independent, without bypassing prerequisites: (a) native ticket purchasing against existing payment contracts; (b) playback and live-event access; (c) push notification registration and delivery; (d) creator and partner experiences; (e) deep links and complete account lifecycle; (f) DeGame-controlled OTA updates; and (g) Android/iOS release configuration.
- Native ticket flow must be the canonical checkout, not a second payment implementation: event discovery/detail → guest or signed-in checkout → payment confirmation/return → idempotent ticket/pass → receipt → account claim/recovery → entry → refund/reversal. Existing web checkout handoff is an interim bridge, not final native purchase parity.
- Native playback must use the same server-authoritative entitlement and playback policy as web: signed/short-lived access, live and VOD/replay, expiry, territory/device/age policy, denied access, reconnect, background/foreground transitions and lifecycle failures.
- Push means real remote delivery, not merely local notification scheduling or permission prompts. Acceptance includes user consent/preferences, native device token registration and rotation, revocation on sign-out/device removal, outbox/event dispatch, provider adapter delivery, retry/idempotency, failure visibility, notification tap/action routing and cold/warm deep links.
- Creator/partner native experiences reuse canonical Creator Studio, Page, verification, role, partner/affiliate, referral and ledger contracts. They must prove owner/admin/member/partner permissions and verified-payment earnings/refund reversal; do not build a parallel creator or partner model.
- Account lifecycle acceptance includes sign-up, sign-in, email verification, session persistence/refresh, sign-out, session/device revocation, password recovery/reset, deep-link handling, account status and deletion/closure behavior as defined by the identity contract.
- Deep links must be verified for cold and warm starts, supported HTTPS and app-scheme links, valid/invalid/expired tokens, unknown hosts, safe web fallback and route authorization. A deep link is navigation input, never authorization by itself.
- Native release readiness includes stable app identifiers, signing/build profiles, environment separation, store metadata, permissions/privacy disclosures, version/build numbers, crash/diagnostic handling, release channels, rollback/recovery and tested iOS/Android builds. No secret may be embedded in the client.
- OTA must be **DeGame-controlled** and independent of Lovable or any one deployment vendor. The future contract must define signed update manifests/bundles, integrity verification, app/runtime compatibility floor, channels/cohorts, staged rollout, kill switch, rollback, audit trail and safe behavior when the update service is unavailable. Platform store rules and native binary boundaries must be respected. Select the distribution implementation only after an ADR and provider-capability review.

## 5. No Lovable runtime or delivery dependency

- Founder explicitly directed that the Expo/native implementation be completed independently, without depending on Lovable. Lovable may remain historical provenance for generated scaffolding, but it is not a required runtime, API host, deployment service, build system, update service, source of truth or implementation agent.
- Current source audit found Lovably named scaffolding in expo/lib/lovable-api.ts, expo/lib/lovable-api-version.ts, expo/components/lovable-*, imports in expo/app/_layout.tsx, generated-file comments and environment names including EXPO_PUBLIC_LOVABLE_API_URL / EXPO_PUBLIC_LOVABLE_BUILD_KIND. This is an observed portability/ownership gap, not proof of an active third-party SDK dependency.
- Replace inherited naming and assumptions with DeGame-owned, neutral API transport, runtime configuration, version policy, preview/error boundaries and generated-contract tooling. Keep API base URLs environment-injected and provider-neutral. Do not point native production clients at a Lovable preview or make Lovable-generated files the only way to regenerate contracts.
- Preserve useful Expo components and behavior after reviewing them; do not perform a blind rename or delete generated code without mapping imports, build behavior and runtime consumers.

## 6. Creator, partner, pages and growth systems

- Creator and Partner are distinct account/capability levels with governed onboarding and permission boundaries. Studio roles and team permissions must be enforced by server-side policy, not by hiding UI.
- A canonical organization/Page entity must reuse existing Studio, identity, verification, legal seller identity, content, storefront, follower, finance and audit infrastructure. A channel label or social profile is not a substitute for the Page contract.
- Badge classes remain distinct: Trust (identity/Page/team verification), Paid (viewer subscription or creator plan; payment status is not verification), and Merit (partner/top-creator achievement). Rules, issue/revoke/expiry and display are registry-driven and auditable.
- Milestones are server-calculated and independently tracked for Audience, Tickets, Live and Watch. Plaques have Bronze/Silver/Gold/Diamond tiers, with virtual award/gallery and controlled physical fulfilment.
- Referral, affiliate and partner programs require unique attribution, anti-self-referral/fraud controls, configured rates and caps, verified-payment earnings, refund reversals and a ledger-backed earnings view. Do not invent balances or credit referrals on client events.
- Preserve the earlier 17-screen benchmark and creator/partner/page journeys as the target. The prior blueprint noted that Pages, badges and 17-screen completion were still open; re-audit current source before carrying those historical statuses forward.

## 7. Data recovery and migration intent

- Founder stated that the existing database under discussion contained test data and preferred a fresh baseline/rebuild over risky migration-history repair. This is a decision input, not blanket authorization to reset the canonical project.
- Before any destructive reset, first identify the exact project/environment and prove it is disposable test data. Preserve a read-only structure/data snapshot as required, identify retained test fixtures and secrets, and record the rollback/recreation plan.
- Current repository state has one active SQL file under supabase/migrations/ and 278 SQL files under supabase/migrations_legacy_archive/. The active production-derived baseline is for disposable local replay only. This current repo arrangement does not prove the remote migration ledger is reconciled or authorize production baseline deployment.
- No production db push, DDL, reset, migration repair or remote migration-history mutation is authorized by this register. Keep the canonical project untouched until exact environment and founder authorization are established. Any production correction must be reviewed, additive/forward-only and separately authorized.
- Reconcile the historic 274-local/272-remote and earlier 277-file audit counts as dated historical snapshots, not current counts. Record the exact current remote ledger count only after read-only verification.

## 8. Verification and execution discipline

- The founder requires real end-to-end implementation, not a checklist of disconnected screens. Every slice must connect client → API/action → domain/service → persistence → provider/worker/event where applicable → user-visible outcome.
- Use the established verification methods: exact-source/read-back (T1), static/type/lint/security/build (T2), local database replay and SQL security tests, direct authorized Supabase read-only verification, PostgreSQL schema/policy/constraint/trigger/routine read-back (PG/T3), real API/auth/negative/retry/idempotency journeys (T4), and real runtime/device execution (T5).
- Preserve ADR-017 T1–T5 + PG as the mandatory independent acceptance standard. Do not substitute workflow-green, source-presence, mock data, screenshots or generated types for runtime/database proof.
- Run independent workstreams in parallel only when their prerequisites are satisfied and their evidence does not mutate shared production state. Record cross-workstream dependencies explicitly.
- CI minutes are a product constraint. Avoid documentation-only workflow triggers, duplicate push/dispatch/PR runs, unnecessary full matrix runs and paid test infrastructure. Prefer local deterministic checks and the smallest applicable CI path. Preserve existing OIDC workflows; do not remove or redesign OIDC as a side effect.
- One task/slice at a time per dependency chain; small focused commits on main; no unnecessary branches/PRs; do not claim completion while a blocker or required test remains open.

## 9. Current implementation caveats captured on 2026-12-18

The current repository contains Expo routes for home/What's On, event detail, sign-in, password reset, account and passes; generated API client and JSON contract files are present. The account module uses the existing Supabase Auth client. These source facts do not prove all flows are functional.

The current event detail source hands ticket purchase to the configured public web checkout at /buy/{slug}; it is an interim web-checkout handoff, not native checkout. The local notification module schedules and handles local notifications, but the reviewed source does not prove remote push token registration or server delivery. No expo/eas.json, expo-updates dependency or DeGame OTA implementation was found in the reviewed tree. Exact iOS/Android build and device acceptance remains open.

Historical runtime evidence recorded a 500 from /api/public/whats-on due to a missing server auth module at that earlier commit. The current endpoint has not been re-proven at the latest source baseline; do not report that historical 500 as the current runtime result, and do not report it fixed without a new test.

## 10. Acceptance rule

A requirement becomes implementation-ready only when its canonical detailed contract, owner/permission model, persistence and provider boundary, failure/denial/retry semantics, observability and exact T1–T5 + PG acceptance are defined. If an architecture choice is still open (especially OTA distribution, push delivery provider, Pages schema, migration recovery or external streaming integrations), create/accept the required ADR before selecting a vendor or changing production.



## 11. Additional commerce, publishing, database and operations mandates

- **Seat reservations and guest holds:** preserve the existing canonical screening seat reservation contract (including the screening_seat_reservations entity and its active-reservation uniqueness invariant). Guest holds must be created and finalized by trusted server-side payment processing, not by a client or anonymous privileged call. Verify the exact accepted statuses, expiry, ownership binding, uniqueness, confirmation, release, retry and refund/reversal semantics from the current schema and function source before implementation; do not invent or silently change the contract.
- **Payment-to-seat atomicity:** prove quote/availability → temporary hold → payment attempt → provider-confirmed result → idempotent seat/ticket/pass finalization → receipt/access. Failure, timeout, duplicate callback, expired hold, cancellation and refund must release or reverse the correct reservation and financial state. Reuse the existing wallet/ledger and payment provider adapter.
- **Publishing safety:** content must not become publicly live before required creator/business approval, rights, QC, pricing/provider readiness and publication checks are satisfied. A UI status or toast must distinguish published from published-but-incomplete; never fake a successful publish or bypass review.
- **Provider-neutral database boundary:** provider identity, vendor wire formats, SDK names, provider-specific enum labels, URLs or credential assumptions must not become domain concepts in tables, views, constraints, triggers, functions, RPCs or migrations. The database should persist generic capability/registry/binding references; vendor-specific behavior belongs in replaceable adapters. Existing provider-specific SQL objects are legacy debt to inventory and migrate only through reviewed, forward-only contracts.
- **Historical migration evidence to retain:** earlier audits recorded differing snapshots, including 26 mismatched files, duplicate/impossible timestamps, five draft migrations, 275 remote migration records versus 277 repository files, 29 unmatched content records, and later 274-local/272-remote hash reconciliation. These are historical findings, not current counts. Current source tree inventory is one active local baseline plus 278 archived SQL files. Do not collapse these histories into a false single count; refresh current remote facts read-only and preserve the evidence trail.
- **Admin / God Mode:** Mission Control must provide governed platform operations across users, creators, businesses, content, events, payments, providers, domains, branding, modules, policies, analytics, support and audit. Privileged actions require least privilege, step-up where appropriate, reason/audit records, reversible operations and explicit boundaries; no admin interface may bypass canonical service invariants.
- **End-to-end mandate:** every launch-critical product path must include positive, negative, authorization-denied, timeout, retry, idempotency, recovery and cross-tenant tests where applicable. The final launch gate spans viewer, creator, partner, admin, commerce, live/media, mobile, provider and operational journeys—not just the 17 visual screens.

## 12. Unified live-entertainment, ticketing, simulcast and paid-VOD direction

Canonical detailed contract: [Unified Live Entertainment Contract](UNIFIED_LIVE_ENTERTAINMENT_CONTRACT.md). This is founder-approved product scope, not proof of implementation and not approval to copy sample SQL into production.

Preserve three journeys (Creator/Organizer, Ticket Buyer/Paid Viewer, Free/Social Discovery Viewer) and four zones (Public Discovery/Event Hub, Unified Watch Room, Creator Studio/Broadcast Deck, Viewer Wallet/Library). Required capabilities include Free/Public, Ticketed/PPV and Hybrid/Gated modes; event microsites; pre-show lobby; ticket tiers; guest-first secure claim; server-authoritative checkout/access; protected live and VOD; replay windows; device/session limits; territory/age/rights; full-mirror and teaser simulcast; creator control room; moderation/chat/polls/tips/gifts/merch; recording/QC/replay; clips/analytics; and ledger-backed revenue splits.

Local/diaspora payment rails and named social platforms are candidate adapter capabilities, not guaranteed integrations. Enable only after official API/account eligibility, jurisdiction/merchant, webhook/refund, fee, quota and settlement verification. Stablecoins are not assumed. Redis concurrency leases are optional pending measured need and ADR. PostgreSQL remains durable source of truth.

The supplied `events`, `ticket_tiers`, `ticket_passes`, `playback_sessions`, `simulcast_targets`, `vod_entitlements` SQL, state enums, UUIDv7, Redis Lua/Sorted Set, heartbeat thresholds and example 60/25/15 split are conceptual proposals only. Map to existing schema first. No duplicate ticket/payment/entitlement/wallet/ledger/media/provider model; no provider-specific SQL concepts; no production DDL/migration repair/reset/`db push`.

Founder mobile review cites application-source SHA `1eef0750f441442b23ac9674a1ac00e72c546b3c`; treat as a historical source snapshot, not current Git HEAD or runtime proof. A web checkout handoff is not native checkout; local notification scheduling is not remote push; backend playback authorization is not native player acceptance; onboarding handoff is not native Creator/Partner management; link configuration is not full deep-link lifecycle; OTA design is not signed update/device/store acceptance. Re-test exact source and device journeys under ADR-017.


## 13. Obi — viewer-first creator lifecycle and integrated product case study

Founder-approved: Obi is a fictional composite archetype used to exercise DeGame as one connected product. The canonical scenario and scope matrix are in [OBI_END_TO_END_CREATOR_CASE_STUDY.md](./OBI_END_TO_END_CREATOR_CASE_STUDY.md).

- Everyone enters as an ordinary viewer/user under one canonical identity. Creator, professional creator and organisation capabilities are progressively enabled through existing onboarding, verification, server-side authorization and Page/team contracts. No duplicate creator identity or account.
- The journey must span discovery/follows, free/live/VOD viewing, short-form, vlogging, paid VOD, films/series, IRL and scheduled live, multi-guest/community, artist performances/concerts/tours, challenges/shows, recurring faith broadcasts, ticketed premieres/screenings, memberships, live subscriptions, gifts, tips, Pages, teams, analytics, ledger-backed settlement and web/PWA/native continuity.
- Music publishing is explicitly excluded. A DeGame music library for creator/streamer use is in scope only as a rights-managed capability with exact use/territory/term/format clearance. Live clearance does not imply replay/VOD/clip/simulcast clearance.
- Live shopping and physical product sales during streams are excluded from current Obi scope. Digital tickets, memberships and paid content remain in scope.
- Gifts, tips, subscriptions, tickets, paid VOD and memberships are separate products, but reuse the existing canonical payment, entitlement, wallet and immutable ledger systems. Supporter recognition is not identity verification.
- Competitor/personality references are capability benchmarks only, not integrations, endorsements or permission to copy proprietary formats.
- Obi is the primary cross-product acceptance spine, not proof that all DeGame personas or launch gates are complete. Every slice still requires applicable ADR-017 T1–T5 + PG evidence and independent safety/security/accessibility/scale/release coverage.

## 2026-12-19 — Founder confirmation: all 17 screens + Obi E2E

All 17 supplied reference screens are required and must be tackled end to end with Obi's 22-step viewer-to-creator/organisation journey. See the [17-screen route audit](./DEGAME_17_SCREEN_ROUTE_AUDIT.md) and [Obi case study](./OBI_END_TO_END_CREATOR_CASE_STUDY.md). This is not visual-only work: require reference fidelity, responsive desktop/mobile behavior, real canonical data/API/service wiring, server-side authorization, persistence/read-back, operational and negative states, accessibility and ADR-017 T1–T5 + PG evidence. Extend/unify existing identity, ticket, entitlement, payment, wallet/ledger, media, event, creator, Page/team, provider and notification systems; do not duplicate them. M06/M07 are one implementation. Use existing Premiere Night tokens (dark charcoal, configured `brand.primary`, red LIVE/critical, restrained gold premium). Scope acceptance does not override DEG-BASE-002, mobile or A2 gates and does not mark any screen verified.
