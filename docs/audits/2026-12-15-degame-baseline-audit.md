# DeGame Baseline Audit — 2026-12-15

**Repository:** `Mr-Right-Concept-Com/degametv`  
**Product:** DeGame  
**Primary domain:** `degame.tv`  
**Branch:** `main`  
**Code baseline SHA:** `ece5b9cdea569512a845c126fc0145dcf655e74f`  
**Latest brand source SHA:** `a84abd0ea3fb7e89995559f877f9608254a75b5c`  
**Supabase project:** `dxijsbbdtwtbwdaajiyn` (`degametv`, ACTIVE_HEALTHY, eu-west-1)  
**Audit type:** Connected GitHub + Supabase read-only baseline, plus one safe source-level CI blocker fix.  
**Status:** PARTIAL BASELINE — implementation and production certification remain NOT VERIFIED.

## 1. Executive result

DeGame is not a blank project. It already contains substantial virtual-cinema, event-commerce, creator onboarding, secure playback, wallet, support, provider-control, live lifecycle and admin foundations. Rebuilding these from scratch would create duplication and financial/security risk.

However, the current implementation is not yet the founder-approved DeGame product. The most important work is to reconcile existing domains, prove the complete journeys, resolve database migration history before any migration deployment, activate and test providers, and build the missing DeGame-native live/community/discovery experiences.

**No Supabase migration, provider activation, production setting change, deployment or real-money operation was performed in this audit.**

## 2. Repository and CI baseline

- Recursive Git tree: 919 entries; no truncation.
- SQL migrations in repository: 274 files.
- Source Edge Functions: 48 deployable functions (plus shared code).
- Connected Supabase Edge Functions: 48, all reported ACTIVE.
- Playwright E2E specs: 2 spec files (6 tests total in current CI).
- Other automated test: shared country/currency Edge Function test.
- Package scripts: lint, typecheck, build, accessibility audit and Playwright E2E; no separate broad unit/integration script is declared in `package.json`.
- npm is the CI package manager (`npm ci`). Additional Bun lockfiles exist in the repository and require lockfile-governance review.

### Exact-commit CI evidence

At `ece5b9cdea569512a845c126fc0145dcf655e74f`:
- DeGameTV Quality Gate run `49551516779`: SUCCESS.
- Phase 2 Certification run `49551516745`: SUCCESS.
- Lint, TypeScript typecheck, production build, accessibility audit, shared Deno test and typecheck of all Edge Functions passed.
- Accessibility audit covered 13 public routes and reported zero serious/critical violations.
- Playwright reported 6 tests, 1 passed and 5 skipped. The configured Supabase URL/key and creator/admin/identity/storefront E2E secrets were empty in the runner. Therefore this is **not** evidence of full authenticated, payment, creator or provider-backed E2E.
- Database SQL security tests were explicitly skipped because `SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` were absent. The job was green because the workflow permits this skip; it is not a successful database test run.

### Safe source fix completed

The previous Quality Gate at `f8f232169c9068f2afba32cf0f7e0a9f0b0b4c65` failed because `supabase/functions/media-ingest-worker/index.ts` did not narrow a nullable upload-session row before using `session.owner_id`. The code now checks the lookup error and owner before the content update. Commit: `ece5b9cdea569512a845c126fc0145dcf655e74f`.

The source fix is in GitHub and passes exact-commit CI. The deployed `media-ingest-worker` was still reported as version 109 during the connected-function inventory; it was **not redeployed**. Runtime callback behavior remains unverified.

## 3. Supabase connected-project baseline

Project `dxijsbbdtwtbwdaajiyn` is ACTIVE_HEALTHY on Postgres 17.6.1.

### Schema and access

- 82 public tables were returned by the Supabase table inventory; all have RLS enabled.
- 65 public tables have at least one RLS policy.
- 17 RLS-enabled tables have no policies. A direct privilege check showed none of those 17 grants SELECT/INSERT/UPDATE/DELETE to `anon` or `authenticated`; they currently behave as server-only tables. Keep this restriction unless a reviewed access design says otherwise.
- The connected database contains 272 recorded migrations.
- No DDL or data mutation was performed.

### Security and performance advisor snapshot

