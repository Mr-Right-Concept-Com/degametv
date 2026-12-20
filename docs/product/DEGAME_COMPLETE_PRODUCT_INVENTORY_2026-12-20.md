# DeGame Complete Product Inventory & E2E Execution Programme

**Snapshot date:** 2026-12-20  
**Repository:** `Mr-Right-Concept-Com/degametv` · **Branch:** `main`  
**Observed source HEAD:** `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`  
**Canonical product/domain:** DeGame · `https://degame.tv`  
**Purpose:** One current inventory joining the 17-screen reference programme, Obi's 22-step journey, current web/API/mobile source topology, live database facts and ordered execution stages.

> This is a source-and-database inventory, not a production certification. A route, API, table, function, provider binding or commit is not proof of a working user journey. All capability statuses use PASS only when the required ADR-017 evidence exists. NOT TESTED and BLOCKED are not PASS.

## 1. Snapshot summary

| Surface | Observed inventory | Current evidence / disposition |
|---|---:|---|
| Git tree | 1,306 entries | Recursive Git tree read at observed main HEAD |
| TanStack web route files | 82 | Path inventory complete; detailed component/API acceptance is not complete |
| Public API route files | 6 | Source inspected for the six current public endpoints |
| Expo route files | 10 | Main route/layout files inspected; Expo project has 169 files |
| Existing Flutter client | 207 files | Present under `native/`; role relative to Expo still requires explicit reconciliation |
| Local SQL migration files | 286 | 8 active under `supabase/migrations/`; 278 historical archive files |
| Live migration ledger | 283 records | Read-only Supabase migration inventory; exact file-content hash reconciliation remains blocked |
| Public tables | 88 | Direct PostgreSQL read-back; all 88 have RLS enabled |
| Public RLS policies | 135 | Direct PostgreSQL read-back |
| Public SQL functions | 127 | Direct PostgreSQL read-back |
| Public triggers | 40 | Direct PostgreSQL read-back |
| Deployed Edge Functions | 51 | All 51 reported ACTIVE; source function directories also 51 (excluding `_shared`); source/deployed content hash parity not proven |
| Current provider bindings | 1 | `payments/paystack` only; disabled, non-live, health unknown |
| Runtime canonical origin | 1 | `public_site_url=https://degame.tv` read back; DNS/TLS/reachability not certified |

## 2. Exact baseline and recent changes

- Current observed `main` HEAD: `a8319d61e1325bf60b0403a35f55f6ddf1bca516` — final 11-slice batch closure record.
- The latest 19 December source batch comprised 11 slices: `011K`, `012A`, `012B`, `012C`, `014A`, `015A`, `015B`, `002L`, `003F`, `DEG-CI-008`, `000A`.
- Workflow `50532192030` recorded SUCCESS for route generation, router import inventory, lockfile/clean install, production build, TypeScript application check, Nitro SSR/PWA smoke and authenticated-navigation Playwright E2E.
- The workflow is project-level evidence, not proof of checkout, ticket, payout, creator-permission, live encoder or other feature-specific journeys. These T4/T5 checks remain open.
- The December 18 overlay and December 15 state/route snapshots were stale. The 19 December closure was reconciled into this current inventory; historical evidence remains unchanged.

## 3. Current web route inventory

All 82 route files under `src/routes/**` were enumerated from the recursive Git tree. The 17-screen acceptance mapping is in section 4; aliases, support and admin routes remain separately inventoried below.

### Public, viewer, event and commerce routes

- `src/routes/$.tsx`
- `src/routes/__root.tsx`
- `src/routes/index.tsx`
- `src/routes/auth.tsx`
- `src/routes/apply-filmmaker.tsx`
- `src/routes/creator/onboarding.tsx`
- `src/routes/movie/$slug.tsx`
- `src/routes/content/$id.tsx`
- `src/routes/cinema/index.tsx`
- `src/routes/cinema/$id.tsx`
- `src/routes/cinema/route.tsx`
- `src/routes/buy/$slug.tsx`
- `src/routes/payment/return.tsx`
- `src/routes/watch/$watchCode.tsx`
- `src/routes/live/index.tsx`
- `src/routes/live/claim.tsx`
- `src/routes/live/route.tsx`
- `src/routes/live/watch/$streamId.tsx`
- `src/routes/event-invite/index.tsx`
- `src/routes/event-invite/accept.tsx`
- `src/routes/event-invite/route.tsx`
- `src/routes/invited/$screeningId.tsx`
- `src/routes/dashboard.tsx`
- `src/routes/start.tsx`
- `src/routes/reset-password.tsx`
- `src/routes/production.tsx`
- `src/routes/producers.tsx`
- `src/routes/filmmaker.tsx`
- `src/routes/terms.tsx`
- `src/routes/privacy.tsx`
- `src/routes/refund-policy.tsx`
- `src/routes/faq.tsx`
- `src/routes/contact.tsx`

