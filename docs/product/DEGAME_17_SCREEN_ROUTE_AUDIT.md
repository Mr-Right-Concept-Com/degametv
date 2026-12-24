# DeGame 17-Screen Route and Component Audit

**Original audit date:** 2026-12-16 · **Current path inventory refreshed:** 2026-12-24  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch:** `main`  
**Original audit baseline:** `15047e0cdb444c7d93e05b1d215019e86c33c667` · **Current main HEAD at refresh:** `078594c1ea8fe85a89a6ef3e5240d936ecb3e994`  
**Reference authority:** `docs/product/DEGAME_17_SCREEN_REFERENCE_BENCHMARK.md`  
**Disposition:** The original screen-by-screen source audit remains historical source-level evidence. The current 2026-12-20 route-path inventory confirms 82 web route files; see `DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md`. This refresh does not re-certify visual behavior, authenticated E2E, database journeys or runtime. No screen is certified complete.


## 2026-12-20 current-state reconciliation

- Current source HEAD and full route path inventory are recorded in [the complete product inventory](./DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md).
- All 17 screens remain PARTIAL or GAP / NOT VERIFIED until screen-specific T1–T5 + PG evidence is attached.
- The 19 December 11-slice batch improved identity isolation, content error handling, wallet/checkout PromiseLike handling and CI path filtering, but it did not complete the mapped screens.
- The first Stage 2 viewer slice is `DEG-VIEWER-001`: unify web My Seats and Expo Passes with the existing `user_ticket_entitlements` view, after verifying view grants/RLS. Do not treat `ticket_code` as a VOD `watch_code`.

## Acceptance rule

A screen is complete only when its original supplied reference is reconciled to the implementation and its visual, functional, connected, secure and authenticated-test checks pass. Existing routes and components are evidence of a starting point, not proof of completion. The duplicated M06/M07 live-room references remain one canonical implementation with two reference confirmations.

## 17-screen route and component map

| # | Screen | Existing route / source entry | Existing reusable implementation | Source-level disposition and next gap |
|---:|---|---|---|---|
| 1 | Home and discovery | `/`, `/cinema` | `src/pages/Index.tsx`, `src/pages/Cinema.tsx`, `src/integrations/supabase/catalog`, `PromoBanner` | **PARTIAL — first discovery refinement committed.** Catalog-backed discovery exists. `src/pages/Cinema.tsx` now suppresses the general film/series catalogue when the Live Now & Events filter is selected, so the filtered surface stays focused on live/event rows (commit `a2cebfe4f98eda795c3c41822fc7b5026a6ae46f`). Remaining: reconcile original M09/D07 compositions, search/filter semantics, rails, activity-aware hero and responsive parity against real records. No visual/browser/authenticated E2E certification has been performed. |
| 2 | Event and premiere details | `/movie/:slug`, `/content/:id`, `/production` | `MovieLanding`, `ContentLanding`, `ProductionStorefront` | **PARTIAL — event-detail recovery refinement committed.** Content/release storefront paths exist. `src/pages/ContentLanding.tsx` now distinguishes catalogue/network/schema failure from a genuinely unavailable or unpublished title and provides an explicit retry instead of misreporting the failure as missing content (commit `65b0f6eaa42617d6b74c4ba1ef3838fd52ab7476`). Confirm canonical event landing, lifecycle, seller identity, rights/trust information and M03/D02/D05 visual details without inventing event state. Browser/authenticated purchase and reference-visual checks remain unverified. |
| 3 | Ticket checkout and seat selection | `/buy/:slug`, `/payment/return` | `src/pages/BuyTicket.tsx`, existing payment-method discovery and server-mediated payment functions | **PARTIAL / BLOCKED ON CONTRACT GAPS.** Checkout exists; selected-seat hold binding, canonical QR/pass lifecycle, guest/authenticated compatibility, refund and retry reconciliation remain open. Do not display unverified QR or seat availability. |
| 4 | Live viewing room | `/live/watch/:streamId` | `src/pages/LiveWatch.tsx`, `src/services/screeningCommunity.ts`, `src/components/events/LiveCommunityPanel.tsx`, contribution and gift components | **PARTIAL.** Playback, recovery, share/audio, chat/polls and seat UI foundations exist. Validate role controls, occupancy visibility, seat lifecycle, moderation and mobile/desktop M06/M07/D06 parity. |
| 5 | Personal Creator storefront | `/creator/$slug` | `src/routes/creator/$slug.tsx`, `src/pages/CreatorDirectory.tsx`, canonical `pages`, `public_content_catalog`, `page_storefronts`, `follows` | **PARTIAL — PUBLIC STOREFRONT SOURCE EXISTS.** The route resolves public/unlisted, non-archived, non-suspended Page identity; loads the public content catalogue and published seller disclosures; and exposes signed-in follow/unfollow with read-back state. This is a Page-backed storefront, not a separate personal-profile identity. Remaining: reconcile original M04 visual reference, test anonymous/signed-in/owner/suspended states, validate seller disclosure visibility and follow authorization against live RLS, and run responsive browser E2E. Not runtime-certified. |
| 6 | Organization Page storefront | `/studio/page` | `src/pages/studio/StudioOrganizationPage.tsx` | **PARTIAL FOUNDATION, NOT PUBLIC STOREFRONT.** This is a protected workspace over existing Studio accounts, verification, membership, catalogue and earnings links. It explicitly identifies public handle/storefront, follower graph, claim/transfer and Page-scoped payout as awaiting a canonical Page contract. |
| 7 | Creator/Page membership and upgrade | Creator Studio dashboard and `TierUpgradeCard`; no verified Page membership storefront route | `src/components/studio/TierUpgradeCard`, existing subscription/upgrade integration | **PARTIAL.** Creator upgrade entry exists. Public Creator/Page membership purchase, entitlements, subscription lifecycle and badge display need contract-level reconciliation. |
| 8 | Film and series creation | `/studio/create` | `StudioCreate` → `StudioSubmit` | **PARTIAL.** Existing multi-step submission, validation, draft/media and publish foundations. Reconcile reference preview, series/episode structure, rights/delivery, readiness and safe draft-to-publish behavior. |
| 9 | Event creation | `/studio/create`, `/studio/screenings` | `StudioSubmit`, `StudioScreenings`, `EventCommerceSettings`, lifecycle/invitation components | **PARTIAL.** Scheduling and event management exist. Full event-type, timezone, access/ticket tiers, poster/trailer, public pass preview and transactional readiness remain open. |
| 10 | Live broadcasting setup | `/studio/live`, `/studio/live/manage`, `/studio/live/destinations`, `/studio/live/targets` | `src/pages/studio/StudioLive.tsx`, new `src/pages/studio/LiveDestinations.tsx`, Vault-backed OAuth Edge Function, per-session destination provisioning and relay control plane | **PARTIAL — SOURCE IMPLEMENTED, RUNTIME NOT VERIFIED.** Creator OAuth start/callback/disconnect source and the destination management screen are committed. KICK/Twitch OAuth app registrations, additional platform API approvals, actual relay-provider deployment/configuration, production migration application and live source-to-destination E2E evidence still remain. |
| 11 | Studio control room | `/studio/live/manage`, `/studio/live/destinations`, `/studio/live/targets` | `StudioLive`, `StudioLayout`, provider/telemetry components, destination manager | **PARTIAL.** Destination connections can be managed in a separate persistent Studio route, but provider-confirmed relay health is implemented behind the Admin live_relay provider contract but cannot run until a relay service is configured; live preview, meters, moderation and full responsive parity are not yet evidenced. |
| 12 | Creator dashboard | `/studio` | `src/pages/studio/StudioDashboard.tsx` | **PARTIAL.** Real content, screenings and ledger-backed earnings summaries exist. Add shared achievement/progression surfaces only when driven by canonical services; verify member-scoped access and metric provenance. |
| 13 | Organization dashboard | `/studio/page` | `StudioOrganizationPage` | **PARTIAL FOUNDATION.** Existing Studio-account workspace is not yet a first-class Page dashboard. Must add Page ownership, public identity, analytics, sub-pages and seller scope only after canonical contracts exist. |
| 14 | Team and permissions management | `/studio/team` | `src/pages/studio/StudioTeam.tsx`, existing `creator-onboarding` membership/invitation actions and shared team policy | **PARTIAL.** Owner/ADMIN and member invitation foundations exist. Requested Owner/Producer/Live Operator/Accountant/Analyst roles do not map one-to-one to existing ADMIN/PRODUCER/BROADCASTER/FINANCE_VIEWER/MODERATOR. Build a capability mapping without silently changing stored roles; test every action and denial. |
| 15 | Earnings, wallet and financial management | `/studio/earnings` | `src/pages/studio/StudioEarnings.tsx`, existing wallet ledger, withdrawal and settlement functions | **PARTIAL.** Existing canonical wallet/ledger path must remain the only financial source. Organization ownership attribution and affiliate commissions require a reviewed ledger contract; never create a second wallet. |
| 16 | Admin Mission Control | `/admin`, `/admin/godmode` | `src/pages/admin/Dashboard.tsx`, `src/pages/admin/Godmode.tsx`, admin panels | **PARTIAL.** Admin dashboard and God Mode foundations exist. Reconcile D01/M01 composition, queue, SLA/system pulse, entity inspection, logs, privileged action confirmation and audit/recovery. |
| 17 | Verification, moderation and platform management | `/admin/filmmaker`, `/admin/filmmaker-applications`, `/admin/studio-applications`, `/admin/godmode` | Filmmaker/Studio application screens, God Mode, security/provider/governance panels | **PARTIAL.** Existing verification workflows are reusable. Badge/achievement administration, Page verification, moderation role coverage, expiration/revocation and cross-surface public explanation remain open. |



## 2026-12-24 — Main-branch source refresh