- Critical advisor findings: 0 at audit time.
- Warning findings include: 5 anonymous-executable SECURITY DEFINER functions, 46 authenticated-executable SECURITY DEFINER functions, leaked-password protection disabled, 3 RLS auth-initplan findings, `pg_net` installed in `public`, 67 multiple-permissive-policy findings, 17 objects visible to anon through GraphQL and 59 visible to authenticated users through GraphQL.
- The 5 anonymous-executable SECURITY DEFINER functions are `get_content_support_feed`, `get_event_contribution_feed`, `get_event_contribution_leaderboard`, `get_event_contribution_totals` and `resolve_release_domain`. Their current definitions contain published-content/event visibility or domain-status checks; retain public access only with dedicated abuse, privacy and access tests.
- Advisor informational findings include 39 unindexed foreign keys and 88 unused indexes. Do not drop indexes solely because an advisor labels them unused; confirm query workload and constraints first.
- The 17 no-policy tables were checked for client grants and all denied anon/authenticated table privileges. This is evidence for the current grant snapshot, not a substitute for periodic audit.

### Existing data snapshot (counts only; no personal data)

| Object | Rows |
|---|---:|
| screenings | 5 |
| content | 8 |
| live_streams | 0 |
| tickets | 0 |
| screening_tickets | 10 |
| payments | 0 |
| filmmaker_submissions | 6 (5 approved, 1 pending) |
| studio_accounts | 1 (pending) |
| identity_verifications | 0 |
| business_verifications | 0 |
| creator_verification_cases | 0 |
| event_access_invites | 0 |
| event_contributions | 0 |
| wallet_ledger | 0 |
| personal_wallet_ledger | 0 |

These counts show that the connected database has seed/test-like catalogue and application records but no recorded completed payment, live stream, contribution or wallet-ledger activity at audit time. Do not interpret empty tables as proof that the code paths work.

## 4. Provider and domain readiness

### Payments

- The current Admin `PaymentGatewaySettings` route renders `ProviderRegistryPanel`, which calls `admin-provider-control`; the current checkout, webhook, status and refund Edge Functions use `service_provider_bindings` plus `get_service_provider_admin_secret` (Vault). This is the active capability-based provider path.
- `service_provider_bindings` contains one Payments capability binding for Paystack; it is disabled, non-live and health status unknown. No active payment binding is configured.
- `payment_provider_configs` contains Paystack, Flutterwave and Stripe rows, all disabled/non-live with test secret references but no live/webhook references. The legacy RPCs `admin_configure_payment_provider` and `get_payment_provider_runtime_config` remain in the database; their current callers must be traced before retirement.
- Legacy `payment_gateways` also exists with 3 rows. Its legacy test/live/webhook plaintext credential columns are NULL in all 3 rows; no usage was found in the inspected current checkout/webhook/status/refund functions or current ProviderRegistryPanel.
- Do not collapse the active capability registry with legacy config stores or activate any provider until all callers are mapped and credentials, webhook signing, currency support, checkout/verification/refund and reconciliation tests pass.

### Email

- `email_provider_configs` contains Resend, disabled and non-live. A test secret reference exists; no live secret reference is present.
- Email delivery, watch-pass delivery and notification outbox dispatch are therefore not production-certified.

### Video/media

- No enabled provider binding was found for `video_delivery`, `media_storage`, `media_scanner` or `media_transcoder`.
- The code contains media ingestion/worker/provider-control contracts, but actual scan, storage, transcode, packaging, CDN and protected playback require configured provider bindings and runtime verification.
- Do not describe RTMP/SRT/WHIP, low-latency HLS, DRM or multistream as operational based only on source code.

### Domains and branding

- `platform_branding_registry` has public `platform.default` version 2.
- `release_domains` contains one active platform-subdomain record named like an E2E persistence test; DNS is not verified and SSL is not requested.
- No production custom-domain lifecycle was proven by this query. Do not delete the test-like record without determining whether it is retained as evidence.

## 5. Vercel, canonical domain and email-origin readiness

- Connected Vercel project: `degametv`, Vite, Node 22, team `Mr-Right-Concept-Com`.
- Project setting reports `live=false`; SSO protection is enabled for all deployment types except custom domains.
- Project domains include only Vercel-generated aliases. The only verified project domain returned by the project-domain inventory is `degametv.vercel.app`. Team domains currently include `rightoria.com`; `degame.tv` is not registered in this Vercel team domain inventory and is not attached to the DeGame project.
- Latest READY production deployment found: commit `5dc0c53354ca490d510bc50b2837c5346b65fda8` (18 November 2026). Newer documentation-only and Supabase-function-only commits are cancelled by the configured Vercel ignored-build-step behavior; the latest cancelled deployment points to Vercel's ignored-build-step documentation. This is not a failed Vite build, but it also does not deploy the current frontend source.
- No live-site HTTP/browser check was performed. Generated Vercel domains are SSO-protected; no public `degame.tv` route is available to certify.
- The app metadata was updated in source to use canonical `https://degame.tv`, but this domain is not yet attached/verified in Vercel. Treat the canonical tag as the intended launch target, not proof that the domain is live.
- Connected Supabase `platform_settings.public_site_url` is currently a Lovable preview origin with `is_public=false`. The `manage-event-invites` and `send-watch-email` functions require a public HTTPS canonical origin and return a service-unavailable response while this setting is private/unpublished.
- The Resend email provider is also disabled/non-live with no live secret reference. Therefore ticket email, guest watch links and invitation email are not production-ready even though their source paths exist.