### Studio routes

- `src/routes/studio/route.tsx`
- `src/routes/studio/index.tsx`
- `src/routes/studio/create.tsx`
- `src/routes/studio/movies.tsx`
- `src/routes/studio/submit.tsx`
- `src/routes/studio/screenings.tsx`
- `src/routes/studio/earnings.tsx`
- `src/routes/studio/team.tsx`
- `src/routes/studio/page.tsx`
- `src/routes/studio/profile.tsx`
- `src/routes/studio/fan-blast.tsx`
- `src/routes/studio/analytics/route.tsx`
- `src/routes/studio/analytics/index.tsx`
- `src/routes/studio/analytics/$screeningId.tsx`
- `src/routes/studio/live/route.tsx`
- `src/routes/studio/live/index.tsx`
- `src/routes/studio/live/manage.tsx`

### Admin and support routes

- `src/routes/admin/route.tsx`
- `src/routes/admin/index.tsx`
- `src/routes/admin/users.tsx`
- `src/routes/admin/screenings.tsx`
- `src/routes/admin/tickets.tsx`
- `src/routes/admin/promo-codes.tsx`
- `src/routes/admin/sales.tsx`
- `src/routes/admin/payouts.tsx`
- `src/routes/admin/gifts.tsx`
- `src/routes/admin/filmmaker.tsx`
- `src/routes/admin/filmmaker-applications.tsx`
- `src/routes/admin/studio-applications.tsx`
- `src/routes/admin/godmode.tsx`
- `src/routes/admin/settings/route.tsx`
- `src/routes/admin/settings/index.tsx`
- `src/routes/admin/settings/brand-profiles.tsx`
- `src/routes/admin/settings/branding.tsx`
- `src/routes/admin/settings/email.tsx`
- `src/routes/admin/settings/payment-gateways.tsx`
- `src/routes/admin/settings/verification.tsx`
- `src/routes/admin/support/route.tsx`
- `src/routes/admin/support/index.tsx`
- `src/routes/admin/support/knowledgebase.tsx`
- `src/routes/support/route.tsx`
- `src/routes/support/index.tsx`
- `src/routes/support/agent.tsx`

### Public API routes (6)

| Endpoint | Source | Observed contract | Current gap |
|---|---|---|---|
| `GET /api/public/whats-on` | `src/routes/api/public/whats-on.ts` | Reads published screenings from `public_screenings_catalog`; upcoming and recent listings | Current runtime result not re-tested at this HEAD |
| `GET /api/public/events/:id` | `src/routes/api/public/events.$id.ts` | Validates UUID and reads one public screening | Runtime/rights/visibility acceptance open |
| `GET /api/public/account` | `src/routes/api/public/account.ts` | Authenticated profile summary | Auth/session lifecycle E2E open |
| `GET /api/public/passes` | `src/routes/api/public/passes.ts` | Reads completed rows from `screening_tickets` | Known gap: does not include canonical live-ticket rows in `tickets` / `user_ticket_entitlements` |
| `GET /api/public/wallet` | `src/routes/api/public/wallet.ts` | Calls `get_my_personal_wallet_balances` | Financial owner/ledger E2E open |
| `GET /api/public/version` | `src/routes/api/public/version.ts` | API/client version floor and CORS handling | Inherited Lovable-generated comments/version naming need neutralization |

## 4. Seventeen-screen acceptance matrix

The existing 17-screen reference audit remains the screen-level source map. Its dispositions are source-level and must not be upgraded to complete without full T1–T5 + PG evidence.