- **Verified main HEAD:** `078594c1ea8fe85a89a6ef3e5240d936ecb3e994` at the time of this refresh.
- **Creator storefront correction:** the prior GAP entry for screen 5 was stale. The existing `/creator/$slug` route is implemented against canonical Page identity, `public_content_catalog`, published `page_storefronts` disclosures and the canonical `follows` edge. Its disposition is now PARTIAL rather than GAP. This source inspection does not prove live RLS behavior, visual parity or authenticated E2E.
- **Live destinations:** `/studio/live/destinations` and `/studio/live/targets` are present with creator OAuth and target/relay control-plane source. KICK/Twitch app registrations and a healthy relay service remain external operational dependencies; no simulcast is certified active.
- **CI evidence for this HEAD:** DeGame Live CI run `51675770790` completed successfully. DeGame Source Verification run `51675770796` passed lint, TypeScript, live/provider contract tests and production build at last observation; Cloudflare Worker SSR/route smoke was still running, so the aggregate source gate is not marked passed here.
- **Production safety:** the new OAuth migration remains committed only. No production schema, RLS, provider credentials, media, payment or migration-history mutation was performed. Public LIVE remains NO-GO.

## Original reference reconciliation

The 17 supplied references remain the design authority: M01–M10 and D01–D07. M06 and M07 intentionally represent the same live-room screen and must not create duplicate routes or services. The implementation must preserve each reference's distinct mobile/desktop composition, density and interaction intent. This route map is not permission to replace the references with a generic redesign.

## Organization Page architecture boundary

Current inspected source shows `/studio/page` is a private Studio-account workspace. It reuses the existing Studio account, verification, team membership, catalogue and earnings paths. The page itself documents the following as unavailable pending canonical Page contracts: public handle/storefront, follower graph, sub-Pages, claim/ownership transfer and Page-scoped payouts. Existing Studio accounts/channels must not be silently repurposed as a new Page identity, and existing wallets/ledgers must not be duplicated.

Before a Page implementation can claim end-to-end completion, its canonical model must define organization type, stable Page ID/handle, legal seller identity, owner and audited ownership transitions, tenant scope, team grants, verification subject, content/event ownership, follower relationships, analytics attribution and ledger ownership scope. Every user action remains attributable to that user's existing authenticated identity.

## Achievement and affiliate architecture boundary

No source-level evidence in this route audit establishes a complete shared badge registry, four independent server-calculated achievement tracks, plaque fulfilment state machine, Creator/Affiliate/Partner qualification engine or referral attribution/reversal subsystem. These are **not implemented/verified by the presence of a UI placeholder**.

- Trust, Paid and Merit remain independent badge classes; paid subscription state cannot imply verification.
- Audience, Tickets, Live and Watch are independent achievement tracks. A Page/studio can earn Tickets awards without live-broadcast activity.
- Bronze/Silver/Gold/Diamond thresholds and commission rates must be configuration-owned, never embedded in frontend/domain constants.
- Milestone eligibility must be server-calculated from authoritative records; virtual award issuance and physical fulfilment require audited state transitions.
- Referral attribution and commissions must use the existing financial journal/ledger, verified payment events, idempotency and refund reversals. No parallel wallet or client-calculated commission.
- Public display components should consume one canonical badge/achievement read contract across Creator storefront, Page storefront, event checkout, live room, chat and dashboards.

## Revised execution order

1. **P0 — 17-screen experience:** close route/component/reference gaps and deliver a navigable, responsive client-preview app using existing real contracts.
2. **P1 — Organization Pages:** canonical Page contract and public/management surfaces, reusing Studio identity, Auth, memberships, content and ledger where appropriate.
3. **P2 — Badge ecosystem:** shared Trust/Paid/Merit registry, qualification, admin lifecycle and consistent public display.
4. **P3 — Milestones and plaques:** four independent tracks, virtual awards, gallery and physical fulfilment.
5. **P4 — Creator progression:** Creator/Affiliate/Partner eligibility, tracker and reviewed fast-track applications.
6. **P5 — Referral affiliates:** fan/promoter links, codes, attribution, analytics, ledger credit/reversal and fraud controls.
7. **P6 — Integration:** close cross-surface wiring and provider/adapter boundaries.
8. **P7 — Testing:** complete authenticated role journeys, security denials, visual regression, accessibility and runtime acceptance.

Dependency note: P1–P5 may be developed as source contracts, UI and additive migration proposals where safe, but no feature may depend on unapplied schema or pretend a missing backend operation succeeded. Migration reconciliation is deferred to Lovable after credits refresh. Do not edit historical migration files, alter remote migration history, apply production DDL or weaken guards. Keep the exact blocker and evidence in governance for the Lovable handoff.

## Immediate next engineering slice

Start with the P0 screen that can be improved against existing contracts without creating schema dependencies. For each slice: inspect current source and backend contract, reuse existing service, implement one cohesive change, read back the exact main commit, run applicable static and functional tests, and record unavailable runtime/E2E checks honestly. Do not advance a slice under ADR-017 without its required evidence.


## 2026-12-16 — P0 viewer route resilience updates

- Home `src/pages/Index.tsx`: Live Now rail reads canonical public lifecycle; retry state distinguishes catalogue failure from a genuinely empty schedule. Commits `77bd10148b74b8e06897c6eb8480f002066d2a3d`, `e91708b53126047cd475554c1f5a712e819aa0a1`, `d7ad68b28a7bbe505f528a826fa85767ba755940`.
- Cinema `src/pages/Cinema.tsx`: live discovery filter also accepts canonical lifecycle `live`; commit `a4d30b97fbbefeb66269188d4935d4d1254bc1fc`.
- Event details `src/pages/MovieLanding.tsx`: fetch failure has a retry state distinct from a real missing/unpublished event; commit `e4c9f01a977eae378ccc502e37363bf678598ab5`.
- All source changes have exact GitHub readbacks. No local build, browser E2E, visual regression or runtime acceptance has been run; do not mark these screens complete.



## 2026-12-16 — P0 checkout catalogue adapter unification

- **Commit:** `ec46cfe2129c71906fb48863527f8f543b24eea7` — `src/pages/BuyTicket.tsx`.
- Removed the route-local casted `screeningCatalog` PostgREST client wrapper and reused the existing shared `fetchCatalogRows` integration adapter with the same canonical `public_screenings_catalog` fields and `slug/status` filters.
- Added AbortController cancellation on route unmount and retained Zod validation of the public screening and pricing contracts. Payment initialization, provider discovery, server-authoritative pricing and payment verification remain untouched.
- T1 exact source readback passed; blob `4ab52e6a2a411d1065a1b957ce83f112ea4ae75b`; diff confirms the local query wrapper is removed and shared catalogue adapter is used.
- T2/T4/T5 NOT RUN; no local build or checkout browser session in this connector context. T3: no schema change; uses the already-inspected public catalogue view.
- Disposition: [STATIC-VERIFIED] adapter reuse only. Checkout remains PARTIAL/UNVERIFIED; verified seller identity and seat hold/payment binding are not claimed complete.



## 2026-12-16 — P0 checkout catalogue failure/retry state

- **Commit:** `c12045aabb1cd653aa93d0805c1f4d86ca7162a6` — `src/pages/BuyTicket.tsx`.
- Checkout now distinguishes an unavailable/invalid catalogue or pricing contract from a genuinely missing/unpublished event. It offers retry and explicitly states that no payment has been started while event details are unavailable.
- Retry repeats the shared `fetchCatalogRows` adapter request; payment provider initialization and all payment mutations remain downstream and are not invoked by this retry.
- T1 exact source readback passed; blob `68b1b63947c466e7c953b2632ddbf2e2b1075fd6`.
- T2/T4/T5 NOT RUN at this exact commit; its GitHub quality/certification runs must be checked before considering the slice statically validated. No schema changes.
- Disposition: [STATIC-VERIFIED] only; checkout still PARTIAL/UNVERIFIED. Public verified seller identity and seat reservation/payment linkage remain unresolved backend contract requirements.



## 2026-12-16 — Checkout route state reset and seller-identity contract boundary

- **Commit:** 8bfe6b98434f34351b115770a47fa070a7201e13 — src/pages/BuyTicket.tsx. Route changes now clear the previous screening/error state and return to loading before resolving the new slug, preventing stale event data from remaining visible during navigation. T1 exact readback passed; blob 25b569d9a0f460fe13e68dfa335fbb2df704fba7.
- **Read-only PostgreSQL inspection:** no public creator/profile/organization/seller view exists in the inspected public schema. profiles is owner/admin-readable, creator_verification_cases is owner-readable, and studio_accounts is owner/admin-readable. These contain KYC/KYB, legal, banking and verification details and must not be exposed through a client-side workaround.
- Therefore P0 checkout's verified seller identity panel is BLOCKED pending a safe public seller-identity contract/projection that exposes only approved public fields and a verified state, not raw identity evidence. Do not query private profiles, verification cases or studio account financial/legal columns from public checkout.
- T2: Phase 2 Certification run 49920513670 for checkout changes has reported lint, typecheck and production build SUCCESS; browser E2E remains in progress at last check. Quality Gate run 49920513773: Edge Function contract/type checks SUCCESS; remote disposable DB job blocked by missing OIDC test environment; local migration replay still running at last check and is known to fail at the guarded metadata mismatch. Do not count those DB jobs as passing.
- T4/T5: authenticated checkout/seat lifecycle and independent runtime acceptance remain NOT VERIFIED.



## 2026-12-16 — P0 Cinema catalogue retry and truthful empty state

- **Commit:** 2e842f22a27d84ed5a380977a4b6218059442161 — src/pages/Cinema.tsx.
- Added a retry action for catalogue load failures. Retry clears stale rows, restores loading and reuses the same public catalogue queries.
- The page no longer displays “No published titles” or “No matching events” as if the catalogue were genuinely empty when the backend query failed.
- T1 exact source readback passed; blob e890a14a7c4a668dfb4785f4aa685c49e4df86db.
- T2/T4/T5 NOT RUN at this exact commit; GitHub Actions for the latest source commit must be checked. No schema change; same canonical public views.



## 2026-12-16 — Public discovery view security readback

- Read-only PostgreSQL inspection confirmed both public_screenings_catalog and public_content_catalog have reloptions security_invoker=true and security_barrier=true.
- The underlying screenings RLS SELECT policy for anon/authenticated permits only status=published, event_visibility public/unlisted, and invite_only=false. The content RLS SELECT policy permits only published content. Creator writes remain authenticated and creator-owned.
- This confirms the Home/Cinema Live Now and catalogue additions are using the existing intentionally public, RLS-filtered read surface rather than bypassing RLS through a view. No DDL or data writes were performed.
- This is a T3 contract/security readback only; it does not replace browser or authenticated user journey tests.