**Launch dependency:** register/verify `degame.tv`, attach it to the DeGame Vercel project, configure DNS/TLS, verify public routing, then publish `public_site_url=https://degame.tv` with `is_public=true` and activate/test the email provider. Do not publish the Lovable preview URL as the canonical public site. No domain or Supabase runtime setting was changed in this audit.

### Brand implementation performed in source

The canonical DeGame name and intended domain have now been applied to the primary public metadata and shared UI fallbacks, in separate single-file commits:
- `index.html`: `7b30ca0f095ff795a2bd25c5569237c05d0ef6e9` — title, description, author, Open Graph and canonical URL now use DeGame / `https://degame.tv`.
- `public/manifest.webmanifest`: `d5bcdc2e4099da1e140ecba4a4723509d1f90f10` — app display name and dark cinema theme.
- `src/hooks/usePageTitle.ts`: `c01f242e265bffb036954ff3980181e20cd2d243` — page title suffix is DeGame.
- `src/pages/Auth.tsx`: `ad011fcaad75f420f1793803a6d284286b8eef27` — auth display name is DeGame.
- `src/components/layout/Navbar.tsx`: `5abe15f8ba4233942987ccdf6dd1defc620287dc` — accessible fallback brand name is DeGame.
- `src/components/branding/BrandingProvider.tsx`: `c38b675734c41d07ff50f1c156740297b0449ac3` — default is DeGame and legacy `DeGameTV` platform registry labels are normalized to DeGame without overwriting custom white-label names.
- `supabase/functions/send-watch-email/index.ts`: `a84abd0ea3fb7e89995559f877f9608254a75b5c` — guest ticket email copy uses DeGame.

The connected public branding registry still stores the legacy `DeGameTV` name; the frontend compatibility normalization handles it. No database setting was changed. Existing SVG asset filenames/visual lockup and the social metadata handle `@DeGameTV` remain legacy assets/handles pending a dedicated brand-asset and social-handle review. The new canonical domain metadata is an intended target only; Vercel/DNS activation remains pending. The email copy change does not activate delivery; the email provider and public origin remain blocked.

The Vercel deployment generated for frontend commit `c38b675734c41d07ff50f1c156740297b0449ac3` was also cancelled by the project's ignored-build-step configuration. Thus these source changes passed local CI checks but have not been deployed to the public site.

## 6. Current route and UX findings

Primary route source: `src/App.tsx`.

Public/viewer routes currently include:
`/`, `/cinema`, `/cinema/:id` (redirect), `/movie/:slug`, `/content/:id`, `/auth`, `/creator/onboarding`, `/production`, `/reset-password`, `/refund-policy`, `/terms`, `/privacy`, `/faq`, `/contact`, `/producers`, `/apply-filmmaker`, `/buy/:slug`, `/watch/:watchCode`, `/live/watch/:streamId`, `/live/claim`, `/payment/return`, `/event-invite/accept`, `/invited/:screeningId`, `/tickets` (redirect), `/dashboard`, `/support`, `/support/agent` and `/filmmaker` (redirect).

Studio routes include:
`/studio`, `/studio/create`, `/studio/movies`, `/studio/submit` (redirect to Create), `/studio/screenings`, `/studio/earnings`, `/studio/analytics`, `/studio/analytics/:screeningId`, `/studio/live` (redirect to Create live flow), `/studio/live/manage`, `/studio/team`, `/studio/profile` and `/studio/fan-blast`.

Admin routes include:
`/admin`, `/admin/users`, `/admin/screenings`, `/admin/tickets`, `/admin/promo-codes`, `/admin/sales`, `/admin/payouts`, `/admin/gifts`, `/admin/support`, `/admin/support/knowledgebase`, `/admin/godmode`, `/admin/filmmaker`, `/admin/filmmaker-applications`, `/admin/studio-applications`, `/admin/settings/payment-gateways`, `/admin/settings/email` and `/admin/settings/branding`.

### Concrete reconciliation findings