| # | Screen | Current route / source | Disposition | Main E2E gap |
|---:|---|---|---|---|
| 1 | Home and discovery | `/`, `/cinema` | PARTIAL | Real-data discovery, search/filter/rails, responsive reference parity |
| 2 | Event/premiere details | `/movie/:slug`, `/content/:id`, `/production` | PARTIAL | Canonical event landing, rights/seller details, purchase continuity |
| 3 | Ticket checkout/seat selection | `/buy/:slug`, `/payment/return` | PARTIAL | Guest checkout, holds, payment finalization, idempotent pass, refund |
| 4 | Live viewing room | `/live/watch/:streamId` | PARTIAL | Entitlement, guest entry, player recovery, chat/polls/moderation, M06/M07 |
| 5 | Creator storefront | No confirmed canonical public Creator route | GAP / NOT VERIFIED | Public Creator identity, follow/membership/storefront |
| 6 | Organization Page storefront | `/studio/page` | PARTIAL FOUNDATION | Canonical Page ownership, public handle, followers, storefront, claims |
| 7 | Creator/Page membership and upgrade | Dashboard / `TierUpgradeCard` | PARTIAL | Public membership purchase, renewal, cancellation, entitlements |
| 8 | Film/series creation | `/studio/create` | PARTIAL | Draft/media/rights/QC/series structure/publish journey |
| 9 | Event creation | `/studio/create`, `/studio/screenings` | PARTIAL | Event types, timezone, tiers, access, readiness and sale lifecycle |
| 10 | Live broadcast setup | `/studio/live`, `/studio/live/manage` | PARTIAL | Provider lifecycle, permissions, ingest credentials, telemetry |
| 11 | Studio control room | `/studio/live/manage` | PARTIAL | Live preview, destination health, meters, chat/moderation, recording |
| 12 | Creator dashboard | `/studio` | PARTIAL | Authenticated role E2E, metric provenance and achievements |
| 13 | Organization dashboard | `/studio/page` | PARTIAL FOUNDATION | Page-specific ownership, analytics and seller scope |
| 14 | Team/permissions | `/studio/team` | PARTIAL | Owner/admin/member capability matrix, invitations, revocation, tenant isolation |
| 15 | Earnings/wallet | `/studio/earnings` | PARTIAL | Financial ownership, payout/refund/reversal and ledger reconciliation |
| 16 | Admin Mission Control | `/admin`, `/admin/godmode` | PARTIAL | Privileged action confirmation, audit/recovery, system pulse and RBAC |
| 17 | Verification/moderation/platform | Admin verification/God Mode routes | PARTIAL | Unified review, moderation, badge/page verification and lifecycle |

## 5. Obi's 22-step cross-product acceptance journey

The following steps are acceptance targets, not completed capabilities. Each must be mapped to canonical APIs, services, database objects, permissions, failure paths and T1–T5/PG evidence.

1. Discover DeGame and register as a viewer.
2. Complete profile, contact verification and privacy/notification preferences.
3. Discover creators, follow Pages and watch free/live/VOD content.
4. Participate in community interactions and moderation-safe multi-guest sessions.
5. Purchase/claim an event pass and retrieve it in My Seats/wallet on web and native.
6. Watch ticketed live content and replay under entitlement, rights, territory and expiry policy.
7. Send a gift and a direct tip; verify distinct receipts, supporter state and ledger treatment.
8. Start a live subscription/membership; check renewal, cancellation and entitlement transitions.
9. Apply for creator capability through existing onboarding/review.
10. Receive only server-authorized creator grants and enter Studio.
11. Publish a short-form clip and a vlog/VOD through media ingestion, rights/QC and catalogue.
12. Schedule/run a vertical/mobile IRL stream; handle chat, reports, guests and moderation.
13. Publish paid VOD/film/episode and sell access through canonical checkout/entitlement.
14. Produce a recurring show or faith/community broadcast with schedule, notifications and replay.
15. Create a ticketed virtual premiere/exclusive screening with sale windows, tiers, guest claim and protected playback.
16. Organise a challenge/competition or large-scale show with production collaborators and event controls.
17. Publish an artist/performance event or concert; use only music cleared for the exact intended use.
18. Build a Page, verify eligible business identity, invite a team and exercise role boundaries/revocation.
19. Review analytics, gifts/tips/subscriptions/VOD/ticket revenue, reserves, refunds and payout state.
20. Execute payout only when eligibility, cleared funds, compliance and provider capability are verified; reconcile provider and ledger.
21. Operate the creator organisation with recurring content, events, collaborators and audience continuity.
22. Repeat core viewer/creator journeys across web/PWA/native, including failure, recovery and denied-access cases.

## 6. Live database snapshot (read-only)