## 2026-12-16 — CI evidence for P0 checkout route reset

- Phase 2 Certification run 49920646615 checked out main at the checkout route reset commit 8bfe6b98434f34351b115770a47fa070a7201e13.
- Passed: lint, typecheck, production build, Playwright browser installation and credential-free public browser E2E.
- Failed only at the protected authenticated-test environment bootstrap step, “Load admin-managed test environment using GitHub OIDC”, because the DEGAME_CI_CONTROL_* test-control variables are empty. This is not evidence of an application-code failure, but it means authenticated E2E did not run.
- The workflow conclusion is therefore FAILURE / BLOCKED for full certification; do not report the checkout screen as fully tested or complete. Remote disposable DB and local migration replay jobs are tracked separately and remain blocked by the deferred migration/test-environment issues.



## 2026-12-16 — P0 Studio publishing truthful partial-success handling

- **Commits:** 2dfba809e6b7d62d7628a6030b3931f38da532ef and aea581d8e53c5df1bf48eb18223f10a22962dbe0 — src/pages/studio/StudioSubmit.tsx.
- Fixed a false-success path: when the canonical base-currency price update or manage-live-pricing operation fails after create_creator_screening has already created/published the screening, the UI now preserves the created screening identity, records an explicit setup warning, suppresses the generic success toast, and displays an amber warning state. It does not invite the user to resubmit and accidentally create a duplicate screening.
- This is honest partial-success reporting, not a fix to the underlying backend transaction boundary. The current RPC publishes before subsequent pricing/provider configuration; the public event may therefore exist while pricing is incomplete. A server-side atomic readiness/publish gate remains a Lovable migration/backend handoff blocker. Do not apply a schema workaround here.
- T1 exact readback passed for the source changes; latest blob 3a1caea500b528090953a7e30eec7dd2172b001f.
- T2/T4/T5 NOT RUN at this exact commit; CI must be checked. No database/schema changes.



- Follow-up commit 7e19aeccd048d897a2e62eaacc9c7d2324d7a7c8 clarifies that the existing server workflow has already published the event and instructs creators not to promote or sell it until pricing setup is corrected. Exact source readback passed (blob 72024faf6f8a65654163990879678ef6a171c5ab). No schema changes; CI run 49921412828 queued at last check.



## 2026-12-16 — P0 Studio screening pricing write boundary corrected

- **Commit:** 96888eb454b769a1e291323ba4132ea029f19ce3 — src/pages/studio/StudioSubmit.tsx.
- Removed the post-create client-side UPDATE against screenings.price_amount/price_currency/replay_price_amount/replay_price_currency. The existing SECURITY DEFINER create_creator_screening RPC already validates the authenticated approved creator and atomically inserts the canonical base_price/base_currency from p_location_pricing in the same screening creation transaction. Checkout Edge Functions and public catalogue consume base_price/base_currency.
- Read-only Supabase evidence: screenings has no creator UPDATE RLS policy; the existing RPC is the authorized create boundary. No public SQL functions or public views reference the legacy price_amount field. No DB writes or schema changes were made.
- Live-only manage-live-pricing remains in place for access model/replay settings, and its failure is still surfaced as a published-but-incomplete warning. This avoids an unauthorized/ineffective client update and removes a false legacy-price failure path.
- T1 exact source readback passed; blob 89c3827e1cbcbb06e733baf4ff1cbe070c119d57. T2/T4/T5 NOT RUN at this exact commit; check Actions. T3 read-only contract/security inspection passed.



## 2026-12-16 — P0 event creation preview

- **Commit:** 666036f14a472344183c66adcdbc150b4cb83499 — src/pages/studio/StudioSubmit.tsx.
- Added a responsive event page/pass preview to the existing creation step for live events and ticketed premieres. It derives artwork, title, description, date/time, device timezone and price from the creator's current form inputs and clearly labels itself as a preview, not a published event or valid ticket.
- No fake event data, backend calls, schema changes or new provider dependencies were added. Existing creator-screening RPC and pricing adapters remain authoritative.
- T1 exact source readback passed; blob 675e30eef073be47f69d0e860b8593a29db095f4. T2/T4/T5 NOT RUN at this exact commit; check CI. The underlying event creation flow remains PARTIAL pending authenticated lifecycle, timezone persistence and runtime testing.



## 2026-12-16 — CI evidence for Studio pricing boundary correction

- Phase 2 Certification run 49921677287 checked out the creator screening pricing boundary correction commit 96888eb454b769a1e291323ba4132ea029f19ce3.
- Passed: lint, typecheck, production build, Playwright browser installation and credential-free public browser E2E.
- Protected authenticated E2E setup failed at “Load admin-managed test environment using GitHub OIDC”; authenticated journeys did not run. This remains BLOCKED by the currently empty DEGAME_CI_CONTROL_* test-control environment and is not an application pass.
- DB replay/security verification remains separately blocked by the deferred migration replay guard and missing remote disposable test environment.



## 2026-12-16 — P0 accessibility audit fixes from real CI evidence

- The DeGame Quality Gate accessibility audit (run 49920513773, job 153857566943) identified one blocking color-contrast issue on Home Live Now: the “Happening now” label and “Explore live events” link used low-contrast primary/alpha text. Commit bd09d91c9d8c3fbb55c8826261f47a8f4285a88b changes these to high-contrast white text.
- The same audit reported moderate page-has-heading-one findings on the invalid Movie and Checkout test routes. Commits 2ddcce0d0ae9d9b67c6b1bcf05f517eeebaf09a8 and a6d8df551884c925f1edd901b02ec251f7a8de13 promote the unavailable/not-found page headings to h1.
- The invalid secure watch-link route reported missing main landmark, missing h1 and content outside landmarks. Commits e6f8791a9e2df5b0b0b526d0ccd3dba1b4c73f0a and 2c2bbd7dc6a824ea26e49e6684de3c34c6c07f55 add a page-level main landmark to loading/error/success states and an h1 to Access Denied.
- T1 exact source readbacks passed. Re-run accessibility is queued in Quality Gate run 49922402656 at last check; these changes are not yet certified until that run completes.
- No schema changes. Public browser E2E/authenticated test state remains separately tracked.



## 2026-12-16 — P0 Creator dashboard truthful data/error states

- **Commits:** 0d341885131f2ddae8a5bf3141420974c3c0d9ab and 6763497917a44355cef2874eaf7c6794dfc035ce — src/pages/studio/StudioDashboard.tsx.
- Content, screening and wallet-ledger query errors are now tracked independently. The dashboard distinguishes unavailable data from a genuinely empty creator catalogue or no scheduled events, marks affected metrics “Unavailable” rather than showing misleading zeroes, and provides a retry action. A failed request no longer looks like a new creator account with no titles or no earnings.
- Existing content ownership filter and the existing wallet_ledger source remain unchanged; no new ledger or wallet was introduced.
- T1 exact source readback passed; latest blob aab543dbabf5ac53f1e86c9cefadb23e534c1293. T2/T4/T5 NOT RUN at this exact commit; CI pending. No schema changes.



## 2026-12-16 — P0 Creator dashboard/catalogue scope and RLS gap

- **Commits:** 0d341885131f2ddae8a5bf3141420974c3c0d9ab / 6763497917a44355cef2874eaf7c6794dfc035ce / 038e17c731475f8481ef1dfe2d4d4f2d9b7ebbc1 — src/pages/studio/StudioDashboard.tsx; 33b3063e5c02587a6994fc01b3deea5476160396 — src/pages/studio/StudioMovies.tsx.
- Dashboard metrics now describe the actual published catalogue and screenings read scope, not an unverified total of all creator drafts. Query failures show unavailable states and retry rather than false empty data/zero earnings. Catalogue screen now explicitly states that it lists published titles only and that drafts/pending submissions are not exposed by the current creator read contract.
- T3 read-only PostgreSQL evidence: content SELECT policies for anon/authenticated expose published content only; there is no creator-owned SELECT policy for draft content. screenings has creator-owned SELECT via content ownership and public published-event SELECT. wallet_ledger has authenticated SELECT limited to auth.uid() = user_id or super admin. No policy or schema was changed.
- This means the existing browser queries cannot list unpublished creator drafts. Do not bypass RLS with client credentials or expose service-role data. Lovable's deferred migration/security work must add/reconcile an owner-scoped content read contract (or an approved authenticated Edge Function backed by service role) before drafts can be included. Current UI truthfully presents only the data actually available.
- T1 exact source readbacks passed; latest StudioDashboard blob fab01c35a8d0eb7ee2c8722c92d654666aa832fa; StudioMovies blob 39e52c5fa5c6a03bf2c074090ae45fa94f7b5ddd. T2/T4/T5 not yet verified for these commits; Actions queued.



## 2026-12-16 — P0 Wallet & Earnings truthful failure states

- **Commit:** 8703a35c2f7b218512a865e6596d8a8ec73939dd — src/pages/studio/StudioEarnings.tsx.
- Wallet balance RPC, withdrawal history and tip/gift ledger reads now report their errors independently. The page shows retry and “unavailable” states instead of treating failed reads as no earnings/no withdrawals/no contributions. Existing withdrawal RPC and creator-request-refund provider path are unchanged.
- The canonical wallet_balance_by_currency RPC and wallet_ledger remain the sole financial source; no duplicate wallet or ledger introduced.
- T3 read-only RLS inspection confirmed wallet_ledger SELECT is restricted to the authenticated user's own user_id (or super admin). No database changes.
- T1 exact source readback passed; blob 540231e1bcf0438a645c3dc96abccb0a9bc106ce. T2/T4/T5 not yet verified for this commit; CI pending.



## 2026-12-16 — P0 Team & Promotion workspace error and approval states

- **Commits:** ff6235cb2be5b48c0415ead2741c4da681b94f06 and 749a5953cf631b411d6489776bd83fa23ab451c3 — src/pages/studio/StudioTeam.tsx.
- Team workspace now tracks failures from Studio account discovery, invitations, team roster, event catalogue and banner requests; displays a retry action and does not silently interpret failed reads as zero seats or no members. Pending Studio approval is distinguished from a missing Studio account; team management remains locked until approval.
- Existing creator-onboarding Edge Function and stored role vocabulary remain unchanged. No role records, memberships, schema or provider configuration changed. Requested Page capability roles still require a future mapping to the existing Studio role contracts.
- T1 exact source readback passed; latest blob 4c0814873513337f4e2cbecf4909357274f60f90 (prior to the small pending-approval copy follow-up; follow-up commit 749a5953cf631b411d6489776bd83fa23ab451c3). T2/T4/T5 not yet verified; CI pending.