1. **Brand:** Public route copy still contains DeGameTV labels in several screens, despite the new canonical brand being DeGame. Repository/project slugs remain technical identifiers.
2. **Home:** `src/pages/Index.tsx` currently selects the first published screening as the hero, displays a countdown and a “Now Showing” rail. It does not yet implement the adaptive live/premiere hero, curated Live Now rail, weekly premiere timeline and full catalogue rails in The Premiere Night specification.
3. **Application shell:** Public `MainLayout`, Studio `StudioLayout` and Admin layouts are separate. A shared Watching/Studio/Admin mode-switcher shell is not evident in the current route architecture.
4. **Creator onboarding:** `/apply-filmmaker` and `/creator/onboarding` are separate routed entry points. `/filmmaker` redirects to Apply. `src/pages/FilmmakerSubmit.tsx` exists but is not routed in `App.tsx`. This needs one canonical Become a Creator path, while preserving safe redirects and existing application records.
5. **Verification:** legacy `profiles.kyc_*` columns coexist with `identity_verifications`, `business_verifications` and `creator_verification_cases`. Current UI and DB paths must be traced before selecting the canonical model. `CreatorVerificationPanel` is embedded in Godmode; separate FilmmakerApplications, StudioApplications and FilmmakerPortal pages also exist. Consolidate only after mapping their data/permissions.
6. **Create:** `src/pages/studio/StudioCreate.tsx` delegates to `StudioSubmit.tsx`; there is a unified entry route, but the full Premiere Night three-column guided editor/preview/readiness workflow has not been verified.
7. **Checkout:** `process-payment` and `process-live-payment` are separate active Edge Functions. Preserve their proven domain rules and consolidate behind shared orchestration/adapters rather than creating one oversized handler.
8. **Playback:** `/watch/:watchCode` and `/live/watch/:streamId` use separate page components. A unified player experience should preserve both route aliases.
9. **Guest VOD vs live access:** `WatchMovie.tsx` validates `watchCode + email` through `validate-watch-code`, requests a protected grant from `get-playback-url`, and records playback heartbeats without requiring login. This is an existing guest playback path. However, `send-watch-email` requires a public canonical site URL and a working email provider; both are currently unavailable, so end-to-end guest pass delivery is blocked. For live, `process-live-payment` accepts guest email, but `LiveGuestClaim.tsx` requires sign-in/account creation and `LiveWatch.tsx` requires an authenticated user before `authorize-live-playback`. Therefore guest live purchase → email → enter live is not currently guest-first.
10. **Live room:** `LiveWatch.tsx` currently renders HLS playback, contributions, contribution feed and gift overlay. It does not mount a live broadcast chat or the existing `LiveReactions` component. `LiveReactions` is a separate broadcast-reaction component; it is not a Twitch/Kick-style chat. Support chat is a separate support workflow.
11. **Live provider pipeline:** live and media provider source contracts exist, but provider bindings are not enabled. Actual browser/encoder ingest, stream health, failover, recording and replay remain externally blocked/unverified.
12. **Wallet/ledger:** both `wallet_ledger` and `personal_wallet_ledger` physically exist. A migration named `unify_personal_and_creator_wallet_activity_without_duplicates` exists, but a unified activity view does not by itself prove one canonical financial journal. Both tables currently have zero rows. Reconcile ownership, account semantics, immutable entries, balances, refunds, fees and settlement before any ledger migration.
13. **My Seats/ticket projection:** the database has a `user_ticket_entitlements` view with `security_invoker=true` and authenticated SELECT only; it unions legacy `screening_tickets` and canonical live `tickets`. However, `UserDashboard.tsx` still queries only `screening_tickets`, so canonical live tickets do not appear in the dashboard. The view also omits `watch_code`; in the current 10 screening-ticket rows, `ticket_code` differs from `watch_code` in all 10, so the view cannot directly construct VOD watch links. The dashboard must use a unified pass projection plus a secure source-specific watch-code lookup (or a reviewed view extension), then show Live/Upcoming/Replay/Expired states. Do not substitute ticket_code for watch_code.
14. **Provider config:** the current canonical path is `service_provider_bindings` + Vault, used by ProviderRegistryPanel and checkout/webhook/status/refund functions. Legacy `payment_provider_configs` RPCs and `payment_gateways` rows remain in the DB; map their callers before retirement. Do not mistake provider account config, capability routing and legacy tenant config for interchangeable objects.
15. **Admin:** Godmode includes provider registry, runtime controls, branding, wallets, events, creator verification and domains; multiple separate admin pages and unrouted feature pages remain to be mapped. Do not delete or retire pages solely because they are not direct routes.
16. **Unrouted candidates:** the source tree includes admin analytics, live StreamManagement, marketplace, OTT, XR, tenants, modules and DeveloperPlatform pages. Verify whether these are embedded, routed indirectly, feature-gated or truly orphaned before changing them.