Connected project: `dxijsbbdtwtbwdaajiyn`, status `ACTIVE_HEALTHY`, PostgreSQL 17.6.

| Check | Read-back |
|---|---:|
| Public base tables | 88 |
| Public tables with RLS enabled | 88 |
| Public RLS policies | 135 |
| Public SQL functions | 127 |
| Public non-internal triggers | 40 |
| Migration ledger records | 283 |

Canonical origin setting: `platform_settings.public_site_url = https://degame.tv` (public). This confirms configuration only, not DNS, TLS, routing, runtime availability or production deployment.

The live `user_ticket_entitlements` view exists and exposes both screening-ticket and live-ticket branches. Its fields include `source_type`, `user_id`, `screening_id`, `stream_id`, `ticket_type`, `ticket_code`, `payment_status`, `purchased_at`, `valid_until`, `revoked_at`, `entitlement_status` and `is_active`. It currently does not expose `watch_code`. The view definition was read back; no DB writes were made.

## 7. Migration reconciliation — unresolved and safety-frozen

- Local repository: 286 SQL files total — 8 active migration files and 278 files in `supabase/migrations_legacy_archive/`.
- Live ledger: 283 records.
- Three duplicate local timestamp prefixes exist: `20261118133000`, `20261118140000`, `20261118150000`.
- Filename/prefix comparison produces unmatched candidates and timestamp/name drift. The Supabase migration-list API returns version/name metadata, not remote SQL contents or hashes. Therefore the exact normalized SQL hash reconciliation cannot be completed from this read-only API result alone.
- This is **BLOCKED / NOT RECONCILED**, not repaired. No production DDL, migration push/repair/reset, file rename/reorder/archive mutation or migration-ledger mutation was performed.
- The eight current active files must be reconciled individually with live schema and the complete 283-row ledger before any migration-history decision. Preserve all historical SQL files.

## 8. Edge Functions and provider inventory

- Supabase reports 51 deployed Edge Functions; all 51 status values are `ACTIVE`.
- The source tree has 51 function directories (excluding shared helpers). Slug counts match; deployed/source code hash parity and per-function behavioral acceptance have not been proven.
- Shared adapters include payment checkout/refund/verification, email delivery, provider health, storage and AI inference.
- Current non-removed `service_provider_bindings` read-back contains only `payments/paystack`: `enabled=false`, `is_live=false`, `health_status=unknown`, priority 10. Do not treat any provider as operational or activate one without explicit approval and test evidence.
- No provider name, SDK, URL, wire format, credential assumption or deployment vendor may enter domain logic. Use capability bindings and replaceable adapters.

## 9. Expo and legacy Flutter client inventory

- Expo app exists under `expo/` (169 files; 10 route/layout files): What's On, event detail, sign-in, reset-password, account, passes, tabs, not-found and root layout.
- `expo/package.json` provides dev, web, Android/iOS run, web export, typecheck, lint and Expo doctor scripts. It includes `expo-notifications`, but package/config presence is not remote push acceptance.
- Expo uses the existing Supabase Auth client and generated API client. Account/pass screens consume API routes; event purchase currently hands off to the configured public web checkout rather than a native payment flow.
- Inherited Lovable naming remains in `expo/lib/lovable-api.ts`, `expo/lib/lovable-api-version.ts`, generated API comments, root layout components and `EXPO_PUBLIC_LOVABLE_API_URL`. No Lovable SDK dependency was proven, but the current API transport/configuration is not yet DeGame-owned and provider-neutral.
- `expo/eas.json` was not found; `expo-updates` is absent from the package dependency list. No DeGame-controlled OTA contract/build acceptance is established.
- A separate existing Flutter app remains under `native/` (207 files). Its supported status and relationship to the Expo primary client need a recorded architecture disposition before further expansion.
- Native device builds, physical-device journeys, push token delivery, native checkout, playback, release signing and OTA remain NOT TESTED or NOT IMPLEMENTED.

## 10. Known connected gaps and failures to carry forward