## 2026-12-16 — P0 Admin Mission Control dashboard currency and error integrity

- **Commits:** d52f95b6b3344f9406712e90781b2a78354f7ef1 and 819f643966d47d0e48ff1ba6f3a08a4907510abd — src/pages/admin/Dashboard.tsx.
- Replaced the hardcoded NGN/USD formatting with Intl currency formatting using each ticket's stored currency. Gross ticket sales are grouped and displayed by transaction currency rather than incorrectly summing NGN, USD and other currencies into one number. The label is explicitly “Gross ticket sales”; Creator net earnings remain in the canonical wallet/ledger surface.
- Ticket, screening, recent-ticket and submission query failures now produce unavailable states with retry instead of fabricated zero/empty dashboard data. “Non-completed tickets” replaces the inaccurate “Pending Tickets” count.
- T1 exact readback passed; latest blob ac4a5c329f6907c6208d6a3b44e05fe8a96e9e25. T2/T4/T5 not yet verified for these commits; CI pending. No schema changes.



## 2026-12-16 — P0 God Mode and Admin dashboard data integrity

- **Commit:** 13bfd49778a3b3587b1b03fb61bf6e45d2fc2b74 — src/pages/admin/Godmode.tsx. Privileged settings, profiles, roles, Studio accounts, screenings, audit trail, currency configuration and banners now track query errors and provide a retry action rather than silently showing empty control panels.
- **Commits:** d52f95b6b3344f9406712e90781b2a78354f7ef1, 819f643966d47d0e48ff1ba6f3a08a4907510abd and 500a8b0c9eebe17dd3f74a01fb751dfad175d170 — src/pages/admin/Dashboard.tsx. Admin ticket revenue is grouped by stored currency, formatted with Intl.NumberFormat, and clearly labeled gross ticket sales; query errors are unavailable/retry states, and snapshot metrics are no longer described as real-time.
- Existing privileged routes, AdminLayout authorization, settings mutation functions, and wallet adjustment Edge Function remain unchanged. No new role grants or schema changes.
- T1 exact source readbacks passed. T2/T4/T5 pending CI and authenticated admin journeys.



## 2026-12-16 — P0 verification and moderation queue integrity

- **Commit:** 3548fea1ea804e24c5238a42204d9b4515ad66b9 — src/components/admin/CreatorVerificationPanel.tsx.
- Verification queue loading now has explicit loading, failure and retry states; a failed queue read can no longer masquerade as “No cases in this queue.”
- Approve, reject, request-information, suspend and appeal-resolution actions now require an explicit reviewer reason of at least three characters. The previous implicit generic default reasons were removed, ensuring the authenticated admin's decision rationale is intentionally supplied and can be recorded by the existing admin-creator-verification Edge Function.
- Existing verification provider evidence, decision Edge Function, status lifecycle and audit persistence remain unchanged. No schema or role changes.
- T1 exact source readback passed; blob b564e6c81e748185cf05ddd635425b93f3ef2ec3. T2/T4/T5 pending CI and authenticated admin verification journeys.



## 2026-12-16 — Admin dashboard typecheck correction

- Earlier Phase 2 Certification runs 49923963375, 49923999553 and 49924142081 failed typecheck on the same Admin Dashboard issue: the ticket currency column is nullable but was passed directly to Intl.NumberFormat.
- Commit 70169b98f55eab2eaac34a6baa82d42e54085591 now renders “Currency unavailable” when a ticket has no stored currency rather than inventing a fallback. Exact readback passed (blob c4a2519fd328f2edfb731a1e7d36882bbdcd114a).
- New Quality Gate run 49924327592 is queued at last check; typecheck/build/accessibility are not yet re-certified after this correction.



## 2026-12-16 — P0 Live broadcasting/control-room reliability

- **Commits:** 5d9ce659ffc453f68599044a75606ecc3fdbd75d / bc9946df833a57fd792aa999aa1b54e2ae00d309 / f0faea51bd891e97e6972589d2880cf8887eba5c / 3073e8ebc74978fffef957e70e35d0d22410e4ce / 534b61a7da89f317cb205b56293b954ad17dda1c — src/pages/studio/StudioLive.tsx.
- Added explicit event-list loading/error/retry states and provider lifecycle loading/error states. Encoder provisioning is disabled until the selected event's provider-controlled lifecycle is successfully read.
- Status labels now derive from the existing broadcast_lifecycle_status enum (DRAFT, SCHEDULED, WAITING_FOR_ENCODER, ENCODER_CONNECTED, LIVE, ENCODER_DISCONNECTED, ENDING, PROCESSING_REPLAY, REPLAY_AVAILABLE, PUBLISHED_VOD, ARCHIVED, PROVISIONING_FAILED, REPLAY_FAILED, CANCELLED), rather than presenting local browser state as provider truth.
- Event selection is locked while encoder credentials are active so the control room cannot accidentally switch away from the stream it must end. Recovered already-provisioned streams no longer produce a false “credentials issued” success toast; the one-time key limitation is explicit. Successfully saved pricing is reflected in the current event state only after the backend confirms success.
- Existing media-provider-control, manage-live-pricing and get_my_live_stream_lifecycle contracts are reused. No streaming provider hardcoded, no schema changes, no credentials exposed.
- T3 read-only PostgreSQL enum inspection confirmed the lifecycle values above. T1 exact source readback passed; latest StudioLive blob 41c4c6217869e9108a0797c62a8a3ffd63d816e3. T2/T4/T5 pending CI and authenticated provider/encoder journeys.



## 2026-12-16 — P0 Creator screening schedule resilience

- **Commit:** bc236bd708780d72582740a294e57506b2bf8c1e — src/pages/studio/StudioScreenings.tsx.
- Screening and owned-content reads now distinguish query failures from a genuinely empty published screening list. Added retry, cancellation on unmount and truthful empty-state wording scoped to published approved content.
- Existing creator ownership filters, screening lifecycle controls, EventCommerceSettings and EventInvitations are unchanged. No schema or provider changes.
- T1 exact source readback passed; blob 3fff4db3327f2e05667e504d37c4f311b14b202e. T2/T4/T5 pending CI and authenticated creator lifecycle tests.



## 2026-12-16 — P0 Checkout seat-selection backend boundary

- Read-only PostgreSQL inspection of the existing seat system: reserve_screening_seat is SECURITY DEFINER but requires auth.uid(), exactly one ticket/order binding, and a 1–20 minute hold. Pending guest/live payment order references are validated before a held reservation is inserted. Active held/confirmed seats are protected by the partial unique index on (screening_id, seat_id).
- screening_seats SELECT is authenticated-only; screening_seat_reservations SELECT is owner/host-only. Anonymous checkout cannot read a seat map or reservation occupancy under the current RLS policies.
- No confirm/release/expiry SQL functions or reservation/payment-order triggers were found in the inspected public schema. The only relevant payment-order trigger found synchronizes early-bird reservation state; it does not finalize seat reservations.
- Therefore seat selection cannot safely be bolted onto BuyTicket as a client-only UI: there is no public seat availability projection, and the current payment lifecycle does not expose a complete hold→payment→confirm/release contract. Do not create held seats that can remain unconfirmed or expose other users' reservation rows. Lovable's deferred migration/backend work must reconcile a safe public availability projection plus idempotent payment finalization/reversal before checkout seat selection is enabled.
- No schema or data changes were made.



## 2026-12-16 — P0 Creator/Studio upgrade fee configuration

- **Commits:** 0ec8528bdb11e74350fcd6656919f89a76765af7 and 048abdb58fa0c03a73643fe7f2e38d64a957c0be — src/components/studio/TierUpgradeCard.tsx.
- Removed hardcoded Creator 10% / Business 7.5% fee copy and now read the existing public platform_settings.commission_rates configuration through the existing Supabase integration. Values are schema-validated and formatted with Intl.NumberFormat; tier submission is disabled if the current configuration cannot be verified, with retry available.
- Removed hardcoded NG registration/bank-country defaults; applicants must enter the actual registration and bank country rather than inheriting an assumption.
- Read-only PostgreSQL confirmed commission_rates is marked public and currently contains the configured creator/business fractions. No settings were changed.
- Existing Studio account RPC, KYB upload, verification provider adapter and account submission lifecycle remain unchanged. No duplicate commission registry or provider.
- T1 exact source readback passed; latest blob 6dfafbd1dfd99b0fd498e37f32c8f23c0c03027c. T2/T4/T5 pending CI and authenticated upgrade journeys.



- Follow-up commit 456ce8c94e41fd75e5f387c176be36cb6724748a distinguishes automated business-provider verification failure from successful activation and ordinary pending review. If the provider call fails or returns an invalid contract, the UI now warns that verification was not granted instead of displaying a success toast. Exact source readback passed (blob 2d1ea0e099d1550dd4116fecc3e613294c2399ce).



## 2026-12-16 — Creator dashboard financial source unification

- **Commit:** 9ec144e2c1736b98f70acdd77bc5ec9e5e844094 — src/pages/studio/StudioDashboard.tsx.
- Replaced the dashboard's direct wallet_ledger sales-only aggregation (which omitted refund/reversal/withdrawal effects) with the existing wallet_balance_by_currency RPC, and renamed the metric to “Available balance” using the RPC's withdrawable amount grouped by transaction currency.
- T3 read-only PostgreSQL inspection confirmed the RPC filters wallet_ledger by the requested user_id and enforces _user_id = auth.uid() or super-admin; it subtracts non-rejected/non-failed withdrawals and separates escrow from withdrawable balance. No new wallet, ledger or balance calculation introduced.
- T1 exact source readback passed; blob 1663114c0970c7133ad816d60567068001465b16. T2/T4/T5 pending CI and authenticated dashboard journeys.



## 2026-12-16 — P1–P5 backend contract inventory (read-only)