## 7. PR #2 reconciliation — do not merge directly

Open draft PR #2, “Implement Creator OS scheduled events, private screenings and fan commerce”:
- Head: `7a001b0e12d8d4e5cb74257db00b739c1c1a9f51`.
- Base SHA: `dde28fcd8c05974e819a98e3dca1596082c3a8c5`.
- 144 commits, 55 changed files, 3,870 additions, 156 deletions.
- It is draft and GitHub reports mergeable=false.
- Main has advanced 996 commits from the same base. PR #2 must be reconciled feature-by-feature, not merged as a bulk patch.
- 28 changed paths are not present on current main, including private invitation UI/functions, delivery confirmation, a gift feed, a notification workflow, a Supabase deploy workflow, 20 event-commerce migrations and an E2E spec. 27 changed paths already exist on main but differ from the PR version.
- Some PR features may already have been superseded by later main migrations/services. Compare semantics, schema and runtime state before porting anything.
- Historical Vercel bot comments report the free-plan daily deployment limit; current deployment status was not established in this audit.

### PR #2 feature-by-feature reconciliation against current main and connected DB

The following comparison was performed after the initial path comparison. It prevents importing superseded PR migrations or duplicating existing main services.

| PR #2 addition | Current main / connected DB evidence | Reconciliation decision |
|---|---|---|
| `EventInvitationsDialog.tsx` | `src/components/studio/EventInvitations.tsx` is embedded in `StudioScreenings.tsx` | Existing equivalent; do not port a duplicate dialog |
| `InviteLanding.tsx` | `/event-invite/accept` uses `EventInviteAccept.tsx`; `/invited/:screeningId` uses `InvitedEvent.tsx` | Existing invitation journey; improve only where acceptance criteria show gaps |
| `manage-event-invitations` | Main has `manage-event-invites` with create/accept/revoke/list/my-invitations/get-invited-event actions | Existing equivalent; do not add second function |
| `confirm-event-delivery` Edge Function | Database has `confirm_event_delivery(uuid,uuid,jsonb)`, service-role/super-admin gated | Existing RPC; do not add a duplicate edge wrapper without a client/security need |
| `LiveGiftFeed.tsx` and `event_live_gift_feed` | Main has `get_event_contribution_feed` RPC, `EventContributionFeed.tsx` and `LiveGiftOverlay.tsx` | Existing display path; no duplicate feed table needed unless measured load/Realtime requirements justify it |
| `event_settlement_holds` extensions | Table exists with content target, delivery evidence, delivery confirmation and release timestamps; `guard_event_settlement_hold`, `confirm_event_delivery` and `refresh_event_settlement_holds` exist | Main has evolved settlement logic; compare semantics before any change |
| `event_notification_outbox` | Table and `dispatch-event-notifications` worker exist; `claim_event_notification_outbox` exists | Existing outbox; no duplicate table/worker |
| Generic `event_ticket_reservations` + `live_streams.ticket_capacity` | Neither table nor `ticket_capacity` column exists. Main has `event_early_bird_reservations` only, which reserves early-bird slots | **Genuine gap:** general event capacity/atomic inventory reservation is not proven; design canonical reservation model before porting |
| Complimentary private invitation ticket issuance | Current `manage-event-invites` accepts invite; `InvitedEvent.tsx` lets an accepted user claim a free pass or purchase a paid ticket. No `accept_event_invitation` RPC or invite-linked complimentary ticket columns found | Current invite acceptance is not auto-ticket issuance. Decide whether automatic complimentary pass on acceptance is a required DeGame policy; do not add silently |
| Ticket playback session table | PR table `screening_ticket_playback_sessions` absent. Main uses `screening_playback_sessions`, `authorize_screening_ticket_playback` and legacy ticket session fields/RPC | Main appears to have a canonical replacement; test both canonical and legacy paths rather than porting another session table |
| Verified gift feed table | Absent; current contribution feed RPC is used by the UI | Existing functional approach; realtime/performance remains a separate verification task |
| Content-level fan contributions and settlement | `event_contributions.content_id` and `event_settlement_holds.content_id` exist | Existing equivalent; verify ledger and settlement end-to-end |
| Durable notifications and settlement release | Outbox, cancellation enqueue RPC, settlement hold guard, delivery confirmation and settlement maintenance exist | Core foundations exist; lifecycle coverage and crash/retry behavior need further tests |
| Worker lease recovery (`claimed_at`) | `event_notification_outbox` has no `claimed_at`; claim RPC reclaims `processing` rows based on `created_at < now()-15 minutes` | **Reliability gap:** lease timestamp/heartbeat semantics should be evaluated to prevent a long-running worker from being reclaimed and sending duplicate notifications |
| Event lifecycle status notifications | `manage-event` explicitly queues cancellation notifications; no screening lifecycle notification trigger was found in the current trigger inventory | **Coverage gap to verify:** start/live/replay/ended transitions need idempotent outbox notifications |
| Screening ticket revocation | `screening_tickets` has refund/session fields but no `revoked_at`; canonical `tickets` does have `revoked_at` | Legacy screening-ticket revocation model is incomplete relative to the PR; define canonical entitlement revocation before changing schema |
| `event-commerce.spec.ts` | Not present in main; CI currently has only 6 Playwright tests, 5 skipped | **E2E gap:** create dedicated checkout, capacity, invitation, gift and settlement scenarios after test environment is provisioned |