1. `/api/public/passes` reads `screening_tickets` only and therefore omits live-ticket entitlements.
2. The web Viewer Dashboard / My Seats path historically reads `screening_tickets` only; it must be reconciled with the canonical entitlement view.
3. The canonical entitlement view does not expose `watch_code`; do not infer or expose it from `ticket_code`.
4. The historical `/api/public/whats-on` 500 was caused by a missing server auth/API binding at an earlier commit. Current source exists, but current runtime has not been re-proven; neither the old 500 nor a fix may be asserted as current without runtime evidence.
5. Guest checkout and payment-return source exists; complete payment-confirmation → idempotent ticket/pass → receipt → claim/recovery → entry is not certified.
6. Guest VOD email delivery and guest live no-login entry have historical blockers; current provider and runtime acceptance remains open.
7. Live room chat/moderation and a single canonical viewer live-room experience are incomplete/unverified.
8. Creator Page storefront, badges, milestones, plaques, affiliate/partner ledger-backed earnings remain specified but not certified.
9. DNS/TLS/public reachability and production deployment of `degame.tv` remain unverified.
10. No production release GO decision exists.

## 11. Ordered stage programme

### Stage 1 — Baseline and control reconciliation
- Snapshot latest source HEAD, all route/API/client inventories and control documents.
- Reconcile STATE, QUEUE, LEDGER, NAV_MAP and the current overlay.
- Inspect database, deployed functions, provider bindings and migration ledger read-only.
- Record exact blockers without altering production history or data.
- Keep detailed route component and Expo per-screen acceptance open until their T1–T5 evidence is available.

### Stage 2 — Viewer journeys (first active product programme)
- Discover a premiere → event detail → guest checkout → payment confirmation → canonical ticket/pass → receipt → claim/recovery → My Seats → entry → live/replay.
- First slice: reconcile web My Seats and Expo Passes against `user_ticket_entitlements` so screening and live entitlements are not silently split. Confirm view grants/RLS and preserve separate VOD watch-code lookup before changing code.
- Next slices: discovery/event runtime, guest checkout/payment idempotency, pass/receipt/claim, entry, playback and recovery.
- Do not run test charges, mutate real tickets, send customer email or create financial test data.

### Stage 3 — Creator Studio
- Onboarding/verification, dashboard, content creation, event creation, publishing, Page, team, live broadcasting, earnings and withdrawals.
- Reuse canonical identity, Studio membership, rights/QC, Page and ledger contracts.

### Stage 4 — Canonical live entertainment
- One live-room model for discovery, countdown, lobby, access gate, playback, chat, moderation, polls, gifts, recording, replay and settlement.
- M06/M07 remain one implementation.

### Stage 5 — Native mobile
- Continue existing Expo; neutralize Lovable scaffolding without blind deletion.
- Native checkout/passes/playback/live, push delivery, deep links, Creator/Partner, OTA contract and Android/iOS release/device acceptance.
- Reconcile Flutter client role first.

### Stage 6 — Platform operations
- Provider Fabric/Vault, Admin/God Mode, verification queue, financial controls, domain management, notifications, observability and operational security.

### Stage 7 — Full acceptance and launch
- ADR-017 T1 source/read-back, T2 static/build/security, T3 PostgreSQL, T4 functional journeys, T5 runtime/device and PG direct evidence.
- Accessibility, security, performance, resilience, backup/restore, financial reconciliation and production-domain acceptance.
- No GO with unresolved P0/P1, disabled/unverified required providers or untested critical journeys.

## 12. Binding rules

- Main-only; no new branch or PR unless a later accepted ADR changes this.
- One canonical identity, catalogue, event/screening, ticket/pass, payment, entitlement, wallet and immutable financial ledger.
- Provider-agnostic and host-neutral; no hardcoded provider, credential, project ID, origin or deployment endpoint in product/domain code.
- ADR-021 live-database-first applies: the existing canonical database is the only normal DB target. Database-affecting slices use reviewed forward-only migrations, applied with code and immediately read back. No disposable DB as normal workflow.
- No destructive/irreversible production operation, customer/financial test mutation, provider activation or customer communication without specific approval.
- ADR-017 T1–T5 + PG remains mandatory. Record NOT TESTED and BLOCKED honestly.


## 13. Stage 2 implementation update — 2026-12-20

**DEG-VIEWER-001 — canonical screening/live pass listing**

Changed source:
- `src/routes/api/public/passes.ts` now reads `user_ticket_entitlements`, then resolves public event metadata.
- `src/lib/api-schemas/passes.ts` maps both screening and live entitlement rows; supports active/upcoming/expired/refunded/revoked.
- `expo/lib/api.gen.ts` and `expo/app/(tabs)/passes.tsx` understand upcoming and revoked pass states.
- `src/pages/UserDashboard.tsx` retains VOD-specific screening ticket/watch-code details and adds live-pass rows from the canonical security-invoker entitlement view. Upcoming passes route to the event page; active live passes route to the existing live player.
- API response does not expose `ticket_code` or `watch_code`. Web VOD watch-code handling remains on its existing source-specific path.