- Read-only public-schema inventory found no base tables with names/contracts for organization Pages, Page followers/sub-Pages/ownership claims, badge registry, achievement/milestone tracks, plaques/fulfilment, referrals or affiliate attribution.
- Read-only function inventory found no public Creator storefront/profile, organization Page or achievement/referral RPC contract. Existing studio_accounts and creator verification are the current Studio onboarding/identity foundation, not a canonical multi-type organization Page model.
- Therefore P1–P5 cannot be delivered as connected, secure functionality on the current deployed schema without additive backend contracts. A frontend-only implementation would be disconnected/fake and violates the founder's completion standard. Do not create client-side mock registries, localStorage-based achievements, or a second wallet/commission ledger.
- The founder has explicitly deferred migration reconciliation and final schema work to Lovable. Keep P1–P5 queued behind Lovable's certified additive schema/backend contract work. Source-level UI/contract design can be prepared later, but must not be presented as functional until the deployed contract exists and passes ADR-017.
- No DDL, data writes, migration edits or project changes were performed.



## 2026-12-16 — Latest product-source CI evidence

- Phase 2 Certification run 49925919618 checked out the Creator dashboard canonical-balance commit 9ec144e2c1736b98f70acdd77bc5ec9e5e844094, which includes the preceding Studio, Admin, Team, Earnings, Live control-room, TierUpgradeCard and verification-queue source changes.
- Passed: lint, TypeScript typecheck, production build, Playwright browser installation and credential-free public browser E2E.
- Failed at the protected test fixture bootstrap step “Load admin-managed test environment using GitHub OIDC”; authenticated E2E was skipped. This remains a CI fixture/control-plane blocker, not an application-code pass.
- DeGame Quality Gate run 49925919727 is queued for accessibility and database/local migration checks at last check. No accessibility or DB certification is inferred from the Phase 2 run.

## 2026-12-19 — Founder-confirmed 17-screen + Obi E2E target

All 17 screens in this audit are required implementation targets. M01–M10/D01–D07 remain the visual authority; M06/M07 are duplicate reference confirmations for one live-room implementation. Use the 22-step [Obi case study](./OBI_END_TO_END_CREATOR_CASE_STUDY.md) as the cross-screen integration spine while retaining independent persona and negative/security/accessibility coverage.

Per-screen completion requires reference-to-source visual reconciliation at desktop and mobile; real canonical data/services; every control wired to authorized server-side actions; persistence/read-back; truthful operational, error, retry, denial, revocation and expiry states; role/tenant boundaries; auditability; accessibility; and applicable ADR-017 T1–T5 + PG evidence. Screenshots, route presence, mocks and CI status alone do not pass. Use Premiere Night tokens: dark charcoal, Admin-configurable `brand.primary`, red LIVE/critical semantics, restrained gold premium accents. The current baseline and ordered mobile/A2 gates remain binding. This addendum accepts scope only; no screen is marked complete.


## 2026-12-19 — Screen 2 event-timezone rendering refinement

- `src/pages/MovieLanding.tsx` now selects and validates the existing `public_screenings_catalog.event_timezone` field, carries it through the typed screening model and formats the scheduled date/time in the event's configured IANA timezone. If the stored timezone is invalid or absent, the formatter safely falls back to the viewer's runtime timezone; malformed dates display a neutral date-to-be-announced label.
- Live PostgreSQL read-only inspection confirmed `event_timezone` exists on `public_screenings_catalog`; the view currently exposes five published upcoming screenings. No database or data changes.
- Commit `60c6195904452a75e27f5b53a6bbcb5a560960c4`; exact-commit source read-back passed. Local static/build, browser visual, authenticated T4 and runtime T5 checks were not run. Screen 2 remains PARTIAL/uncertified.


## 2026-12-19 — DEG-17-OBI-001A home/discovery slice

- **Screen:** 1 — Home and discovery. **Obi mapping:** step 1 (discover DeGame), with the homepage also serving as the entry point for viewer discovery in steps 2–4.
- **Commit:** `a23036f4701ba1164bd2966a168c20c0a51a9f50` — `src/pages/Index.tsx`.
- Removed the hardcoded Unsplash hero fallback. The hero now uses a banner/poster only when supplied by the canonical catalogue record; otherwise it renders a local cinematic charcoal gradient. No external image provider/URL is embedded in the product source.
- Exact commit read-back matched blob `1fbcb78e13e82406544107e6e372fa48baa50c5b`; verified the hardcoded Unsplash URL is absent and the catalogue-driven hero path remains.
- Live DB read-only check: PostgreSQL 17.6, 283 migration records; `public_screenings_catalog` and `public_content_catalog` exist. No schema change was needed or applied for this source-only slice.
- **Disposition:** PARTIALLY IMPLEMENTED / UNVERIFIED. No local lint/typecheck/build, browser visual comparison, authenticated E2E or runtime/device check was executed in this connector run. This is a narrow hardcoding-removal slice, not screen completion.


## 2026-12-19 — Screen 2 formatter implementation increment

The event-timezone formatter is now shared at `src/lib/events/format-screening-date.ts` and consumed by `src/pages/MovieLanding.tsx`. The focused Playwright spec `tests/e2e/event-timezone.spec.ts` covers Africa/Lagos event-time display, invalid IANA timezone fallback and malformed timestamps. Commits: `817e4222ecae96900f40cb6ee38b94b3601b62fc`, `78556eed090699aef62bc7ae7c3be2ecb210733b`, `42f234d0c7bf44a3f123afe8ac0cad1a586a637c`. Exact source read-back passed. The live database contract was checked read-only; no migration was needed. The tests have not been executed and lint/typecheck/build/browser runtime remain unverified. Screen 2 remains PARTIAL / UNVERIFIED, not complete.

## 2026-12-19 — DEG-17-OBI-001C Home semantic surface tokens

- Screen 1 Home/discovery: replaced the Home live-rail and cinematic hero's literal charcoal/black background utility values with the existing semantic `background` and `card` surface tokens. Catalogue-supplied artwork remains the only hero image source; the gradient remains the fallback.
- Source commit: `dfeba5547dee4297f2ccab5efe8253507c6d4c84`; exact read-back blob: `38cbc9ce0d9f3ed6b6632364cb026a185e249d3f`.
- T1 exact main-branch read-back PASS. T2 NOT TESTED (no local lint/typecheck/build execution); T3/PG NOT APPLICABLE (no DB contract changed); T4 NOT TESTED; T5 NOT TESTED.
- Disposition: PARTIALLY_IMPLEMENTED / UNVERIFIED. No visual parity or runtime acceptance is claimed.

## 2026-12-19 — DEG-17-OBI-001D event comment locale correction

- Screen 2 event-detail comment timestamps now use the viewer's runtime locale rather than a hardcoded `en-US` locale.
- Source commit: `bc07cc9d3d1bb8d7aae0b252241e756d72b04fe7`; exact read-back blob: `61428ebf1b1ed56152a5c4c74577ae394b038a6f`.
- T1 exact main-branch read-back PASS. T2 NOT TESTED; T3/PG NOT APPLICABLE (presentation-only); T4/T5 NOT TESTED. No database or provider changes.
- Disposition: PARTIALLY_IMPLEMENTED / UNVERIFIED; verify locale rendering in browser/runtime as part of Screen 2 acceptance.

## 2026-12-19 — Batch continuation: DEG-17-OBI-003A–003E and DEG-17-OBI-004A–004C

**Execution cursor:** Screen 3 checkout and Screen 4 live viewing room; eight source slices implemented on `main`. All eight remain PARTIALLY_IMPLEMENTED / UNVERIFIED pending ADR-017 local/static, functional and runtime execution.

### Screen 3 — Checkout / ticket purchase

- `DEG-17-OBI-003A` — `src/pages/BuyTicket.tsx`: distinguish payment-method loading, genuine no-provider-available state and service/schema/network failure. Added retry and safe catch/finally handling. Commit `9d0e5ace814055108e94839f8f91e1ecb920e7f2`; blob `07b2498efeb0e3ee22d2610d02b03746021d25b0`.
- `DEG-17-OBI-003B` — same file: explicit wallet-balance loading/error state, retry and disabled wallet payment until the live balance is confirmed; normalize returned currency comparison. Commit `3ae5ddb794378e86523c8aa2ef4deeb348e94996`; blob `aeb92f83ec2181ef4ab2daa056004e0643d34a44`.
- `DEG-17-OBI-003C` — same file: accessible payment method group and pressed-state announcements for wallet and external payment choices. Commit `902fddf89e3ce05f3857546794ad2bec00718272`; blob `66d0519e8505f30d70c59e7d9b90490628978c02`.
- `DEG-17-OBI-003D` — same file: use the existing Zod email schema to gate the email-to-payment transition; add required/autocomplete/invalid semantics and inline error. Commit `6c2db424a0b413f65b52fbcc12727c47c0a90fcd`; blob `fa9ad58c6d1fd18c97cdeee567b476920a1ec5b2`.
- `DEG-17-OBI-003E` — same file: receipt now displays the server-confirmed charge amount/currency rather than reusing the pre-checkout estimate, and email-delivery copy no longer incorrectly claims a missing configuration when delivery is simply unconfirmed. Commit `45f6c9056456dac0d3361b263f42c80f22d83fb1`; blob `2376fca43060b7b98b93f0172694edebdf64610e`.

### Screen 4 — Live viewing room / community

- `DEG-17-OBI-004A` — `src/pages/LiveWatch.tsx`: clear prior stream summary/community ownership state immediately when the route stream changes; destroy fatal HLS player instance and clear its ref before presenting the retry state. Commit `c8dd656194f85f35fc1b12fd950e27049bf803fd`; blob `54b22b4a1beae3f4f1829972573db17ca6755482`.
- `DEG-17-OBI-004B` — `src/components/events/LiveCommunityPanel.tsx`: stop exposing raw database/network error text in the viewer UI; log technical details and show a safe retryable community error. Commit `672faad96daa13806a1d65ffb27725d5e632c643`; blob `47d212814156f9a2bf1cced8577c62dfee497355`.
- `DEG-17-OBI-004C` — same file: seat map controls now announce seat label and reserved/available/active-ticket-required state to assistive technology. Commit `a12915cc3fce5bd98cf2457715c636cb0afdd210`; blob `d1435536531950fbb27f0298ae88280083fcf267`.

### Verification and live contracts