Current main migration equivalents include:
- `20261120005608_atomic_early_bird_capacity_reservations.sql`
- `20261120010000_event_notification_outbox_worker_claim.sql`
- `20261120010320_event_contribution_payment_and_settlement.sql`
- `20261120020218_unify_screening_playback_concurrency_limits.sql`
- `20261121034227_unified_ticket_entitlements_and_screening_settlement_alignment.sql`

The current `guard_event_settlement_hold` trigger derives `release_at` only when event end and delivery evidence exist, so the main settlement path has important safeguards. Preserve those invariants. The current notification claim RPC uses the outbox row's `created_at` as its stale-processing cutoff; this is less precise than a dedicated claim lease.

## 8. Migration-history blocker — do not run db push

- Repository contains 274 migration SQL files; connected Supabase records 272 migrations.
- Three local migration version prefixes are duplicated:
  - `20261118133000`: local `persist_creator_industry_metadata` → remote `20261118122139`; local `service_provider_registry_v1` → remote `20261118053327`.
  - `20261118140000`: local `creator_os_lifecycle_entitlements_and_provider_events` → remote `20261118225453`; local `secure_business_verification_runtime_material` → remote `20261118053512`.
  - `20261118150000`: local `qualify_pgcrypto_random_bytes` → remote `20261118230054`; local `secure_studio_account_self_status_rpc` → remote `20261118124053`.
- 257 local migration filenames have a remote migration name match after normalizing an embedded timestamp prefix. This is a name-level map, not yet complete content-hash certification.
- 12 legacy UUID-named local migration files were compared to remote `schema_migrations.statements` arrays; all 12 matched exactly after SQL comment/whitespace normalization, although their remote version numbers differ by 0–2 seconds. The 13th UUID migration (`20260705083556_1826...`) also matched the remote statements exactly; the remote row retains its original timestamp-prefixed name.
- Three other filename/name mismatches were investigated:
  - `limit_checkout_to_deployed_paystack_adapter` exactly matches remote `limit_checkout_to_verified_paystack_adapter`.
  - `require_verified_email_for_live_ticket_claim` exactly matches remote `require_verified_email_live_ticket_claim`.
  - `creator_self_publish_content_creation` is a partial prefix of remote `creator_self_publish_content_context_validation`; both `create_creator_submission` and `publish_creator_content` functions exist in the connected database, with the remote migration containing both.
- Two local migration files have no direct remote migration record:
  - `move_payment_gateway_secrets_to_vault` is stale/superseded by remote `migrate_legacy_payment_credentials_into_vault`, which migrates credentials to `payment_provider_configs` and nulls legacy secret columns. The local migration would add secret references to the legacy table and must not be applied.
  - `enable_screenings_realtime_for_native_clients` has no matching migration record, but `public.screenings` is already in `supabase_realtime`; its effect is present and it must not be blindly applied.
- One remote migration, `20261118050057_configure_canonical_payment_return_origin`, has no corresponding local migration file. Its database setting exists and currently points to a private Lovable preview origin.
- The three renamed migration matches map to remote versions: `limit_checkout_to_deployed_paystack_adapter` → `20261118045702_limit_checkout_to_verified_paystack_adapter`; `require_verified_email_for_live_ticket_claim` → `20261118061835_require_verified_email_live_ticket_claim`; `creator_self_publish_content_creation` → `20261118063107_creator_self_publish_content_context_validation` (remote combined migration includes both creator submission and publish functions).
- The three duplicate local version prefixes map to distinct remote migration records with different original version numbers; local files appear to have been re-stamped/reorganized after application. The CLI cannot safely treat the current local directory as a clean pending-migration queue.
- **Hard stop:** do not run `supabase db push`, `--include-all`, migration repair or remote DDL until all 274 files are mapped one-to-one (or explicitly classified stale/superseded), the remaining name matches are content-verified, duplicate prefixes are resolved in a reviewed migration-directory strategy, and a safe migration plan is approved.
- Do not mark a migration applied based on name similarity alone or rewrite the remote applied history.
## 9. Immediate implementation blockers and priorities