Commits:
- Feature slice: `7b81a1f4e12273b50c13ae0cfc5c728e03d6432e` (five related files in one commit; see governance deviation below).
- Type correction: `6d8047702a603ea4926f427d30fee8f60ef8b058`.
- Upcoming-pass navigation correction: `aad7ce42114b707df389948123c90414e78551ca`.
- Security-boundary comment: `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`.

Verification:
- Workflow `50571455108` rerun SUCCESS. It checked out `6d8047702a603ea4926f427d30fee8f60ef8b058` and passed production build, TypeScript, Nitro SSR/PWA smoke and authenticated-navigation Playwright E2E.
- The exact-current-main rerun of workflow `50571455108` completed SUCCESS. Checkout was documentation HEAD `ce376dacb8e7338eb3a8cd9f60e6db37a6cae20d` with code-source HEAD `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`; build, TypeScript, Nitro SSR/PWA smoke and authenticated-navigation Playwright E2E (1 passed) all PASS.
- PG read-only check: `user_ticket_entitlements` is security-invoker; authenticated SELECT allowed; anon SELECT denied. No schema/data changes.
- T4/T5 remain NOT TESTED. The entitlement view returned zero rows. The public catalogue has 5 screenings, all past, and zero upcoming. No test data, payment, refund or customer message was created.

**Known Stage 2 blockers:** payments/paystack is disabled, non-live and health unknown. Guest live claim currently requires sign-in; live playback authorization requires an authenticated user. Runtime checkout, email receipt, guest entry and live/replay playback are not certified.

**Governance note:** the initial cross-surface change grouped five related files into one commit, contrary to the repository's single-file-per-commit instruction. Published history was not rewritten. Subsequent corrections are one-file commits; follow the single-file-per-commit rule on all future slices.


## 2026-12-20 — Batch 1 current-head reconciliation (authoritative continuation)

- Branch `main` pre-flight HEAD: `45ab349327e80c29d2acfbe630fe3ea36f088ce1`; this was a documentation-only continuation. Relevant latest source remains `9eb29aa09271921e80efe65d20f2b702bd20c4a1`; resolver integration test source `bd1fef4771130cb922551173015b9ffc94050b0e`.
- The SQL-body migration reconciliation task is CLOSED by the exact 283-row evidence archive; this does not authorize migration replay, history edits, DDL or any destructive DB operation. Do not carry forward older queue statements claiming SQL-body hashing is still unfinished.
- Live PG read-only reconciliation: 88 public base tables + 3 views = 91 information_schema relations; 127 public routines; 135 policies; PostgreSQL 17.6. All 88 base tables remain RLS-enabled. The three views are public_content_catalog, public_screenings_catalog and user_ticket_entitlements.
- user_ticket_entitlements is a security_invoker, non-insertable view; SELECT is granted to authenticated/service_role and not anon. The ACL also lists authenticated DML privileges despite the non-insertable view. Record for security review; no privilege changes made.
- The entitlement view currently returns zero rows. The public catalogue currently returns five screenings. The only provider binding is payments/paystack, disabled/non-live/health unknown. No payment/provider action was taken.
- The live-room resolver is ACTIVE v4 with gateway verify_jwt=false; the function itself validates the Bearer session with Auth getUser() before privileged reads. Workflow 363 passed its isolated journey telemetry, but independent ADR-017 T4/T5 are NOT TESTED and signed-in unentitled denial remains absent. DEG-BASE-002 remains open.
- Batch 1 matrix and 22-step Obi status are locked in the STATE.md pre-flight addendum. Screen 1/2/3 and Obi viewer-to-ticket slices remain PARTIAL; screen 4 is PARTIAL and dependent on resolver negative-path acceptance. No source feature slice was completed in this tool session.
- Tool boundary: GitHub source/control read/write and read-only Supabase SQL are available; no repository checkout/runtime shell or authorized test-user session is available. Local T1/T2 and independent authenticated T4/T5 cannot be run here. Do not label code slices PASS or bypass ADR-017. No product code, DB DDL/data, migration history, provider binding, payment, refund, payout or production deployment was changed.