- **T1:** PASS for exact source read-back at each commit/blob listed above.
- **T2:** NOT TESTED — no local npm/lint/typecheck/build execution available through the connected GitHub interface. No CI run treated as acceptance.
- **T3/PG:** READ-ONLY PASS for existing live checkout/community contracts. PostgreSQL 17.6; migration ledger 283. Confirmed existing `screening_tickets`, `tickets`, `guest_payment_orders`, `live_payment_orders`, `screening_seats`, `screening_seat_reservations`; existing `reserve_screening_seat` function; active reservation uniqueness on `(screening_id,seat_id)` for held/confirmed; authenticated SELECT policy limited to owner or host; authenticated table privilege is SELECT only. No DDL, data writes or migration required by these source-only increments.
- **T4:** NOT TESTED — focused checkout/live-community functional and authorization workflows not run.
- **T5:** NOT TESTED — no browser/device runtime execution.
- **Database/migration:** none applied or required for these eight presentation/client-state changes.
- **Open Screen 3 contract:** seat selection/hold is not yet wired into checkout. Live `reserve_screening_seat` requires authenticated `auth.uid()` and exactly one verified ticket/pending-order binding. Do not create a guessed guest flow or claim a hold. Trace the existing pending-order/auth path before adding checkout seat selection. Preserve the server's atomic uniqueness contract.
- **No screen/Obi step certified.** Screens 1–4 remain partial until full T1–T5 + PG evidence. Creator/Page storefronts remain gated by canonical Page ownership/publication contract.



## 2026-12-19 — Screen 2 event-route transition refinement

`DEG-17-OBI-002A` committed `src/pages/MovieLanding.tsx` change `3f081455097770d0b47a97daba4392630e0b295a`: event comments, draft input and notify-me confirmation are reset when the event slug changes. This prevents previous-event state from persisting during navigation. Exact blob read-back PASS. Static/build, browser transition and runtime checks remain NOT TESTED; Screen 2 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 2 premiere notification refinement

`DEG-17-OBI-002B` updates `src/pages/MovieLanding.tsx` to validate a trimmed email address (max 255), expose accessible email input semantics, serialize submissions, and show an explicit retryable failure state. Duplicate `(screening_id,email)` remains treated as already subscribed. Source commit `af0ae2665b09fdcbd165b832c3af4a4fa646f77a`; exact blob `7540d135d0f7927814226c1346a287174e9c6ee4` read-back PASS. Live PG read-only inspection confirmed the existing table/index/insert policy; no DB mutation. T2/T4/T5 not tested; Screen 2 remains partial/unverified.


## 2026-12-19 — Screen 2 comment loading refinement

`DEG-17-OBI-002C` adds a retryable comments-unavailable state and prevents a query failure from being rendered as an empty comments list. Commit `31ad14a4a0a3165c4d657d2057876745e626c58c`; exact blob `cfe9057b9544c8697abaae227ee72e43e55a7a6a`. Read-only live PG check found anon/authenticated have no SELECT privilege on `screening_comments`, although an RLS SELECT policy exists; no privilege change was made. Explicit approval is required before granting SELECT, and RLS must remain authoritative. T2/T4/T5 not tested; Screen 2 remains partial/unverified.


## 2026-12-19 — Screen 2 comment form accessibility

`DEG-17-OBI-002D` adds explicit accessible names, required semantics and nickname autocomplete to the comment form in `src/pages/MovieLanding.tsx`. Commit `2db53fabefcfa8968ef56aa991eaaba56e38d287`; exact blob `12b32a13fce8f718f883dec91d090ca60559cb9f` read-back PASS. No database/API/provider change. T2/T4/T5 not tested; Screen 2 remains partial/unverified.


## 2026-12-19 — Screen 2 semantic schedule

`DEG-17-OBI-002E` wraps the localized event schedule in semantic `<time dateTime>` markup in `src/pages/MovieLanding.tsx`. Commit `749706251f83afabdf0f4e97efd50b2bb0002986`; exact blob `c461c900f6aae3132ddda1bba160743229997f32` read-back PASS. No DB/API change; T2/T4/T5 not tested. Screen 2 remains partial/unverified.


## 2026-12-19 — Screen 2 cancellation/refund truthfulness

`DEG-17-OBI-002F` removes the unsupported statement that all ticket holders have already been refunded when an event is cancelled. `LifecycleBanner` now tells viewers to check their ticket/order for the latest refund status. Commit `1d27cbf5a5902e69e252f59bbde8c27965f3c09f`; exact blob `9d6f5c4f901b7708412fcde7aeb3b1bc2debe23d` read-back PASS. No financial mutation; T2/T4/T5 not tested.


## 2026-12-19 — Screen 2 waitlist state isolation

`DEG-17-OBI-002G` resets `LifecycleBanner` waitlist state when the event changes and ignores stale async completion from a previous event. Commit `c59f021ac2f0e26e7bf0bea3ec0cf10f184918cf`; exact blob `e6ee71a35b673e816719b831a957ea7eefd0c4ec` read-back PASS. No database mutation; existing unique index and insert policy were verified read-only. T2/T4/T5 not tested.


## 2026-12-19 — Screen 2 event media URL boundary

`DEG-17-OBI-002H` validates event media sources as absolute HTTPS URLs before rendering poster, banner, trailer, cast and gallery assets. Invalid/unsafe schemes are suppressed. Commit `1753363317b16563bd9b2008b731599fb0f27e00`; exact blob `9a35974bd7db157a2432e8ff45d10f266c2c1a3b` read-back PASS. No DB/API contract changed; T2/T4/T5 not tested. Add URL allow/deny tests and browser validation before acceptance.


## 2026-12-19 — Screen 2 route-scoped async state

`DEG-17-OBI-002I` protects the event notification request from stale completion after route changes, resets notification state and closes any open trailer dialog when the event changes. Commit `fd15989f314e26891947707d97b0761fae24b58f`; exact blob `b3a1f75501cf3c6c6a75ccd28c92aa1b13a54558` read-back PASS. No DB mutation; T2/T4/T5 not tested.


## 2026-12-19 — Screen 1 Home event-timezone parity

`DEG-17-OBI-001E` adds a shared event-time formatter and tests, then updates Home to select `public_screenings_catalog.event_timezone` and display each premiere in its configured event timezone. Exact read-backs PASS: formatter blob `0cd407fe3684c9fd82e9f469fb2249451d501f23`, test blob `11144acab019a6e8c96066984915ec2151247e90`, Home blob `56978ac972833b1f29b88238d7446d834bdc4990`. Live PG confirms the field exists. Playwright/build/browser runtime not executed; Home remains partial/unverified.


## 2026-12-19 — Screen 1 Home lifecycle truthfulness

`DEG-17-OBI-001F` updates Home upcoming/featured rails to exclude non-upcoming lifecycle records even when their scheduled timestamp is in the future. Commit `b56e5b4f029b9cae4f2083d923a6691a171603a9`; exact blob `10177da15edcb0d2de24e084bef402ac19f1bbec` read-back PASS. Live catalogue lifecycle field was confirmed read-only; no DB mutation. T2/T4/T5 not tested.


## 2026-12-19 — Screen 2 content screening timezone refinement

`ContentLanding` now reads the existing `event_timezone` field and renders screening dates through the shared timezone-aware formatter in semantic `<time>` markup. Commit `3a0b233ef87c94b2971c8d5bd82d9f3b130d1791` (exact read-back PASS). Live PG read-only confirms the field contract. Static/build, browser and runtime verification remain NOT TESTED; Screen 2 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 2 content media URL boundary

`ContentLanding` now rejects malformed, non-HTTPS and relative poster/trailer URLs before rendering them. Commit `fd67b6e4767cf7371e7c4125f389e13e5bc21ce8` exact read-back PASS. No DB change. URL allow/deny tests and browser/runtime verification remain NOT TESTED; Screen 2 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 8 Studio Create submission recovery

`StudioSubmit` now guards duplicate in-flight submissions and catches rejected asynchronous operations, always resetting the submitting state. Ambiguous results direct creators to check My Content before retrying. Commit `43058cf898df50f9df5f1f45110cdb58933329ea` exact read-back PASS. No DB change; T2/T4/T5 NOT TESTED. Screen 8 remains PARTIAL / UNVERIFIED. The create-screening-before-pricing publish-order issue remains a separate blocker.


## 2026-12-19 — Screen 8 Studio title-field accessibility

The Studio Create title input now has an associated label, `aria-invalid`, and an `aria-describedby` link to its inline error alert. Commit `53beb8a8ed14fdd2bc2d6e7e995b80d326aacd66` exact read-back PASS. Accessibility/runtime checks NOT TESTED; Screen 8 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 8 rights declaration accessibility

The Studio Create rights scope, ownership, holder, exclusivity, territory and prior-screening controls now have associated labels/IDs; required scope is exposed to assistive technology. Commit `cbb330284b9ded8b2bb5617570ac934f5e164540` exact read-back PASS. Axe/keyboard/screen-reader/runtime checks NOT TESTED; Screen 8 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 8 creation progress accessibility

The Project/Assets indicator in `StudioSubmit` now has a labelled progress group and announces the current step with `aria-current="step"`. Commit `773fa5712af57876fd74ed88abdb128cf73f1d15` exact read-back PASS. Accessibility/runtime checks NOT TESTED; Screen 8 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 8 Creator identity gate failure semantics

The Studio submission gate now distinguishes profile-query failure from a confirmed non-verified identity and fails closed in both cases with accurate messaging. Commit `446856b3582909b352df25989be6051df7e8ca4c` exact read-back PASS. PG read-only confirms `profiles.kyc_status` exists and authenticated SELECT privilege is present; row-level behavior not tested. Screen 8 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 9 event schedule/pricing accessibility

Studio event date/time, admission price, replay price and replay-window controls now have associated labels; admission model is labelled and price errors are announced. Commit `a46ddd4f9d1fb6c2c223187437abe7bc8ab6ea9d` exact read-back PASS. Keyboard/axe/browser tests NOT TESTED; Screen 9 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 10 encoder provisioning failure recovery

The Studio Live setup now catches rejected provisioning calls and tells the creator to refresh event status before retrying, while preserving the existing idempotency key and provider capability boundary. Success copy is provider-neutral. Commit `27300d6906dd972afc0d4b7303f1ae0263e81691` exact read-back PASS. Real provider, timeout/retry and runtime verification NOT TESTED; Screen 10 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 10 encoder request isolation