| Priority | Finding | Required action |
|---|---|---|
| P0 | Migration history has duplicate local versions and remote/local drift | Build exact content/version map; no db push until resolved |
| P0 | CI E2E secrets absent; 5/6 tests skipped | Provision dedicated disposable test identities and provider fixtures; make CI fail/mark blocked when required E2E is skipped |
| P0 | Database security tests skipped in CI | Configure least-privilege CI database credentials or a safe disposable DB workflow |
| P0 | Guest live purchase is not proven to enter live playback without sign-in | Reconcile ticket claim, email link and playback authorization |
| P0 | No live video provider bindings; payment and email providers disabled | Provider onboarding, secrets, health and sandbox tests; no live activation yet |
| P1 | Multiple identity/onboarding/review paths | One canonical verification journey and queue, migrate compatibly |
| P1 | Two checkout functions and two playback routes | Shared orchestration and unified player with aliases |
| P1 | Two financial ledger tables with different wallet domains, plus legacy payment config objects alongside the active capability registry | Trace account semantics and legacy RPC callers; retain one canonical capability/Vault path without collapsing distinct responsibilities |
| P1 | No broadcast chat/moderation experience in live room | Design and implement a separate live-community domain |
| P1 | Home, app shell, ticket and event surfaces do not yet match The Premiere Night | Incremental design implementation after domain wiring |
| P1 | Open PR #2 not mergeable and contains 28 absent paths | Reconcile and selectively port missing, still-valid functionality |

## 10. Work already performed in this run

- Fixed the nullable upload-session owner narrowing in `supabase/functions/media-ingest-worker/index.ts`.
- Commit: `ece5b9cdea569512a845c126fc0145dcf655e74f`.
- Exact-commit Quality Gate and Phase 2 Certification succeeded.
- T1 CI checks passed. T2 real-system media callback, provider, payment and authenticated E2E remain unverified because required test credentials/providers are absent.
- No remote function deployment, database migration or production configuration change was performed.

### CI and independent Home implementation after baseline

- `.github/workflows/quality-gate.yml` commit `ce50165d72afe59fc1b6bb024c2a750b5f6b1fe2` replaces `supabase/setup-cli@v1` with `supabase/setup-cli@v3` pinned to `v2.stable`. This avoids the `latest` release lookup that had failed with GitHub API rate limiting, while keeping CLI v2 command semantics. The next run installed Supabase CLI `2.122.1` successfully. The database test step still skips because CI database credentials are absent.
- `src/pages/Index.tsx` commit `1c033bab215dadd46ddabfc502a6486a81907341` adds the seven-day Premiere Week timeline using actual published future screenings, local countdown labels, price-aware ticket/details links, and loading/empty states. It changes the homepage signature to “Tonight on DeGame”, filters past events from the Coming Up rail, and removes the fixed 90-day replay claim.
- `tests/e2e/premiere-week.spec.ts` commit `16f25c8bbb191bdaff46d8a0d3431462e493b3c4` adds public desktop and mobile smoke tests for the schedule.
- Quality Gate run `49556691619` at source commit `1c033ba`: lint, typecheck, production build, Edge Function checks and pinned Supabase CLI setup passed; accessibility and Playwright were still running at the last check. Database tests skipped due missing secrets.
- Vercel deployment `dpl_BAs9kmb7G8NMrviF5fPHuPMP32Kd` for commit `1c033ba` was canceled by the configured ignored-build-step. This code is not deployed to the public site. No production settings were changed.
- The first new Home E2E run failed because `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` were empty in CI, preventing the public app shell from initializing. `.github/workflows/quality-gate.yml` commit `41b9d8e21cf77ec3cf0b616aba7a84e9122a5692` now supplies an isolated local placeholder endpoint/key only in the Playwright job when those secrets are absent. This is not a backend substitute and is not used for deployment. Latest Quality Gate run `49558241902` passed the public UI suite; authenticated E2E and database SQL tests remain skipped without real CI credentials.


### Accessibility hardening