Studio Live encoder provisioning now ignores stale asynchronous results after the creator starts a new production and preserves the active request's loading state. Commit `ee129150ef5e8648e046367abdb97331879f917d` exact read-back PASS. Race-condition and runtime tests NOT TESTED; Screen 10 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Batch slice index (source read-back only; acceptance unverified)

| Slice | Route/surface | Source commit | Disposition |
|---|---|---|---|
| DEG-17-OBI-002J | `/content/:id` — screening timezone display; `src/pages/ContentLanding.tsx` | `3a0b233ef87c94b2971c8d5bd82d9f3b130d1791` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-002K | `/content/:id` — HTTPS-only poster/trailer sources; same file | `fd67b6e4767cf7371e7c4125f389e13e5bc21ce8` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-008A | `/studio/create` — async submission failure recovery; `src/pages/studio/StudioSubmit.tsx` | `43058cf898df50f9df5f1f45110cdb58933329ea` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-008B | `/studio/create` — title field accessibility; same file | `53beb8a8ed14fdd2bc2d6e7e995b80d326aacd66` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-008C | `/studio/create` — rights declaration control accessibility; same file | `cbb330284b9ded8b2bb5617570ac934f5e164540` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-008D | `/studio/create` — progress step semantics; same file | `773fa5712af57876fd74ed88abdb128cf73f1d15` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-008E | `/studio/create` — identity lookup failure distinction; same file | `446856b3582909b352df25989be6051df7e8ca4c` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-009A | `/studio/create` — event schedule/admission/replay control accessibility; same file | `a46ddd4f9d1fb6c2c223187437abe7bc8ab6ea9d` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-010A | `/studio/live/manage` — encoder provisioning failure recovery; same file | `27300d6906dd972afc0d4b7303f1ae0263e81691` | PARTIAL / UNVERIFIED |
| DEG-17-OBI-010B | `/studio/live/manage` — stale encoder request isolation; same file | `ee129150ef5e8648e046367abdb97331879f917d` | PARTIAL / UNVERIFIED |

All ten slices have exact-source read-back. T2/T4/T5 were not run; T3/PG was read-only for the two applicable schema contracts and not applicable to the remaining source-only changes. No migration, database write, provider activation or deployment occurred.


## 2026-12-19 — Screen 11 control-room lifecycle polling

The Studio Live control-room lifecycle poll now skips interval ticks while a prior RPC request is still in flight, preventing overlapping status calls during slow responses. Existing provider-authoritative lifecycle RPC and effect cleanup are preserved. Commit `5d2e373e08ab345c326627f42d44b9d176e95446`, exact read-back PASS. Static, delayed-RPC, authenticated and browser/runtime tests NOT TESTED; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 broadcast lifecycle accessibility

The provider-confirmed lifecycle badge is now a named polite, atomic status region so assistive technology can announce state changes without focus movement. Commit `f324b66e89b6c7bd3ff895384ea4f4a01e705329` exact read-back PASS. Screen-reader/axe/browser verification NOT TESTED; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 control-room action failure recovery

Pricing-save and stream-termination transport failures now have explicit recovery messages and stable diagnostics. The UI does not claim a price change or stream end when the request outcome is ambiguous, and it preserves the encoder grant until provider confirmation. Commit `d14f6cc4a202db3232ed169c46acb9b8f394b067` exact read-back PASS. Static, network-failure and runtime tests NOT TESTED; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 event selector accessibility

The Creator event selector now has an associated visible label and stable trigger ID. Commit `175eb604e262d8f068cde85fc48ee8c8591712e5` exact read-back PASS. Keyboard/screen-reader/browser verification NOT TESTED; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 Live Control Room navigation

The Studio sidebar Live Control Room item now navigates to the existing `/studio/live/manage` control-room route instead of the legacy `/studio/live` create-flow redirect. Commit `b5abc4503168a277e3d8cfef028c934bd4089ac1` exact read-back PASS. Route/authenticated/browser tests NOT TESTED; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 encoder provisioning ambiguity

Studio Live now describes rejected provisioning requests as unconfirmed, retains the existing request key, and asks the creator to refresh provider status before retrying. Commit `0d0349ebcba0b18f6da4ca0e5117d17a42d76263` exact read-back PASS. Provider timeout/idempotency and browser/runtime tests NOT TESTED; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 recoverable stream stop after reload

The control room can now stop an existing stream after page reload even though its one-time encoder grant is no longer in browser state. The server resolves the stream by selected screening and authenticated creator ownership, preserving the original stream-ID contract and never reissuing credentials. Backend commit `db83bbe9c6f3c8b5d7b2e9ed23ad1e3e7e522903`; frontend commit `0cddae1d4bc7a39a55b75738529a099a30dcdf95`. PG read-only confirms existing `live_streams.screening_id`; no migration or grant change. T2/T4/T5 NOT TESTED; function not deployed; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 authoritative stream timing

The control room now displays provider-confirmed start/end timestamps and reconnect-grace expiry when disconnected, using semantic time elements and suppressing invalid/missing values. Commit `81f73775b0ccbbbfd9a1d075aba12b5c66f957a4` exact read-back PASS. Timestamp/null rendering and browser tests NOT TESTED; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 encoder credential accessibility

The encoder server URL and one-time stream-key inputs now have associated visible labels and stable IDs; password masking and one-time credential handling remain unchanged. Commit `fdbd4f6b31b7879eb2711dac91bab307c9241b47` exact read-back PASS. Accessibility/runtime checks NOT TESTED; Screen 11 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 11 ten-slice source batch

- Commits: 011A `5d2e373e08ab345c326627f42d44b9d176e95446`; 011B `f324b66e89b6c7bd3ff895384ea4f4a01e705329`; 011C `d14f6cc4a202db3232ed169c46acb9b8f394b067`; 011D `175eb604e262d8f068cde85fc48ee8c8591712e5`; 011E `b5abc4503168a277e3d8cfef028c934bd4089ac1`; 011F `0d0349ebcba0b18f6da4ca0e5117d17a42d76263`; 011G `db83bbe9c6f3c8b5d7b2e9ed23ad1e3e7e522903`; 011H `0cddae1d4bc7a39a55b75738529a099a30dcdf95`; 011I `81f73775b0ccbbbfd9a1d075aba12b5c66f957a4`; 011J `fdbd4f6b31b7879eb2711dac91bab307c9241b47`.
- All ten source commits read back exactly. No build, Deno, unit, browser, authenticated, provider or device tests were run. Live PG checks were read-only; no schema changes or function deployment.
- Screen 11 remains PARTIAL / UNVERIFIED. The source improvements do not provide the missing reference capabilities (live preview, destination health, ingest/audio metrics, moderation/chat/polls); these need authoritative provider/API contracts and separate verification.


### Screen 11 batch slice index

- `DEG-17-OBI-011A` — lifecycle poll overlap guard — `5d2e373e08ab345c326627f42d44b9d176e95446`.
- `DEG-17-OBI-011B` — accessible lifecycle status region — `f324b66e89b6c7bd3ff895384ea4f4a01e705329`.
- `DEG-17-OBI-011C` — pricing/stop transport failure recovery — `d14f6cc4a202db3232ed169c46acb9b8f394b067`.
- `DEG-17-OBI-011D` — event selector label association — `175eb604e262d8f068cde85fc48ee8c8591712e5`.
- `DEG-17-OBI-011E` — Studio sidebar control-room route — `b5abc4503168a277e3d8cfef028c934bd4089ac1`.
- `DEG-17-OBI-011F` — ambiguous encoder provisioning recovery — `0d0349ebcba0b18f6da4ca0e5117d17a42d76263`.
- `DEG-17-OBI-011G` — server-side creator-owned stop by screening — `db83bbe9c6f3c8b5d7b2e9ed23ad1e3e7e522903`.
- `DEG-17-OBI-011H` — restore end-stream action after page reload — `0cddae1d4bc7a39a55b75738529a099a30dcdf95`.
- `DEG-17-OBI-011I` — authoritative lifecycle timing — `81f73775b0ccbbbfd9a1d075aba12b5c66f957a4`.
- `DEG-17-OBI-011J` — encoder credential label association — `fdbd4f6b31b7879eb2711dac91bab307c9241b47`.

All ten are source-verified only; none is certified complete. Screen 11 remains PARTIAL / UNVERIFIED pending T2/T4/T5 and provider-backed control-room reference parity.


## 2026-12-19 — Screen 11 active-broadcast event selection lock (DEG-17-OBI-011K)

The Studio Live control room prevents changing the selected creator event while the existing provider lifecycle check is pending/unavailable or confirms an active provider-managed broadcast. This protects the recoverable stop path after page reload. The guard uses only the existing lifecycle RPC state; it does not invent encoder telemetry or change provider behavior.

- File: `src/pages/studio/StudioLive.tsx`
- Initial implementation commit: `8224c526f5c3465470c9d06fc7532207ad72832b`; initial blob: `0c4cca6f0582a3712cf5147666ddecd46a4773a6`.
- Correction commit: `33328cdc6a644d003174ca8cfa40ff6991d1aeaf`; corrected blob: `ad3030b0b042f1c31c9760c96d1aa5306604e88a`; exact source read-back PASS. The first push build failed due to the missing JSX close tag; the correction restores it.
- Follow-up workflow `50530542497`: production build PASS; project typecheck FAILED on unrelated `BuyTicket.tsx:213` (TS2339) and `ContentLanding.tsx:196-197` (TS18047). SSR smoke and Playwright/E2E steps were skipped. CI is supplementary, not acceptance evidence.
- Independent local T2 NOT TESTED; T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Screen 11 remains PARTIAL / UNVERIFIED. Resolve project typecheck blockers and execute focused component/browser tests plus authenticated runtime verification before continuing.


## 2026-12-19 — Screen 12 Creator Dashboard identity isolation (DEG-17-OBI-012A)

The Creator Dashboard now binds its rendered catalogue, screenings, earnings and error state to the authenticated user ID that loaded them. On identity loss it clears previous-user data and cancels stale requests; the nested TierUpgradeCard is unmounted until current-user dashboard data is ready. Existing content ownership filters, wallet RPC and screening contracts remain unchanged.