- With the E2E-only Supabase fallback enabled, the axe audit ran against the real public shell and uncovered 11 serious color-contrast violations across 11 routes. The affected elements were the shared primary ticket CTA, primary buttons and the Contact submit button; the issue was the configured red primary color paired with white foreground text.
- `src/components/branding/BrandingProvider.tsx` commit `b568c249e80ab387dcc638ba0665357f3a1a6ef7` now computes relative luminance and chooses black or white foreground according to the stronger WCAG contrast for admin-configured primary/accent colors. `src/index.css` commit `aa8ed7a2a15497200188ec8b500e2c3c471fd8d9` updates default primary/sidebar foreground tokens.
- Quality Gate run `49558241902` passed with the fix: lint, typecheck, production build, Edge Function checks and CLI setup passed; axe covered 13 routes with zero serious/critical violations (two non-blocking findings on `/cinema`); Playwright ran 8 tests, 4 passed and 4 credential-dependent tests skipped. The two new public desktop/mobile Premiere Week tests passed using the isolated local placeholder backend. Real catalogue/backend journeys remain unverified.

- The separate Phase 2 Certification workflow initially failed at Playwright because it did not receive the E2E-only fallback variables; `.github/workflows/phase2-certification.yml` commit `a395ef7e4ab3488f8185a69a00406e52ec5f5852` now aligns it with Quality Gate. Replacement Phase 2 run `49558837668` passed; Playwright 4 passed and 4 credential-dependent tests skipped.
- `scripts/a11y-audit.mjs` commit `53bce5be27aa09980fb411c0436a35e535c2a5b6` now prints non-blocking axe rule IDs and target selectors, not just totals. This is to identify the two non-blocking findings on `/cinema`; Quality Gate run `49559112229` was in progress at last check.
- The first Cinema semantic-shell correction removed the missing-main and missing-h1 findings. Quality Gate run `49559788124` then reported one moderate `heading-order` finding on `/cinema`; it is non-blocking but remains in the remediation queue.
- `src/components/auth/FeatureGate.tsx` commit `8b34de185f8f394e44f70e4ec17e2f3e153549a8` now gives all route-level feature-gate loading/unavailable states a semantic main landmark, h1 and return link.
- The axe route list was expanded to 20 public routes in `scripts/a11y-audit.mjs` commit `aded94a4d91ce36831b88e9a6b6b288471bb7b3f`; commit `002d53506859d28b4a409abc2d3ce37a80b5aecd` adds HTML/failure context for non-blocking findings. Quality Gate run `49560274459` and Phase 2 run `49560274371` were pending at last check.
- The expanded diagnostics identified the remaining moderate `heading-order` violation as the footer's `Browse` h3 following the Cinema fallback h1. `src/components/layout/Footer.tsx` commit `60d573cfb4f7aaeb304f6913c460a3d9ba3576bd` changes the footer section headings to h2 and updates footer branding/copy to DeGame. Quality Gate run `49560996964` passed: all 20 public routes returned zero axe findings, and Playwright passed 4 tests while skipping 4 credential-dependent tests. Phase 2 run `49560997139` was still in progress at last check.
- Footer headings were changed from h3 to h2 in `src/components/layout/Footer.tsx` commit `60d573cfb4f7aaeb304f6913c460a3d9ba3576bd`. Quality Gate run `49560996964` verified the fix: 20 public routes, zero axe findings, 4 Playwright passes and 4 credential-dependent skips.
## 11. Next audit/implementation sequence

1. Finish `DEG-BASE-001`: exact migration mapping, all relevant routes and service consumers, PR #2 feature-by-feature reconciliation, provider capability inventory, deployment verification and current DB security function review.
2. Make E2E and database CI evidence real rather than green-with-skips.
3. Reconcile identity/onboarding and verification queue.
4. Reconcile canonical event/catalogue lifecycle, ticket, checkout, playback and financial ledger invariants.
5. Wire the configured media and payment provider paths in test mode and prove guest-first entry.
6. Implement broadcast chat/moderation and the rest of live/community parity.
7. Build the Premiere Night UI against real lifecycle and entitlement data.
8. Complete discovery, memberships, external integrations, God Mode and mobile.
9. Run full exact-commit E2E and production certification.

## 12. Audit limitations

- This audit inspected the current tree, primary route file, key user journeys, selected services/functions, current Supabase inventory/advisors and connected CI.
- It did not exhaustively inspect every one of the 919 tree entries, every migration body, every SQL function/policy, every frontend component, all Vercel settings, real provider accounts or live site behavior.
- Findings labelled “candidate”, “not evident”, “unverified” or “requires reconciliation” must not be promoted to confirmed absence until the remaining source/schema/runtime checks are completed.