- File: `src/pages/studio/StudioDashboard.tsx`
- Commits: `c066a8885a63dc15ad0253d97a966e04277740e7`, `95cc56d5fcfe98644521ccc4e03e7831f1ef68b9`; final blob `e51cf09dc0dbbde475016e5b36c8a1442a6ddde4`; exact source read-back PASS.
- T2 independent local checks NOT TESTED; workflow `50530850937` queued at last lookup. T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. Screen 12 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 2 nullable content guard (DEG-17-OBI-002L)

The /content/:id route now handles loading, catalogue error and confirmed not-found states before reading poster/trailer fields from nullable content. The first source commit introduced an incomplete currency fallback; the second correction left a duplicated render tail. Both were identified by push builds 50531033363 and 50531179541. Final cleanup commit 22ad0c89d91b7b8600a44ed3f19dd64a8b10e470 (blob 3de18b25673224e7ce58fd09f06523be50f69088) removes the duplicate and exact read-back confirms a single render body, full currency expression and guard ordering.

- T1 exact source read-back PASS. T2 local NOT TESTED; post-cleanup CI result pending. T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. Screen 2 remains PARTIAL / UNVERIFIED.

## 2026-12-19 — Screen 3 wallet-balance PromiseLike correction (DEG-17-OBI-003F)

The /buy/:slug wallet-balance RPC now uses await with try/catch/finally instead of calling unsupported .catch()/.finally() methods on Supabase's PromiseLike return. Zod validation, request cleanup and currency selection are preserved.

- Source: src/pages/BuyTicket.tsx, commit 27e0a5621287e54210d4a1c312d34e1d376ce650, blob b3a108d3e424e3da6d321b099641dc3ba750e0ff; T1 exact read-back PASS.
- Previous workflows failed at ContentLanding build before typecheck; post-cleanup build/typecheck result pending. T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. Screen 3 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Post-fix project verification roll-up (Screens 2, 3 and 12)

The final source state for the Screen 2 nullable-content guard, Screen 3 wallet PromiseLike handling and Screen 12 dashboard identity isolation was checked by TanStack dependency preflight workflow `50531317889`:

- Production build: PASS.
- TypeScript application check: PASS.
- Nitro SSR routes and PWA asset smoke: PASS.
- TanStack authenticated-navigation Playwright E2E: PASS.
- The run did not exercise the specific ContentLanding not-found/error states, BuyTicket checkout/payment-return flow, or dashboard sign-out/account-switch isolation. Those feature-specific T4/T5 checks remain open.
- Final source commits: Screen 2 `22ad0c89d91b7b8600a44ed3f19dd64a8b10e470`; Screen 3 `27e0a5621287e54210d4a1c312d34e1d376ce650`; Screen 12 `95cc56d5fcfe98644521ccc4e03e7831f1ef68b9`.
- No database, migration, provider, payment or production-data mutation occurred during this verification.


## 2026-12-19 — Screen 12 metric provenance wording (DEG-17-OBI-012B)

The Creator Dashboard metric label now reads “Content views” instead of “Audience views”. The displayed value is a sum of existing per-title view_count fields and does not establish unique audience members. No calculation or data source changed.

- Source: `src/pages/studio/StudioDashboard.tsx`, commit `1622265636dd55c750547dc0fcee7197f73dfcdd`, blob `7b86cb1e0845248b4551b32f2677a70d6fe2f817`; exact read-back PASS.
- T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 metric/UI verification NOT TESTED. Screen 12 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 12 accessible dashboard loading announcements (DEG-17-OBI-012C)

The published-catalogue and scheduled-event loading indicators now expose named status regions (“Loading published catalogue” and “Loading scheduled events”). Spinner SVGs are hidden from assistive technology; visible “Loading…” metrics and the existing query lifecycle are unchanged.

- Source: `src/pages/studio/StudioDashboard.tsx`, commit `ddcbaa88281c84ea58101ec5b738231c57da4c6a`, blob `827a8ac2228edf6f495d38f6bf91012ce5c54f0c`; exact read-back PASS.
- T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4 screen-reader/keyboard tests NOT TESTED; T5 browser/runtime NOT TESTED. Screen 12 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 14 Studio Team identity-generation isolation (DEG-17-OBI-014A)

The Team & Promotion workspace now gates rendered account/team data by the authenticated user ID and load generation. Sign-out clears prior account, member, invitation, event and banner state; stale responses cannot overwrite a new session. Invite/banner drafts reset on identity change, and stale action completions cannot surface old-user UI feedback. Existing server-side creator-onboarding membership and role authorization is unchanged.

- Source: `src/pages/studio/StudioTeam.tsx`, commits `4937e2de8c268592d9392adedbb46ee5b286be99` and `042e4591c6ac70f32211052fc2522146a23af642`; final blob `6d0ee55883991fdabb1830edf9179f14149d6a18`; exact read-back PASS.
- T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4 authenticated owner/admin/member/invitation and identity-switch tests NOT TESTED; T5 browser/runtime NOT TESTED. Screen 14 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 15 Wallet & Earnings identity isolation (DEG-17-OBI-015A)

The Wallet & Earnings workspace now gates balances, withdrawal history, contributions and error state by the authenticated user ID and request generation. Sign-out/account changes clear financial data and local payout details (bank name, account number/IBAN, account holder, amount and currency); stale responses and action completions are ignored. Existing wallet ledger, withdrawal and refund contracts remain unchanged.

- Source: `src/pages/studio/StudioEarnings.tsx`, commit `35d028a63cb8c38aa8fe1cd34ae0f0c69f30796f`, blob `bec7334152f80937c3ada32eea67d32258b10dd1`; exact read-back PASS.
- No DB/RLS/RPC/provider/migration change. T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4 account-switch/payout/refund tests NOT TESTED; T5 browser/runtime NOT TESTED. Screen 15 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 15 accessible Wallet & Earnings loading status (DEG-17-OBI-015B)

The existing wallet loading spinner now exposes a named status region (“Loading wallet and earnings”) and marks the spinner SVG decorative. No financial data or behavior changed.

- Source: `src/pages/studio/StudioEarnings.tsx`, commit `9f57a6641c3221a11d1f16c7d053fcd72ff7b58d`, blob `035673f8439fd124fbe24f3c50de9d9152f334fa`; exact read-back PASS.
- T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 accessibility/runtime tests NOT TESTED. Screen 15 remains PARTIAL / UNVERIFIED.

## 2026-12-19 — Ten-slice batch route audit roll-up

Ten source/governance slices completed: Screen 11 selector guard; Screen 12 identity, metric provenance and loading accessibility; Screen 14 Team identity isolation; Screen 15 Wallet/Earnings identity and loading accessibility; Screen 2 nullable content guard; Screen 3 wallet PromiseLike correction; and CI preflight trigger/concurrency hardening.

The previous project-level workflow `50531317889` passed build, TypeScript, SSR/PWA smoke and TanStack navigation E2E before the later Screen 12/14/15 changes. One manual preflight against final current main remains required. Feature-specific authenticated E2E, screen-reader and payment/refund flows remain unverified. No DB schema, migration, provider activation or production financial mutation occurred in this batch.


## 2026-12-19 — Shared ProtectedCreatorRoute identity/path gate (DEG-17-OBI-000A)

The shared creator route guard now binds each authorization result to the user ID and pathname verified. If the identity or route changes, protected children are hidden immediately until the new membership/capability check completes. Existing role lookup, approved-studio membership, capability mapping and server-side action authorization are unchanged.

- Source: `src/components/auth/ProtectedCreatorRoute.tsx`, commit `8a255f88fdbdbb7c5d323d30a8a2d66bc4459cc8`, blob `9b9acb9aaf8e5e89f30f621c6e3a9f130c2d96e0`; exact read-back PASS.
- T2 automatic preflight pending; T3/PG NOT APPLICABLE; T4 sign-out/A→B/capability route tests and T5 authenticated browser runtime remain pending.


## 2026-12-19 — Final 11-slice verification (TanStack preflight run 50532192030)

Current-main preflight completed successfully after the shared ProtectedCreatorRoute identity/path guard landed.

- Native TanStack route generation and router-import inventory: PASS.
- Lockfile synchronization and clean install: PASS.
- Production build and TypeScript application check: PASS.
- Nitro SSR routes and PWA assets smoke: PASS.
- Playwright authenticated-navigation E2E: PASS.
- Generated route module step: PASS.
- CI path filter was exercised: page-only commit 9f57a664 did not trigger; shared auth-boundary commit 8a255f88 triggered the successful run.
- The navigation E2E does not certify the specific Screen 2/3/12/14/15 product journeys. Content error/not-found, ticket checkout/payment return, identity switching, team roles/invitations, wallet payout/refund, screen-reader and live encoder E2E remain open.
- No DB schema, migration, production-data write, provider activation, payment/refund execution or Edge Function deployment occurred.
- Batch closed at 11 slices; no further product slice started.



## 2026-12-24 — Unified creation and 17-screen E2E control

- Added the authoritative [Creation Flow Unification control](./CREATION_FLOW_UNIFICATION.md). It defines one Create workspace for content and live events, shared metadata/media/rights/release gates, and canonical hand-off to Studio, screenings and live control.
- Added `tests/e2e/17-screen-and-creation-flow.spec.ts`: route matrix coverage for the 17-screen map, browser crash checks, and a credential-gated authenticated Create-mode journey that switches between **Create content** and **Go live** without leaving the canonical route.
- Added `npm run test:e2e:17` and a post-build Playwright Chromium step to DeGame Source Verification. The authenticated creation test is skipped unless dedicated approved creator credentials are supplied; a skip is not a pass.
- This is test coverage added to the repository, not evidence that the browser run has passed. T3 visual comparison, all authenticated role journeys, complete creation submission, upload-to-READY, event lifecycle and payment/entitlement E2E remain open until a successful run and required fixtures are attached.
- The multipart account-isolation source was corrected after the 2026-12-24 CI run exposed literal escaped newline characters; the creator destination adapter's stream-key newline validation was also corrected so ordinary key characters are not rejected. Both require a fresh passing source verification run.
- No production schema, migration, payment, broadcast, provider credentials or deployment was changed. Public LIVE remains NO-GO.
