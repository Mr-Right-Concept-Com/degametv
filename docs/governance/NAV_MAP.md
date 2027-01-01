# DeGame — Product Navigation and Implementation Map

**Product:** DeGame
**Primary domain:** `degame.tv`
**Repository:** `Mr-Right-Concept-Com/degametv`
**Audited code-source SHA:** `0c6042e6818840ddca3e5dac5d2920af56c5f10a` (pushed to `main`; exact-SHA GitHub Actions run `53194621688` passed)
**Status:** TanStack inventory refreshed 2027-01-01; 103 route files enumerated, including 33 Admin route modules. The map records registered topology and verified navigation contracts, not blanket functional acceptance of every route/action. See the current 17-screen + Obi inventory for remaining journey gaps. See [Baseline Audit](../audits/2026-12-15-degame-baseline-audit.md) and [ADR-018](../architecture/ADR-018-TANSTACK-START-MIGRATION.md).

## Authoritative target documents

- [Autonomous Engineering Master Prompt](../MASTER_PROMPT.md)
- [Product Governance Control Index](CONTROL_INDEX.md)
- [Product Constitution](PRODUCT_CONSTITUTION.md)
- [Architecture Decision Register](ADR_REGISTER.md)
- [Master Product Specification](../product/MASTER_PRODUCT_SPEC.md)
- [The Premiere Night Design System](../product/DESIGN_SYSTEM_PREMIERE_NIGHT.md)
- [Competitor Benchmark](../product/COMPETITOR_BENCHMARK.md)
- [Architecture and Domain Contracts](../product/ARCHITECTURE_DOMAIN_CONTRACTS.md)
- [Verification Protocol](VERIFICATION_PROTOCOL.md)
- [Strategic Roadmap](ROADMAP.md)
- [Ordered Execution Queue](QUEUE.md)
- [Current Development State](STATE.md)
- [Implementation and Evidence Ledger](LEDGER.md)
- [Connected Baseline Audit](../audits/2026-12-15-degame-baseline-audit.md)

## 1. Current route inventory — TanStack file routes (`src/routes/**`)

### Public/viewer
| Route | Component / behavior | Status |
|---|---|---|
| `/` | `src/pages/Index.tsx` | “Tonight on DeGame” signature; featured upcoming published screening, seven-day `PremiereWeekStrip` timeline, local countdowns, price-aware ticket/details actions, loading/empty states and Coming Up rail. Live Now/replay/category/personalised rails remain incomplete. |
| `/cinema` | `src/pages/Cinema.tsx` | MainLayout owns the page shell; catalogue FeatureGate is inside it with semantic unavailable fallback. Footer heading hierarchy is accessible. |
| `/cinema/:id` | Redirect to `/cinema` | Alias |
| `/movie/:slug` | `MovieLanding` behind route-level `FeatureGate` | Existing title landing; default gated fallback now exposes main landmark + h1. Full microsite design/real data journey unverified. |
| `/content/:id` | `ContentLanding` behind route-level `FeatureGate` | Existing content landing; default gated fallback now exposes main landmark + h1. Full microsite design/real data journey unverified. |
| `/auth` | `Auth` | Existing auth |
| `/creator/onboarding` | `CreatorOnboarding` behind `ProtectedRoute` | Separate routed application path |
| `/production` | `ProductionStorefront` | Existing storefront |
| `/reset-password` | `ResetPassword` | Existing |
| `/refund-policy`, `/terms`, `/privacy`, `/faq`, `/contact` | Static information pages | Existing |
| `/producers` | `Producers` | Existing |
| `/apply-filmmaker` | Redirect to `/creator/onboarding` | Legacy alias |
| `/buy/:slug` | `BuyTicket` behind route-level `FeatureGate` | Checkout entry; default gated fallback is semantic. Real payment/guest checkout E2E not verified. |
| `/watch/:watchCode` | `WatchMovie` behind route-level `FeatureGate` | VOD/watch-code player; default gated fallback is semantic. Guest VOD flow exists but email delivery/provider readiness remains blocked. |
| `/live/watch/:streamId` | `LiveWatch` behind route-level `FeatureGate` | Separate live/replay player; currently requires authenticated user; guest live entry remains a P0 gap. |
| `/live/claim` | `LiveGuestClaim` behind route-level `FeatureGate` | Guest claim entry; current claim/playback continuity still requires sign-in; E2E not verified. |
| `/payment/return` | `PaymentReturn` | Payment return |
| `/event-invite/accept` | `EventInviteAccept` | Invitation acceptance |
| `/invited/:screeningId` | `InvitedEvent` behind `ProtectedRoute` | Private event |
| `/tickets` | Protected redirect to `/dashboard?tab=tickets` | Alias |
| `/dashboard` | `UserDashboard` behind `ProtectedRoute` | Viewer dashboard; not yet Premiere Night My Seats |
| `/support`, `/support/agent` | Support pages | Support domain, not broadcast chat |
| `/filmmaker` | Redirect to `/creator/onboarding` | Legacy alias |

### Studio
| Route | Component / behavior | Status |
|---|---|---|
| `/studio` | `StudioDashboard` via `StudioLayout` and `ProtectedCreatorRoute` | Existing creator dashboard |
| `/studio/create` | `StudioCreate` → `StudioSubmit` | One Create entry; full guided preview workflow unverified |
| `/studio/movies` | `StudioMovies` | Existing catalogue |
| `/studio/submit` | Redirect to `/studio/create` | Legacy alias |
| `/studio/screenings` | `StudioScreenings` | Existing events |
| `/studio/earnings` | `StudioEarnings` | Existing earnings |
| `/studio/analytics`, `/studio/analytics/:screeningId` | `StudioAnalytics` | Existing analytics |
| `/studio/live` | Redirect to `/studio/create?flow=live&type=live` | Live create alias |
| `/studio/live/manage` | `StudioLive` | Existing live management |
| `/studio/team` | `StudioTeam` | Existing |
| `/studio/profile` | `StudioProfile` | Existing |
| `/studio/fan-blast` | `StudioFanBlast` | Existing promotion surface |

### Admin — registered route inventory

The current source of truth is `src/lib/admin/adminRouteRegistry.ts`. It contains 32 route definitions and 35 route-file references; all 33 modules under `src/routes/admin` are represented (aliases/layout references account for the additional references). The registry regression suite verifies concrete route-module imports and guards. The grouped route inventory is:

| Admin section | Registered paths |
|---|---|
| Overview | `/admin`, `/admin/`, `/admin/analytics` |
| Live & Distribution | `/admin/live`, `/admin/ott`, `/admin/screenings`, `/admin/ticketing` |
| Commerce & Revenue | `/admin/tickets`, `/admin/promo-codes`, `/admin/gifts`, `/admin/marketplace`, `/admin/monetization`, `/admin/sales`, `/admin/payouts` |
| Creators & People | `/admin/creators`, `/admin/users`, `/admin/filmmaker-applications`, `/admin/studio-applications` |
| Platform | `/admin/developer`, `/admin/xr`, `/admin/providers`, `/admin/godmode` |
| Support | `/admin/support`, `/admin/support/`, `/admin/support/knowledgebase` |
| Settings | `/admin/settings`, `/admin/settings/`, `/admin/settings/email`, `/admin/settings/payment-gateways`, `/admin/settings/brand-profiles`, `/admin/settings/verification` |
| Adjacent review portal | `/filmmaker` |

**Verification boundary:** Admin route registry/import tests, local `navigation-stability.spec.ts` (1/1) and exact-SHA CI navigation E2E passed. This does not prove authenticated Admin actions, server-side permission outcomes, route-to-data/action completeness, tenant isolation for every workflow, mobile/tablet acceptance or screen-reader accessibility. Those remain PRP-02/03 gates.

**Previously flagged candidates now registered:** Admin analytics, live `StreamManagement`, marketplace, OTT, XR and Developer Platform. Any remaining tenants/modules candidates still require dependency and permission inspection before route removal or consolidation.

## 2. Frontend architecture and domain entry points

| Capability | Current source | Related route | Status |
|---|---|---|---|
| Root router/providers | `src/routes/__root.tsx`, `src/router.tsx`, `src/components/routing/AppProviders.tsx` | All | TanStack Start document/runtime and file-route tree; page internals remain behind a temporary React Router memory adapter. |
| Public shell | `src/components/layout/MainLayout.tsx`, Navbar, Footer | Public/viewer | MainLayout includes Navbar/Footer/AIConcierge; Footer uses h2 section headings and DeGame brand copy. |
| Studio shell | `src/components/studio/StudioLayout.tsx` | Studio | Separate shell; no unified three-mode shell proven |
| Homepage | `src/pages/Index.tsx`, `PremiereWeekStrip` | `/` | Seven-day published-future-screening timeline, local countdown, price-aware CTA and explicit loading/empty states. No fabricated LIVE status. |
| Creator formats and validation | `src/lib/validations/creatorOS.ts` | `/studio/create` | 15 content formats, rights/pricing/application schemas |
| Studio Create | `src/pages/studio/StudioCreate.tsx`, `StudioSubmit.tsx` | `/studio/create` | Entry unified; guided form/preview/readiness E2E unverified |
| Live player | `src/pages/LiveWatch.tsx` | `/live/watch/:streamId` | HLS, contribution feed, gift overlay; auth required |
| Live reactions | `src/components/video/LiveReactions.tsx` | Not mounted in LiveWatch | Broadcast reactions only; not full chat |
| Viewer dashboard | `src/pages/UserDashboard.tsx` | `/dashboard` | Queries `screening_tickets` only; canonical live `tickets` omitted; My Seats redesign pending |
| Creator verification widget | `src/components/admin/CreatorVerificationPanel.tsx` | Embedded in Godmode | Separate from older review pages |
| God Mode | `src/pages/admin/Godmode.tsx` | `/admin/godmode` | Settings, providers, global/releases, AI/governance, branding, users/roles, wallets, tiers, events, banners, audit, security, creators and domains |

### Verified frontend hardening since baseline
- `src/components/auth/FeatureGate.tsx`: route-level loading/unavailable fallback includes a semantic main landmark, h1 and return link.
- `src/pages/Cinema.tsx` + `src/App.tsx`: Cinema feature gate is inside MainLayout; `/cinema/:id` aliases to `/cinema`.
- `src/components/branding/BrandingProvider.tsx`: computes accessible black/white foregrounds from admin-configured primary/accent colors using relative luminance.
- `src/components/layout/Footer.tsx`: h2 footer section headings and canonical DeGame public branding.
- `scripts/a11y-audit.mjs`: 20 public routes audited; non-blocking diagnostics include HTML context.

## 3. Backend functions and service entry points

| Domain | Existing function(s) / API | Status / reconciliation |
|---|---|---|
| Cinema checkout | `process-payment` | Active function; shared orchestration not yet proven |
| Live checkout | `process-live-payment` | Active function; separate checkout path |
| Payment verification/webhooks | `payment-status`, `payment-webhook`, `process-refund` | Existing; real provider E2E blocked |
| Live lifecycle | `media-provider-control`, `live-stream-webhook` | Existing contracts; provider-backed runtime not verified |
| Media ingestion | `media-ingest-worker` | Source nullable-session fix at `ece5b9c`; deployed version 109 not redeployed |
| Playback | `authorize-live-playback`, `authorize-screening-ticket-playback` RPC, `get-playback-url`, `validate-watch-code`, `record-watch-heartbeat` | Separate live/VOD paths; consolidate experience without losing entitlement rules |
| Guest VOD tickets | `WatchMovie.tsx` → `validate-watch-code` → `get-playback-url` → `authorize_legacy_screening_ticket_playback` → `record-watch-heartbeat`; `send-watch-email` | Email/watch-code playback path exists without login; email copy now says DeGame, but actual delivery is blocked by canonical URL/email provider config |
| Guest live tickets | `process-live-payment` → `LiveGuestClaim.tsx` → `claim_live_guest_ticket` → `LiveWatch.tsx` → `authorize-live-playback` | Guest checkout accepts email but claim/playback requires sign-in; no-login live entry is a P0 gap |
| Contributions/gifts | `process-event-contribution`, public contribution feed/totals/leaderboard RPCs | Existing financial and display paths; verify against one ledger |
| Creator verification | `submit-identity-verification`, `submit-business-verification`, `admin-creator-verification`, legacy `submit-kyc-application` and review RPCs | Multiple models/paths require canonicalization |
| Domains | `register_release_domain`, `resolve_release_domain`, `ReleaseDomainRouter` | Registry exists; production DNS/TLS lifecycle not verified |
| Notifications | `dispatch-event-notifications` and related worker/outbox migrations | PR #2 adds another candidate path; reconcile with current main |
| Support | Support-specific functions and agent/knowledgebase pages | Keep distinct from broadcast chat |

## 4. Database objects and data ownership (connected project snapshot)

**Connected project:** `dxijsbbdtwtbwdaajiyn`. 82 public tables, all RLS-enabled. 65 have policies; 17 no-policy tables deny client role table privileges. The complete schema/policy inventory is not yet mapped.

| Domain | Existing objects observed | Status / risk |
|---|---|---|
| Catalogue/events | `content`, `screenings`, `live_streams` | 8 content, 5 screenings, 0 live_streams at audit time |
| Tickets/commerce | `screening_tickets`, `tickets`, `user_ticket_entitlements` view, `payments`, `guest_payment_orders`, `live_payment_orders`, `payment_refunds` | 10 screening tickets; 0 canonical live tickets/payments; view unions both ticket sources but dashboard does not use it; view omits `watch_code` (ticket_code differs in all 10 current screening rows) |
| Identity | `profiles`, `user_roles`, `filmmaker_submissions`, `studio_accounts`, `identity_verifications`, `business_verifications`, `creator_verification_cases` | Legacy and newer verification paths coexist |
| Financial | `wallet_ledger`, `personal_wallet_ledger`, event contributions and payout-related objects | Two physical ledgers; zero rows in both at audit time; canonical journal not certified |
| Providers | `service_provider_bindings`, `service_provider_secret_versions`, `payment_provider_configs`, legacy `payment_gateways`, `email_provider_configs` | Current Admin and payment checkout/webhook/status/refund use capability registry + Vault; legacy payment config RPCs/tables remain and need caller audit; no live providers enabled |
| Playback | `screening_playback_sessions`, ticket claims and playback RPCs | RLS enabled; guest/live access continuity needs E2E |
| Domains/branding | `release_domains`, `platform_branding_registry` | Registry exists; only test-like unverified domain row observed |
| Community | `live_reactions`, contribution feeds and support-chat domain | No full broadcast chat/moderation wired into LiveWatch |
| Invitations | `event_access_invites`, `EventInvitations`, `EventInviteAccept`, `InvitedEvent` | Canonical current invitation surface exists. PR #2's separate `manage-event-invitations`, `InviteLanding` and `EventInvitationsDialog` are not present on main and were not imported; verify claim-once, email-bound, expiry, revocation and entitlement invariants before extending. |

## 5. Provider readiness (connected project snapshot)

| Capability | Configured records | Current state |
|---|---|---|
| Payments | Current path: `service_provider_bindings` + `get_service_provider_admin_secret` (Vault); legacy `payment_provider_configs` and `payment_gateways` remain | One Paystack binding disabled; provider config rows disabled/non-live; trace legacy RPC callers before retirement |
| Email | Resend in `email_provider_configs`; `send-watch-email`, `dispatch-email` | Disabled/non-live; test secret ref only; canonical `public_site_url` is private Lovable preview origin, so guest emails/invitations fail closed |
| Video storage/transcode/delivery/scanning | No enabled bindings found | NOT_CONFIGURED / NOT_VERIFIED |
| Twitch/Kick/YouTube | No connected OAuth integration proven | NOT_CONFIGURED / NOT_VERIFIED |
| Custom domains | One test-like `release_domains` record | DNS not verified; SSL not requested |

## 6. Tests, CI and deployment evidence

| Layer | Location / command | Coverage | Audited result |
|---|---|---|---|
| Lint | `npm run lint` in Quality Gate | Repository lint | PASS at code commit `60d573c`; Quality Gate run `49560996964` |
| Typecheck | `npm run typecheck` | App TypeScript | PASS at code commit `60d573c`; Quality Gate run `49560996964` |
| Build | `npm run build` | Vite production build | PASS at code commit `60d573c`; Quality Gate run `49560996964` |
| Accessibility | `npm run test:a11y` | 20 public routes | PASS; zero axe findings across all 20 routes in Quality Gate run `49560996964` |
| Edge contracts/typecheck | Quality Gate Deno steps | All Edge Functions | PASS; shared contracts + all Edge Function type checks in run `49560996964` |
| Browser E2E | `npm run test:e2e`; `tests/e2e/premiere-week.spec.ts` | 8 tests | Quality Gate run `49560996964` and Phase 2 run `49560997139` passed; 4 passed, 4 credential-dependent tests skipped. New public desktop/mobile Premiere Week tests passed. |
| SQL security | `supabase test db` | `supabase/tests` | SKIPPED; CI DB credentials absent (`SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`) |
| Remote schema/migrations | Supabase migration inventory | 274 local vs 272 remote | DRIFT/duplicate versions; hard stop before db push |
| Deployment/runtime | Vercel/site/provider runtime | Not fully inspected | NOT VERIFIED |

## 7. Guest access, canonical domain and deployment readiness

- VOD guest playback can validate a watch code plus matching email and obtain a protected provider grant without an account. Guest email delivery is not operational because the canonical `platform_settings.public_site_url` is not public and Resend is disabled.
- `user_ticket_entitlements` is a `security_invoker=true` view with authenticated SELECT only, unioning `screening_tickets` and canonical `tickets`. `UserDashboard.tsx` currently queries only `screening_tickets`, so live tickets do not appear. The view does not expose `watch_code`; do not treat `ticket_code` as equivalent.
- Live checkout accepts guest email, but the claim page requires sign-in/account creation and the live player requires an authenticated user. This is not the approved guest-first journey.
- Source metadata now targets `https://degame.tv`; the domain is not attached to the Vercel project. Supabase `platform.default.customDomain` is null and `public_site_url` remains a private Lovable preview URL. Do not publish the canonical URL setting until Vercel domain, DNS and TLS are verified.
- Vercel project `degametv` is connected to this repository, but new frontend commits are canceled by the configured ignored-build-step. The latest READY deployment found during the audit is commit `5dc0c53354ca490d510bc50b2837c5346b65fda8` (2026-11-18). The Premiere Week UI and accessibility fixes are committed and CI-verified but not deployed; no public site check is certified.
- Only the generated Vercel domain `degametv.vercel.app` is verified; SSO protection is enabled for non-custom domains. No public `degame.tv` custom domain is configured.

## 8. Migration and pull request control

- 274 local SQL migration files; 272 remote migration records.
- Duplicate local version prefixes: `20261118133000`, `20261118140000`, `20261118150000`.
- Local filename and remote version/name history do not align one-to-one. See audit report. **Do not run db push or migration repair until content-level reconciliation.**
- Draft PR #2: 55 files, 144 commits, base is old, mergeable=false; 28 changed paths absent from main, 27 already exist but differ. Reconcile feature-by-feature; no bulk merge.

## 9. Maintenance rules

1. Populate this map from actual source, database and CI evidence; never invent a route or table.
2. Keep current implementation distinct from target UX.
3. Link each changed route/API/service/database object/provider/worker/test to queue IDs, migration IDs and ledger evidence.
4. Use `NOT_FOUND`, `NOT_CONFIGURED`, `BLOCKED` and `NOT_VERIFIED` precisely.
5. Update this map in the same run as any route, API, service, database object, provider, worker, test or deployment change.
6. No schema migration or remote DDL while the migration history blocker remains open.


## 10. PR #2 reconciliation map — 2026-12-15

- Reconciliation report: `docs/audits/2026-12-15-pr-2-reconciliation.md`; PR #2 closed without merge.
- Current main paths retained: `src/App.tsx`, `src/integrations/supabase/types.ts`, the changed checkout/catalogue/live/movie/ticket/watch pages, Admin payouts, Studio earnings/live/screenings/submit, `supabase/config.toml`, and the current payment, refund, playback, media-provider, event-management, contribution and notification-dispatch functions. Current-main code is authoritative; no stale PR file was copied over it.
- Existing contribution path: `process-event-contribution`, `EventContribution`, `EventContributionFeed`, `LiveGiftOverlay`; PR's separate `LiveGiftFeed` was not added.
- Existing Studio event surfaces: `StudioScreenings`, `EventLifecycleControls`, `EventInvitations`, `EventCommerceSettings`; PR's alternate invitation dialog and token landing route were not added.
- Missing/uncertified requirements remain mapped to `DEG-COMMERCE-001`, `DEG-IDENTITY-001`, `DEG-LIVE-001`, `DEG-PLAYBACK-001`, `DEG-CREATOR-001` and `DEG-OPS-001`: atomic reservation/capacity enforcement, invitation claim/revoke invariants, delivery-backed settlement, outbox leases/retries, ticket validity/session controls and credential-backed E2E.
- PR's 20 migration files are not part of the current schema map. Migration history is still blocked; no PR migration has been applied or certified. Do not infer database objects from the PR branch.
- PR's deploy workflow is not part of deployment topology; it performs broad migration/function deployment and is rejected until migration reconciliation, pinned CLI and approval controls exist.


## 11. Provider and persistence adapter audit — 2026-12-15

### Current main source findings

The current registry/Vault control plane is present, but provider-specific protocol logic is still embedded in business workflow functions. These are migration targets, not approved permanent exceptions:

| Capability | Current workflow paths with inline provider handling | Required adapter boundary |
|---|---|---|
| Payment checkout | `process-payment`, `process-live-payment`, `process-event-contribution`, `personal-wallet-topup` | Checkout request encoding, auth headers, response parsing and normalized errors inside payment adapters |
| Payment verification/webhooks | `payment-status`, `payment-webhook` | Verification request/response, signature validation, event normalization and deduplication inside payment adapters |
| Refund | `process-refund` | Provider refund payload, response/status mapping and idempotency inside payment adapters |
| Email | `dispatch-email` | Provider payload and delivery response mapping inside email adapters |
| Media/storage | `media-ingest-control`, `media-ingest-worker` | AWS-specific storage behavior isolated behind media storage adapters |
| AI | `ai-concierge` | Gemini-specific model routing isolated behind AI inference adapter |
| Provider administration | `admin-provider-control` | Adapter catalogue/capability test contracts; DB settings cannot select arbitrary code |

### Connected DB provider-specific routines

Read-only inspection found:
- `public.admin_configure_email_provider`: fixed Resend row and Vault secret naming.
- `public.admin_configure_payment_provider`: fixed Paystack/Flutterwave/Stripe allowlist; only Paystack can be enabled in this legacy routine.
- `public.create_guest_payment_order`: fixed Paystack/Flutterwave/Stripe allowlist; current cinema checkout calls it.
- `public.get_email_provider_runtime_config`: fixed Resend row and decrypted API-key return.

The inspected EXECUTE grants were postgres/service_role only. The routines are still DB-layer vendor hardcoding and must be replaced after caller mapping and safe migration rehearsal. Do not apply SQL while migration history is blocked.

### Current provider records (safe metadata only)

- `service_provider_bindings`: one Payments/Paystack binding; disabled, non-live, health unknown; credential/webhook Vault references exist.
- `payment_provider_configs`: Paystack, Flutterwave and Stripe rows disabled/non-live; test references only, no live or webhook refs.
- `email_provider_configs`: Resend disabled/non-live; test reference only.
- `payment_gateways`: legacy Stripe/Paystack/Flutterwave rows have enabled flags but no inspected plaintext test/live/webhook credentials. Treat as legacy configuration, not active provider readiness.
- No provider activation or secret retrieval occurred.

### Persistence/database adapter boundary

Frontend and Edge Functions still depend directly on Supabase client/PostgREST/RPC/Auth/Storage/Realtime. ADR-016 now requires DeGame-owned persistence, relational DB, identity/session, object storage, realtime, queue/workflow and Vault ports. The Supabase/Postgres implementation remains the current adapter during staged migration. No blanket client rewrite; preserve RLS, transactions, tenant isolation and immutable ledger invariants.

### Migration and verification status

- Remote DB migration inventory: 272 records; local repository inventory: 274 SQL files.
- Exact content-hash comparison is complete: 245 local files match 243 unique remote versions; 29 local and 29 remote records remain unmatched, including 26 same-name content mismatches. Three duplicate local timestamp prefixes remain. Full dispositions: `docs/audits/2026-12-15-migration-content-hash-reconciliation.md`.
- 82/82 public tables have RLS enabled. This is not proof that policies are correct.
- 48/48 deployed Edge Functions are reported ACTIVE; deployed bundle parity with main source is not proven.
- No production DB mutation, provider activation, secret rotation, function deploy or domain change.

Full evidence: `docs/audits/2026-12-15-provider-migration-reconciliation.md` and `docs/audits/2026-12-15-migration-content-hash-reconciliation.md`. Queue item `DEG-BASE-001` remains IN_PROGRESS; database hardcoding and migration mismatch disposition remain open.


## 12. Provider adapter source map — current verified status 2026-12-15

| Domain | DeGame-owned adapter | Current workflow wiring | Verification |
|---|---|---|---|
| Cinema checkout | `_shared/payment-checkout-adapter.ts` | `process-payment` delegates request/response normalization | Edge typecheck + 33 Deno tests passed; real transaction unverified |
| Live checkout | `_shared/payment-checkout-adapter.ts` | `process-live-payment` delegates request/response normalization | Edge typecheck + 33 Deno tests passed; real transaction unverified |
| Contribution checkout | `_shared/payment-checkout-adapter.ts` | `process-event-contribution` delegates request/response normalization | Edge typecheck + 33 Deno tests passed; real transaction unverified |
| Wallet top-up | `_shared/payment-checkout-adapter.ts` | `personal-wallet-topup` delegates request/response normalization | Edge typecheck + 33 Deno tests passed; real transaction unverified |
| Payment status | `_shared/payment-verification-adapter.ts` | `payment-status` delegates verification request/response | Edge typecheck + 33 Deno tests passed |
| Payment webhook | `_shared/payment-verification-adapter.ts` | Envelope reference/event/transaction extraction, signature verification and success mapping are adapter-owned | Edge typecheck + 33 Deno tests passed |
| Refund | `_shared/payment-refund-adapter.ts` | `process-refund` delegates provider refund mapping | Edge typecheck + 33 Deno tests passed; real refund unverified |
| Email dispatch | `_shared/email-delivery-adapter.ts` | `dispatch-email` delegates message payload/result | Edge typecheck + 33 Deno tests passed; delivery unverified |
| AI inference | `_shared/ai-inference-adapter.ts` | `platform-ai` and `ai-concierge` delegate request/response protocols | Edge typecheck + 33 Deno tests passed; no active AI binding/policy |
| Object storage | `_shared/s3-compatible-storage-adapter.ts` | `media-ingest-control` and `media-ingest-worker` use protocol-neutral object-storage operations | Edge typecheck + 33 Deno tests passed; no active storage binding |
| Provider health | `_shared/provider-health-adapter.ts` | `admin-provider-control` delegates all external health probes; adapter-key validation comes from adapter modules | Edge typecheck + 33 Deno tests passed |

### Static enforcement and exact-commit verification

- `scripts/check-provider-boundaries.mjs` is in Quality Gate. It scans frontend and Edge Function source for direct provider endpoints, SDK imports, provider wire formats and provider identifiers outside adapter modules.
- Quality Gate `49581267364` and Phase 2 Certification `49581267290` succeeded on source commit `9a9726e285cbdc0ba7b81536191455530a55d3ee`.
- Deno shared tests: **33 passed, 0 failed**; all Edge Functions type-checked; provider-boundary guard passed; lint/typecheck/build/accessibility passed; Playwright **4 passed, 4 skipped**.
- Authenticated E2E, database SQL tests and real external provider transactions were not executed. DB tests were skipped because CI database credentials are absent.

### Database provider exceptions

- Four public routines still contain vendor-specific logic: `create_guest_payment_order`, `admin_configure_payment_provider`, `admin_configure_email_provider`, `get_email_provider_runtime_config`.
- Two legacy table constraints still contain provider allowlists: `payment_provider_configs_provider_check`, `email_provider_configs_provider_check`.
- Generic runtime/secret RPCs are vendor-neutral; public views and enum labels had no vendor identifiers in the read-only scan.
- Temporary DB baseline test: `supabase/tests/provider_boundary_baseline.sql`. Not yet executed against the linked database.
- Full DB remediation plan: `docs/architecture/DATABASE_PROVIDER_ADAPTER_BOUNDARY.md`. Guest payment order forward SQL proposal: `docs/architecture/sql/DB-ADAPTER-001-create-guest-payment-order.sql` (review only; not applied).

### Remaining architecture work

- Frontend and Edge Functions still use Supabase client/PostgREST/RPC/Auth/Storage/Realtime directly; migrate one domain at a time behind DeGame-owned persistence, identity/session, storage, realtime and API/event ports.
- No payout execution adapter/workflow exists yet; current admin payout path approves/rejects requests only.
- No canonical payment/email/AI/media provider is active. Do not activate or rotate secrets without explicit approval and real provider E2E evidence.
- 48/48 deployed Edge Functions are reported ACTIVE, but deployed/source byte parity remains unverified. 82/82 public tables have RLS enabled; policy correctness remains a separate verification requirement.

**Baseline:** `DEG-BASE-001` remains IN_PROGRESS. Exact migration hashes are mapped, but the 29/29 unmatched records and full source/SQL/frontend consumer map remain unresolved.


## 11. Provider/DB boundary hardening — 2026-12-15

- **Static boundary:** `scripts/check-provider-boundaries.mjs` covers source/Edge Function provider protocols and now also rejects provider identifiers/protocol markers in SQL migration files changed by the current commit.
- **DB acceptance test:** `supabase/tests/provider_boundary_baseline.sql` requires zero provider-specific public routines, constraints, views and enum labels. Current four routines/two constraints remain legacy debt and are not considered compliant.
- **Canonical provider registry:** `public.service_provider_bindings` remains the sole intended registry; provider-specific HTTP, webhook, SDK and secret handling belongs in code-owned adapters.
- **Compatibility proposal:** `docs/architecture/sql/DB-ADAPTER-002-email-provider-compatibility.sql` bridges legacy email function signatures to the generic registry without naming a vendor; it remains unapplied until live dependency review.
- **Migration gate:** exact content inventory remains 274 local / 272 remote with 29/29 unmatched content records classified but not replay-safe. No production migration is mapped as safe until semantic/schema dependency verification occurs against the actual DeGame database.
- **External access (revalidated 2026-12-15):** the connected `Degame TV and Ihostright modules` Supabase account exposes DeGame project `dxijsbbdtwtbwdaajiyn` directly. Live read-only SQL inspection is available. Production mutation remains separately gated; authenticated E2E and disposable migration rehearsal are not yet certified.


## Founder 17-screen reference benchmark — 2026-12-15

- Target specification: `docs/product/DEGAME_17_SCREEN_REFERENCE_BENCHMARK.md` (17 supplied mobile/desktop references; target only, not implementation proof).
- Shared visual tokens: `src/index.css` (global near-black/charcoal foundation, DeGame red primary actions, restrained gold highlight).
- Existing public Home entry: `/` → `src/pages/Index.tsx` → `MainLayout` / `Navbar` / `Footer`.
- Existing viewer/event routes: `/cinema`, `/movie/:slug`, `/buy/:slug`, `/watch/:watchCode`, `/live/watch/:streamId`, `/dashboard`.
- Existing Studio routes: `/studio`, `/studio/create`, `/studio/live/manage`, `/studio/analytics`, `/studio/earnings`, `/studio/team`, `/studio/profile`.
- Existing Admin routes: `/admin`, `/admin/godmode`, `/admin/filmmaker-applications`, `/admin/studio-applications`, `/admin/settings/*`.
- Route mapping is preliminary; each screen still requires component/service/schema/permission verification before claiming parity.


## Mandatory verification invariant — ADR-017

[ADR-017 — Risk-proportionate independent verification](ADR-017-INDEPENDENT-VERIFICATION.md) is binding for every implementation slice. This map records topology, not proof of operation. Every route, service, database object, provider and user journey changed by a slice must be checked at the exact commit using the applicable risk-tier gates; PostgreSQL evidence is required when database contracts are affected. GitHub Actions/OIDC, Vercel and third-party CI/deployment status are supplementary telemetry only, never acceptance authority. Do not infer runtime, persistence, permission or production behaviour from source presence or remote status. Record evidence in `LEDGER.md`; unresolved items remain partial/unverified.


## 2026-12-17 — Local production-derived baseline

- [20261217135129_production_schema_baseline.sql](../../supabase/migrations/20261217135129_production_schema_baseline.sql) is the single active migration used for disposable local resets only. It was generated from a read-only public-schema dump after `db pull --linked` was blocked by migration-history mismatch; it must not be used for production deployment.
- [migrations_legacy_archive/](../../supabase/migrations_legacy_archive/) retains all 278 historical SQL migrations; no historical file was deleted.
- Exact-commit local PostgreSQL read-back confirms the baseline migration row and `public.create_creator_submission(jsonb)` with `live_event_format`, `release_strategy`, `dynamic_metadata`, and `industry_metadata`. Read-back counts: 88 public tables with RLS enabled, 10 FORCE RLS tables, 135 policies, 40 public triggers, 127 public functions and 464 constraints.
- PostgreSQL lint and current SQL security tests expose unresolved function, grant, policy and fixture failures. The baseline is PARTIALLY_COMPLETED, not a certification of production security or app runtime; details are in [LEDGER.md](./LEDGER.md).


## 7. TanStack Start migration — 2026-12-17

- Canonical route source: `src/routes/**`; generated route tree: `src/routeTree.gen.ts` (generated during Vite build).
- Root document and metadata: `src/routes/__root.tsx`; router registration: `src/router.tsx`; providers: `src/components/routing/AppProviders.tsx`.
- Route registry and temporary page bridge: `src/components/routing/legacy-route-registry.tsx`, `src/components/routing/LegacyRouteBridge.tsx`. The bridge exists only to keep existing page-level React Router hooks/links working while components are converted; all incoming routes are TanStack file routes.
- Runtime/build: `vite.config.ts` (TanStack Start + Nitro + PWA), `package.json`/lockfile (Vite 8, TanStack Start/Router, Nitro 3, Node >=22.22), `vercel.json` (TanStack Start framework).
- PWA: `src/sw.ts`, generated `/sw.js` and `/manifest.webmanifest`; no SPA `index.html` navigation fallback. Only homepage prerendered; no protected/admin/dashboard/studio static HTML.
- Verification: [TanStack dependency preflight 50181023561](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50181023561) passed build, typecheck and 64-route SSR/PWA smoke tests. Authenticated E2E, Vercel production deployment and React Router removal remain open.

## 8. Native Expo client — 2026-12-18

- Phone app: `expo/` (Expo Router; routes in `expo/app/`, theme in `expo/global.css` + `expo/lib/theme.ts`, API transport `expo/lib/lovable-api.ts`, update gate `expo/components/lovable-api-gate.tsx`).
- Phone-called operations: `src/routes/api/public/**` declared with `src/lib/api-route.ts`; shared schemas `src/lib/api-schemas/**`; auth selector `src/lib/api-auth.server.ts`; contract generator `scripts/api-contract.ts`, `scripts/gen-api.ts` (not yet working here — LEDGER `DEG-MOBILE-001`).
- Parked screen: `docs/mobile/whats-on-screen.tsx.txt`. Rule test: `tests/whats-on.test.ts` (`bun test ./tests/whats-on.test.ts`).


---

## 2026-12-18 — Current topology verification boundary

The current-status authority is [SOURCE_OF_TRUTH_RECONCILIATION_2026-12-18.md](./SOURCE_OF_TRUTH_RECONCILIATION_2026-12-18.md). This map's existing route/module inventories are historical until revalidated against exact HEAD `1eef0750f441442b23ac9674a1ac00e72c546b3c`.

Known top-level surfaces in the current tree include the TanStack Start web/PWA app, portable Nitro Node runtime, existing Flutter client under `native/`, and Expo client under `expo/`. Do not infer that every mapped route or mobile screen has a functioning backend contract. Update this map only after exact-source, API, schema, provider and test verification.


## 2026-12-18 — Expo current-source topology correction

The current Expo tree is more advanced than the earlier DEG-MOBILE-001 snapshot, but it is not end-to-end certified:

- App shell/routes: expo/app/_layout.tsx; tabs under expo/app/(tabs)/; event detail expo/app/event/[id].tsx; sign-in and reset-password routes; account and passes screens.
- Shared API contract: generated client expo/lib/api.gen.ts and expo/lib/api-contract.json; server API route source remains under src/routes/api/public/**. Reproducible generation and runtime contract parity remain unverified.
- Identity: expo/lib/supabase-auth.ts uses the existing Supabase client for session restoration/subscription, sign-in, sign-up and sign-out. This is a source-level integration, not full authenticated lifecycle acceptance.
- Event purchase: event detail opens the configured canonical public web checkout at /buy/{slug}; native checkout is not yet proven.
- Notifications: expo/lib/os/notifications.ts contains local notification permission/scheduling/response behavior. No complete remote push registration/delivery path is certified.
- Lovable-named files and EXPO_PUBLIC_LOVABLE_API_URL remain in the current source and must be decoupled under DEG-MOBILE-008. Do not treat Lovable as a DeGame runtime/build dependency.
- No expo/eas.json, expo-updates package dependency or DeGame-controlled OTA implementation was found in the reviewed tree. Release configuration and physical iOS/Android tests remain open.
- The existing Flutter client under native/ remains in the repository. Before duplicating capabilities, reconcile whether it is legacy, auxiliary or still supported; Expo is the current founder-directed native implementation path.

## Unified live-entertainment target map (not implementation proof)

| Target surface | Route family | Canonical dependencies | Acceptance boundary |
|---|---|---|---|
| Event microsite | `/e/:slug` or verified alias | screening/event, media/trailer, tiers, sale window, rights/geo | Server-derived CTA/state; no per-domain event DB |
| Unified watch room | `/watch/:id` | playback authorization, entitlement, live/VOD, session policy | One player adapts to Free/Teaser/PPV/Live/VOD; no private URL/client gate |
| Creator event builder | Existing Studio route family | creator approval, event, media, rights/QC, tiers/split agreement | Draft/publish guards and tenant isolation |
| Live control deck | `/studio/live/:id` | ingest, stream state, simulcast adapters, moderation, gate, recording | Destination failure isolation; honest metrics; audit trail |
| Viewer wallet/library | Existing account/My Seats/Passes routes | canonical tickets, entitlement, receipt, claim, replay expiry/refund | Same pass across web/native/email |
| Social funnel | event microsite/watch room + adapters | permitted teaser/full mirror, shortlink/QR, purchase CTA | Official API eligibility; no scraping |

Founder review cites app source SHA `1eef0750f441442b23ac9674a1ac00e72c546b3c`. Expo API/Auth files exist in the reviewed control snapshot; native checkout/player/remote push/full deep links/OTA/device/store readiness remain unverified. Reconcile existing Flutter `native/` tree before duplicating Expo features. Lovable scaffolding is inherited debt, not an accepted dependency. Target paths must be mapped against actual TanStack routes before adding routes.


## Obi acceptance mapping — target only, not implementation proof

Canonical scenario and scope: docs/product/OBI_END_TO_END_CREATOR_CASE_STUDY.md. Map each of its 22 journey steps to the existing verified route, API, domain service, persistence object, provider capability and test as each slice is audited/implemented. Expected domain families: canonical Auth/profile/capability grants; discovery/follows/catalogue; checkout/tickets/entitlements; playback/live/recording/replay; community/moderation; gifts/tips/subscriptions; Creator onboarding/Studio; media/rights/QC/paid VOD; events/screenings; Page/team/RBAC; ledger/settlement/payout; notification/outbox; web/PWA/native account and player lifecycle. This is a target map only. Do not infer a route, table, API, provider, or runtime behavior exists from this list. Update individual mappings only with exact-source, schema and runtime evidence under ADR-017.


## 2026-12-18 — exact current-main source and connected-runtime inventory

**Audited tree:** pre-control-update main commit 574db11f830cb96ffaaa4f00428da54a381c6a99. Application-source baseline: 1eef0750f441442b23ac9674a1ac00e72c546b3c.

| Surface | Current source evidence | Runtime/database evidence | Disposition |
|---|---|---|---|
| TanStack web routes | 82 route files under src/routes, including 6 public API route handlers and layout/route boundary files | No current exact-HEAD app runtime test in this audit | Source inventory only; route-to-domain acceptance remains open |
| Expo | 169 files under expo; 10 route/screen files; Expo SDK ~58.1.4, React 19.3, React Native 0.88.2 | Existing Supabase Auth client source; no device/build/runtime acceptance here | Partial; full mobile-source audit is DEG-MOBILE-007 |
| Supabase Edge Functions | Only supabase/functions/admin-godmode/index.ts tracked as a function entrypoint, plus two shared helper files | Canonical project reports 51 ACTIVE deployed Edge Functions | CRITICAL SOURCE/PARITY GAP. Do not modify or redeploy missing-source functions until deployed files and shared imports are reconciled |
| SQL migrations | One active file: supabase/migrations/20261217135129_production_schema_baseline.sql; 278 archived historical SQL files | 276 rows in supabase_migrations.schema_migrations | Not reconciled; immutable history; no production mutation |
| PostgreSQL public schema | Source baseline migration only; generated types and application SQL consumers need separate mapping | 88 public tables, all RLS-enabled; 10 FORCE RLS; 135 public policies; 113 SECURITY DEFINER routines; 40 non-internal triggers | Inventory only; policy/grant/function security and tenant behavior audit remains open |
| Workflow | migration-replay-reconciled.yml now filters main push events by migration, SQL test, Supabase config and workflow paths | Run 50329815619 queued at audit time | Partially implemented; observe controlled run and docs-only no-trigger behavior |

### Verified canonical domain objects observed in connected schema

Existing objects include profiles/user_roles, tenants, content, screenings, live_streams, screening_tickets, tickets, guest_payment_orders, live_payment_orders, payment_refunds, event_access_invites, screening_playback_sessions, screening_seats/reservations, creator_verification_cases, filmmaker_submissions, studio_accounts/memberships/members/invitations, content_rights_declarations, media_upload_sessions, media_processing_jobs, creator_content_lifecycle_audit, creator_gift_catalog, wallet_ledger, personal_wallet_accounts/personal_wallet_ledger, event_contributions, event_settlement_holds and event_notification_outbox. These are observed names only; do not infer that each user journey is complete or create parallel objects.

### Unverified / blocked topology

- Deployed Edge Function source for 50 of 51 active functions is absent from the current repository tree. Reconcile function code and transitive shared imports before implementation changes or deployment.
- Direct database inventory did not inspect every policy predicate, column grant, function body/ownership/search_path, secret binding, or cross-tenant behavioral outcome.
- No native iOS/Android device execution, remote push delivery, payment provider transaction, live media provider transaction, or production-domain reachability was performed.
- This section records exact inventory only. Do not mark any route, table, function, provider or user journey VERIFIED from presence alone.


## 2026-12-18 — restored deployed Edge Function source topology

**Current source snapshot:** ff6f8972b89c3462f47f2967d6af31449dab0b76.

- Repository source now contains 51 function entrypoints matching the 51 ACTIVE deployed functions in the canonical Supabase project. Fifty missing entrypoints were restored from deployed source; one existing entrypoint was retained.
- Shared function infrastructure now includes AI inference, CORS, country/currency, creator-team permissions, crypto, canonical generated database types, email delivery, JSON, payment checkout/refund/verification, provider health, S3-compatible storage and Supabase client modules.
- Relative imports across all 51 deployed function packages resolve against the current source tree; zero missing relative imports were found.
- Domain mapping by function family:
  - Payments/financial: process-payment, process-live-payment, payment-webhook, payment-status, process-refund, creator-request-refund, personal-wallet-topup, process-event-contribution, admin-payouts, manage-payment-provider, list-payment-methods, convert-currency.
  - Viewer/playback/live/media: get-playback-url, authorize-live-playback, record-watch-heartbeat, validate-watch-code, live-stream-webhook, media-provider-control, media-ingest-control, media-ingest-worker.
  - Creator/identity/verification: creator-onboarding, submit-kyc, review-kyc, admin-creator-verification, creator-request-refund, run-identity-provider.
  - Events/community/notifications: manage-event, manage-event-settings, manage-event-invites, manage-live-pricing, process-event-contribution, dispatch-event-notifications, send-screening-reminders, send-fan-blast, send-watch-email, dispatch-email.
  - Platform/provider/operations: runtime-config, admin-platform-control, admin-platform-branding, admin-provider-control, ci-test-environment, admin-test-environment, run-business-provider, domain-control, manage-email-provider, test-email-provider, support-sla-escalation, seed-data, validate-promo-code, platform-ai, ai-concierge.
- This family mapping is an inventory of deployed function names, not proof of complete business journeys. Each function still needs source review, schema/RLS/grant review, provider contract review, idempotency/security tests and runtime evidence.
- Provider neutrality warning: domain-control contains a Cloudflare-specific DNS-over-HTTPS endpoint. The DNS capability must be abstracted through the existing provider registry before claiming vendor independence.
- No function deployment occurred; source parity is restored in Git only. Deno typecheck and actual Edge Function runtime are not yet verified.

## 2026-12-19 — 17-screen and Obi target mapping (not implementation proof)

Founder confirms all 17 reference screens. Exact inventory/source gaps remain in [DEGAME_17_SCREEN_ROUTE_AUDIT.md](../product/DEGAME_17_SCREEN_ROUTE_AUDIT.md); 22-step scenario remains in [OBI_END_TO_END_CREATOR_CASE_STUDY.md](../product/OBI_END_TO_END_CREATOR_CASE_STUDY.md). Map each screen to verified routes, components, APIs, domain services, persistence, provider capabilities, authorization and tests only when inspected/proven. M06/M07 are one live-room implementation. Target areas: discovery/event/Creator/Page; checkout/pass/wallet/membership; live playback/community; Studio content/event creation and broadcast; Creator/organisation/team/earnings; Admin Mission Control/verification/moderation. Design uses dark charcoal, configured `brand.primary`, red LIVE/critical and restrained gold premium. This is target-only: do not infer routes, tables, APIs, providers or runtime behavior. Current baseline/mobile/A2 gates remain binding.

## 2026-12-19 — Database replay and function contract updates

- `supabase/migrations/20261219085000_reconcile_client_role_privilege_inheritance.sql`: forward-only client-role structural privilege and anonymous financial/ticket access reconciliation. Production PG read-back: zero anon/authenticated structural privilege grants across public tables; no anon access on payments, payment_gateways, tickets or screening_tickets; creator gift catalogue public SELECT preserved.
- `supabase/migrations/20261219090000_fix_release_domain_jsonb_origin_extraction.sql`: forward-only guarded function-definition rewrite; `register_release_domain(uuid,text,text,jsonb)` now extracts JSONB scalar text via `setting_value #>> '{}'` before URL parsing. Production `platform_settings.setting_value` is confirmed JSONB; this correction is not yet applied to production.
- `.github/workflows/migration-replay-reconciled.yml`: after isolated `supabase db reset --local`, workflow aligns local `storage.objects.archived_at` and `storage.objects.is_delete_marker` metadata to the canonical storage contract. These ALTER statements execute only against the disposable local database.
- Verified production contracts: `personal_wallet_ledger` and `wallet_ledger` are authenticated SELECT-only; `studio_accounts` does not grant table-wide authenticated SELECT but does grant safe `id` column SELECT; `authorize_screening_ticket_playback(uuid,text,text,text)` is service-role-only. `platform_test_environments` and `runtime_vault_credentials` are absent; canonical secret-version table is `service_provider_secret_versions`.
- Local replay run `50471505431` is pending/in progress; no lint/security test acceptance or runtime journey is claimed.

## 2026-12-19 — Screen 2 event-timezone data path

- Route: `/movie/:slug` → `src/pages/MovieLanding.tsx` → `fetchCatalogRows` → existing `public_screenings_catalog.event_timezone` field.
- The field is parsed through the screening Zod contract and carried into the normalized view model. The detail date/time formatter uses the configured event timezone; invalid/missing timezone falls back to the viewer runtime timezone. No new endpoint, provider, database object or hardcoded location is introduced.
- Source commit `60c6195904452a75e27f5b53a6bbcb5a560960c4`; runtime/test coverage remains unverified.


## 2026-12-19 — Local replay Storage alignment and refund function finding

- `.github/workflows/migration-replay-reconciled.yml` commit `dd5bb4009cea77ed4ddcca3f677d0cea9ce4eab5` now performs a direct `to_regclass('storage.objects')` check and adds `archived_at` / `is_delete_marker` only to the disposable local replay database after reset. No production path.
- Live PostgreSQL function `public.refund_personal_wallet_ticket(uuid,text)` writes to `public.personal_wallet_ledger` with `ON CONFLICT(idempotency_key)`, but canonical unique index is `(user_id,idempotency_key)`. This path requires forward-only function correction and explicit production approval; no live mutation performed. Current production privilege read-back still confirms authenticated INSERT/UPDATE/DELETE denied on `personal_wallet_ledger`.
- Workflow correction is committed/read back; replay has not been rerun. Database/runtime acceptance remains blocked.


## 2026-12-19 — Home/discovery source change (DEG-17-OBI-001A)

- Screen 1 route: `/` → `src/pages/Index.tsx` → shared `fetchCatalogRows` adapter → canonical `public_screenings_catalog` / `public_content_catalog` public surfaces.
- Hero artwork: canonical record `banner_url` / `poster_url` only; if neither is present, a local gradient is used. No hardcoded third-party image URL.
- Commit: `a23036f4701ba1164bd2966a168c20c0a51a9f50`; exact source read-back blob `1fbcb78e13e82406544107e6e372fa48baa50c5b`.
- This is a narrow source improvement; route, full data path, visual parity, runtime and authenticated behavior remain unverified under ADR-017.


## 2026-12-19 — Screen 2 event-timezone formatter mapping

- Route: `/movie/:slug`.
- Page: `src/pages/MovieLanding.tsx`.
- Canonical read path: `fetchCatalogRows` → `public_screenings_catalog.event_timezone`.
- Shared formatter: `src/lib/events/format-screening-date.ts`.
- Test coverage added: `tests/e2e/event-timezone.spec.ts` (configured IANA timezone, invalid-zone fallback and malformed timestamp).
- Source commits: `817e4222ecae96900f40cb6ee38b94b3601b62fc`, `78556eed090699aef62bc7ae7c3be2ecb210733b`, `42f234d0c7bf44a3f123afe8ac0cad1a586a637c`.
- Canonical DB contract was read-only verified. Tests/runtime are not yet executed; this route remains PARTIAL / UNVERIFIED.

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



## DEG-17-OBI-002A — Event route transition

- Route: `/movie/:slug` (`MovieLanding`). Source `src/pages/MovieLanding.tsx`, commit `3f081455097770d0b47a97daba4392630e0b295a`, blob `93607a249e5c826e3329bf483484fb8ac8005e5f`.
- Event-scoped state reset: comments, comment draft and notify-me success state are cleared when slug changes. No API/schema/provider/DB object changed.
- Verification: T1 exact read-back PASS; T2/T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Status PARTIAL / UNVERIFIED.


## 2026-12-19 — DEG-17-OBI-002B event notification

- Route `/movie/:slug`, `MovieLanding` notification submission now validates trimmed email, caps length at 255, prevents duplicate in-flight submission and presents a loading/retryable error state. Existing unique `(screening_id,email)` database contract is preserved.
- Source commit `af0ae2665b09fdcbd165b832c3af4a4fa646f77a`, blob `7540d135d0f7927814226c1346a287174e9c6ee4` exact read-back PASS.
- PG read-only schema/index/RLS insert-policy inspection PASS; no DB object changed. T2/T4/T5 NOT TESTED. Status partial/unverified.


## 2026-12-19 — Screen 2 comments read-state

- `MovieLanding` comment query now presents a retryable unavailable state separately from the successful empty state. Commit `31ad14a4a0a3165c4d657d2057876745e626c58c`, blob `cfe9057b9544c8697abaae227ee72e43e55a7a6a` exact read-back PASS.
- PG inspection discovered missing SELECT table privilege for anon/authenticated on `screening_comments` despite an RLS SELECT policy; no database mutation. A privilege grant requires explicit approval. T2/T4/T5 NOT TESTED; partial/unverified.


## 2026-12-19 — Screen 2 comment form controls

- `MovieLanding` nickname and comment fields now expose explicit accessible names, required semantics and nickname autocomplete. Commit `2db53fabefcfa8968ef56aa991eaaba56e38d287`, blob `12b32a13fce8f718f883dec91d090ca60559cb9f` exact read-back PASS. No DB contract changed. T2/T4/T5 NOT TESTED; partial/unverified.


## 2026-12-19 — Screen 2 event schedule semantics

- `MovieLanding` scheduled date/time now has machine-readable semantic `<time dateTime>` markup while preserving the event IANA timezone formatter. Commit `749706251f83afabdf0f4e97efd50b2bb0002986`, blob `c461c900f6aae3132ddda1bba160743229997f32` exact read-back PASS. T2/T4/T5 NOT TESTED; partial/unverified.


## 2026-12-19 — Screen 2 lifecycle copy

- `LifecycleBanner` cancellation message no longer promises a completed refund without transaction evidence; viewers are directed to their order's refund status. Commit `1d27cbf5a5902e69e252f59bbde8c27965f3c09f`, blob `9d6f5c4f901b7708412fcde7aeb3b1bc2debe23d` exact read-back PASS. No DB/payment change. T2/T4/T5 NOT TESTED; partial/unverified.


## 2026-12-19 — Screen 2 waitlist lifecycle

- `LifecycleBanner` now resets waitlist input and confirmation state per screening and ignores stale prior-screening submissions. Commit `c59f021ac2f0e26e7bf0bea3ec0cf10f184918cf`, blob `e6ee71a35b673e816719b831a957ea7eefd0c4ec` exact read-back PASS. Existing event_waitlist schema/index/policy read-back PASS; no DB change. T2/T4/T5 NOT TESTED; partial/unverified.


## 2026-12-19 — Screen 2 event media source boundary

- `MovieLanding` restricts poster/banner/trailer/cast/gallery media URLs to absolute HTTPS before rendering. Commit `1753363317b16563bd9b2008b731599fb0f27e00`, blob `9a35974bd7db157a2432e8ff45d10f266c2c1a3b` exact read-back PASS. No DB change. T2/T4/T5 NOT TESTED; partial/unverified.


## 2026-12-19 — Screen 2 notification and trailer route state

- Event changes now invalidate prior notification requests, clear submitting/confirmation state and close a trailer dialog left open on the previous event. Commit `fd15989f314e26891947707d97b0761fae24b58f`, blob `b3a1f75501cf3c6c6a75ccd28c92aa1b13a54558` exact read-back PASS. No DB change. T2/T4/T5 NOT TESTED; partial/unverified.


## 2026-12-19 — Home premiere timezone topology

- Home route `src/pages/Index.tsx` now consumes `event_timezone` from `public_screenings_catalog` and uses shared `formatScreeningTime` from `src/lib/events/format-screening-date.ts`. Added focused cases in `tests/e2e/event-timezone.spec.ts`. Exact source blobs read back: utility `0cd407fe3684c9fd82e9f469fb2249451d501f23`; tests `11144acab019a6e8c96066984915ec2151247e90`; Home `56978ac972833b1f29b88238d7446d834bdc4990`.
- Live PG read-only field presence confirmed; no schema change. Runtime/test verification remains open.


## 2026-12-19 — Home lifecycle filtering topology

- `Index.tsx` upcoming and featured rails now use the canonical lifecycle projection when present and exclude non-upcoming records; existing `event_timezone` rendering remains wired. Source commit `b56e5b4f029b9cae4f2083d923a6691a171603a9`, blob `10177da15edcb0d2de24e084bef402ac19f1bbec` exact read-back PASS. PG read-only catalogue evidence; no schema change. Runtime acceptance open.


## Screen 2 — Content release screening timezone path (source verified; runtime unverified)

- Route: `/content/:id` → `src/pages/ContentLanding.tsx` → `public_screenings_catalog.screening_date,event_timezone` → shared `src/lib/events/format-screening-date.ts::formatScreeningDate`.
- Commit `3a0b233ef87c94b2971c8d5bd82d9f3b130d1791` exact-read-back PASS. Live PostgreSQL read-only inspection confirms the selected fields and types. No DB change. T2/T4/T5 NOT TESTED; this is not runtime acceptance.


## Screen 2 — Content release media source boundary (source verified; runtime unverified)

- `ContentLanding` validates `poster_url` and `trailer_url` as absolute HTTPS URLs before rendering an image or external link. Invalid sources are suppressed and the poster uses the existing fallback.
- Commit `fd67b6e4767cf7371e7c4125f389e13e5bc21ce8`, exact read-back PASS. No DB contract changed. T2/T4/T5 NOT TESTED; runtime acceptance remains open.


## Screen 8 — Studio Create submission recovery (source verified; runtime unverified)

- Route `/studio/create` → `StudioCreate` → `src/pages/studio/StudioSubmit.tsx`. Submission now rejects duplicate in-flight invocation and catches asynchronous transport/runtime rejection, resets loading in `finally`, and gives an ambiguous-outcome message directing creators to check My Content before retrying.
- Commit `43058cf898df50f9df5f1f45110cdb58933329ea`, exact read-back PASS. No DB contract changed. T2/T4/T5 NOT TESTED. The separate create-screening/pricing publish-order risk remains open and is not resolved by this change.


## Screen 8 — Studio title input accessibility (source verified; runtime unverified)

- `StudioSubmit` title input now has an associated label, explicit invalid semantics and a programmatically associated inline error alert. Commit `53beb8a8ed14fdd2bc2d6e7e995b80d326aacd66`, exact read-back PASS. No DB contract changed; accessibility/browser execution NOT TESTED.


## Screen 8 — Studio rights declaration control semantics (source verified; runtime unverified)

- `StudioSubmit` rights scope, ownership, holder, exclusivity, territory and prior-screening controls now have associated labels/IDs; the required rights-scope selector exposes required semantics. Commit `cbb330284b9ded8b2bb5617570ac934f5e164540`, exact read-back PASS. No DB contract changed; accessibility/runtime checks NOT TESTED.


## Screen 8 — Studio creation progress semantics (source verified; runtime unverified)

- `StudioSubmit` now exposes the Project/Assets step indicator as a labelled group with the active step announced via `aria-current="step"`. Commit `773fa5712af57876fd74ed88abdb128cf73f1d15`, exact read-back PASS. No DB change; accessibility/runtime checks NOT TESTED.


## Screen 8 — Creator identity gate (source/contract read-back; behavior unverified)

- `StudioSubmit` distinguishes a failed profile identity-status query from a successful query where `kyc_status` is not verified; both paths fail closed before submission. Live PG confirms the `profiles.kyc_status` text column and authenticated SELECT table privilege. Commit `446856b3582909b352df25989be6051df7e8ca4c`, exact read-back PASS. Row-level behavior, static, functional and runtime tests remain NOT TESTED.


## Screen 9 — Studio event schedule/pricing controls (source verified; runtime unverified)

- `StudioSubmit` event date/time, admission price, replay price and replay window controls have associated labels/IDs; the admission-model choice group uses its visible heading as its accessible name. Commit `a46ddd4f9d1fb6c2c223187437abe7bc8ab6ea9d`, exact read-back PASS. No DB change; accessibility/runtime checks NOT TESTED.


## Screen 10 — Studio Live encoder provisioning recovery (source verified; provider/runtime unverified)

- `StudioSubmit` catches rejected `media-provider-control` provisioning requests, records a stable diagnostic, presents an ambiguous status and asks the creator to refresh before retrying. Existing persisted idempotency key is retained; no provider is activated. Commit `27300d6906dd972afc0d4b7303f1ae0263e81691`, exact read-back PASS. T2/T4/T5 NOT TESTED.


## Screen 10 — Studio Live encoder request isolation (source verified; runtime unverified)

- `StudioSubmit` now sequences encoder provisioning requests and invalidates an outstanding request when the creator starts a new production. Stale results cannot replace the new event's encoder grant or clear a newer loading state. Commit `ee129150ef5e8648e046367abdb97331879f917d`, exact read-back PASS. No DB change; race/runtime tests NOT TESTED.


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


## Screen 11 — Studio control-room lifecycle poll (source verified; runtime unverified)

- `src/pages/studio/StudioLive.tsx`: `get_my_live_stream_lifecycle` polling now permits only one in-flight request per selected screening, preventing slow RPC calls from accumulating on the five-second interval. Existing effect cleanup guards stale updates after route/event change. Commit `5d2e373e08ab345c326627f42d44b9d176e95446`, exact source read-back PASS. No DB/API contract changed; T2/T4/T5 NOT TESTED.


## Screen 11 — Broadcast lifecycle accessibility (source verified; runtime unverified)

- `src/pages/studio/StudioLive.tsx` exposes provider-confirmed lifecycle changes in a named, polite, atomic status region; focus is not moved. Commit `f324b66e89b6c7bd3ff895384ea4f4a01e705329`, exact source read-back PASS. No DB contract changed; screen-reader/axe/browser checks NOT TESTED.


## Screen 11 — Control-room action recovery (source verified; runtime unverified)

- `src/pages/studio/StudioLive.tsx` catches transport failures for live pricing saves and provider stream termination, logs stable diagnostics, and avoids claiming success or clearing the encoder grant without provider confirmation. Commit `d14f6cc4a202db3232ed169c46acb9b8f394b067`, exact source read-back PASS. No DB contract changed; T2/T4/T5 NOT TESTED.


## Screen 11 — Control-room event selector semantics (source verified; runtime unverified)

- The Creator event selector in `src/pages/studio/StudioLive.tsx` now has a stable ID associated with its visible label. Commit `175eb604e262d8f068cde85fc48ee8c8591712e5`, exact source read-back PASS. No DB contract changed; keyboard/screen-reader/runtime checks NOT TESTED.


## Screen 11 — Studio sidebar Live Control Room route (source verified; runtime unverified)

- `src/components/studio/StudioSidebar.tsx` now points “Live Control Room” directly to the existing `/studio/live/manage` route rather than the legacy `/studio/live` redirect to the create flow. Commit `b5abc4503168a277e3d8cfef028c934bd4089ac1`, exact source read-back PASS. Route/authenticated navigation tests NOT TESTED.


## Screen 11 — Encoder provisioning ambiguity handling (source verified; runtime unverified)

- `StudioLive` now reports provisioning as unconfirmed after rejected transport requests, logs a stable diagnostic and tells the creator to refresh provider status before retrying while retaining the existing idempotency key. Commit `0d0349ebcba0b18f6da4ca0e5117d17a42d76263`, exact read-back PASS. Provider timeout/retry and runtime tests NOT TESTED.


## Screen 11 — Recoverable provider stop after page reload (source/contract verified; runtime unverified)

- Control room can request stop by selected screening when its one-time encoder grant is absent after reload. `media-provider-control` resolves the stream by both authenticated creator ID and existing `live_streams.screening_id`; direct stream-ID stop remains compatible and no key is reissued. Backend commit `db83bbe9c6f3c8b5d7b2e9ed23ad1e3e7e522903`, frontend commit `0cddae1d4bc7a39a55b75738529a099a30dcdf95`, exact source read-back PASS. Live PG read-only confirms the existing UUID column; no schema change. Owner-isolation, provider and browser tests NOT TESTED; function not deployed.


## Screen 11 — Authoritative stream timing display (source/contract verified; runtime unverified)

- Studio control room now displays provider-confirmed actual start/end times and, while encoder-disconnected, the server-provided reconnect grace expiry using semantic `<time>` elements. Invalid/missing values are suppressed. Commit `81f73775b0ccbbbfd9a1d075aba12b5c66f957a4`, exact source read-back PASS. Existing RPC contract read-only verified; UI tests NOT TESTED.


## Screen 11 — Encoder credential field semantics (source verified; runtime unverified)

- Encoder server URL and one-time stream-key inputs in `StudioLive` now have visible labels associated with stable control IDs; password masking remains intact. Commit `fdbd4f6b31b7879eb2711dac91bab307c9241b47`, exact source read-back PASS. Keyboard/screen-reader/browser checks NOT TESTED.


## Screen 11 batch map — Studio control room

- `/studio/live/manage` → `src/pages/studio/StudioLive.tsx`; sidebar `src/components/studio/StudioSidebar.tsx` now targets the canonical manage route. Lifecycle RPC remains `get_my_live_stream_lifecycle(uuid)`; stop operation remains `media-provider-control`, now also accepting screening-scoped stop requests resolved against authenticated creator ownership. Existing `live_streams.screening_id` UUID contract confirmed read-only.
- Source slices 011A–011J: poll serialization; lifecycle live-region semantics; pricing/stop error recovery; event selector label; sidebar route correction; ambiguous provisioning copy; server-side stop by screening after reload; authoritative lifecycle times; encoder credential labels. Exact SHAs are in QUEUE/LEDGER.
- T1 PASS; T2/T4/T5 NOT TESTED; T3/PG read-only contract check only. No schema or provider change; Edge Function not deployed. Screen 11 remains PARTIAL / UNVERIFIED. Missing preview/health/telemetry/moderation/polls are not inferred or fabricated.


## 2026-12-19 — Screen 11 active-broadcast event selection guard

- **Route:** `/studio/live/manage` → `src/routes/studio/live/manage.tsx` → `src/pages/studio/StudioLive.tsx`.
- **Existing authoritative state source:** `get_my_live_stream_lifecycle(uuid)`; no new RPC or provider contract.
- **Behavior:** the Creator event selector is disabled while lifecycle status is loading/unavailable and while the lifecycle response is one of `WAITING_FOR_ENCODER`, `ENCODER_CONNECTED`, `LIVE`, `ENCODER_DISCONNECTED` or `ENDING`. The existing provider-confirmed stop control remains the recovery action.
- **Source evidence:** `DEG-17-OBI-011K`; initial commit `8224c526f5c3465470c9d06fc7532207ad72832b`; JSX correction commit `33328cdc6a644d003174ca8cfa40ff6991d1aeaf`; corrected blob `ad3030b0b042f1c31c9760c96d1aa5306604e88a`.
- **Build/typecheck telemetry:** workflow `50530432672` failed on the initial commit due to a missing JSX closing tag. Follow-up workflow `50530542497` passed production build but failed project typecheck on unrelated `BuyTicket.tsx:213` and `ContentLanding.tsx:196-197`; later SSR/E2E steps were skipped. No `StudioLive.tsx` type error was listed. CI remains supplementary.
- **Database/API/provider topology:** unchanged. No new table, migration, grant, policy, RPC, function, provider binding or deployment.
- **Verification:** corrected exact source read-back PASS; independent T2 NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. Route behavior remains PARTIAL / UNVERIFIED pending local static and authenticated browser tests.


## 2026-12-19 — Screen 12 Creator Dashboard identity scope

- **Route:** `/studio/` → `src/routes/studio/index.tsx` → `src/pages/studio/StudioDashboard.tsx`.
- **Data sources:** existing authenticated `content.creator_id = auth.uid()` catalogue query, existing `wallet_balance_by_currency` RPC and existing screenings query; no data contract changed.
- **Identity behavior:** dashboard results/errors are rendered only when their stored owner ID matches the current authenticated user. Sign-out clears prior state; stale async effects are cancelled. The nested TierUpgradeCard is only mounted once current-user dashboard data is ready.
- **Source evidence:** `DEG-17-OBI-012A`, commits `c066a8885a63dc15ad0253d97a966e04277740e7` and `95cc56d5fcfe98644521ccc4e03e7831f1ef68b9`; final blob `e51cf09dc0dbbde475016e5b36c8a1442a6ddde4`.
- **Topology:** no database, RLS, RPC, API, provider or migration change. T1 PASS; T2/T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Screen 12 remains PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 2/3 typecheck source repairs

- **Screen 2 route:** `/content/:id` → `src/pages/ContentLanding.tsx`. Loading, load-error and not-found guards precede poster/trailer dereference. Final source commit `22ad0c89d91b7b8600a44ed3f19dd64a8b10e470`, blob `3de18b25673224e7ce58fd09f06523be50f69088`.
- **Screen 3 route:** `/buy/:slug` → `src/pages/BuyTicket.tsx`. Personal-wallet RPC uses an async `await`/try/catch/finally flow compatible with the Supabase PromiseLike contract. Source `27e0a5621287e54210d4a1c312d34e1d376ce650`, blob `b3a108d3e424e3da6d321b099641dc3ba750e0ff`.
- **Project verification:** workflow `50531317889` PASS — production build, TypeScript application, Nitro SSR/PWA smoke and TanStack authenticated-navigation E2E. Feature-specific checkout and content-route error-state tests remain outstanding. No DB/RLS/RPC/provider/migration contract changed.
- **Status:** T1 PASS; supplementary T2 CI PASS; T3/PG NOT APPLICABLE; feature-specific T4/T5 NOT TESTED. Both screens remain PARTIAL / UNVERIFIED.

## 2026-12-19 — CI-008 TanStack preflight scope and concurrency

- Workflow `.github/workflows/tanstack-dependency-preflight.yml` now triggers only for dependency/configuration and route-tree/auth/router/generator/navigation-test paths, not all `src/**` or all `tests/e2e/**`. Workflow-file edits no longer self-trigger it.
- Same-ref runs use a ref-scoped concurrency group with `cancel-in-progress: true`; manual `workflow_dispatch` remains available for one controlled full preflight.
- Commit `acdafb820b6f387ae8802c957c31b5d3394d82a4`, blob `918cf1f2c6968f72efe32554a3edc3f3ef1aaedf`; exact workflow read-back PASS. New trigger behavior not yet exercised; one post-batch dispatch is required.


## 2026-12-19 — Screen 12 Creator Dashboard metric label

- **Route/file:** `/studio/` → `src/pages/studio/StudioDashboard.tsx`.
- **Metric provenance:** “Content views” labels the sum of existing per-title `view_count` fields; no unique-audience claim is made. Query and calculation unchanged.
- **Source:** `DEG-17-OBI-012B`, commit `1622265636dd55c750547dc0fcee7197f73dfcdd`, blob `7b86cb1e0845248b4551b32f2677a70d6fe2f817`; T1 PASS. T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 12 Creator Dashboard loading announcements

- **Route/file:** `/studio/` → `src/pages/studio/StudioDashboard.tsx`.
- **Behavior:** published-catalogue and scheduled-event loading states expose named `role=status` announcements; spinner SVGs are decorative. Existing loading state and data queries are unchanged.
- **Source:** `DEG-17-OBI-012C`, commit `ddcbaa88281c84ea58101ec5b738231c57da4c6a`, blob `827a8ac2228edf6f495d38f6bf91012ce5c54f0c`; T1 PASS. T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. PARTIAL / UNVERIFIED.


## 2026-12-19 — Screen 14 Studio Team identity isolation

- **Route/file:** `/studio/team` → `src/pages/studio/StudioTeam.tsx`.
- **Behavior:** team data is gated by authenticated owner ID and request generation. Sign-out clears prior account/team/invitation/event/banner state; old responses and stale action completions are ignored. Invite/banner form drafts reset on identity change. Existing creator-onboarding server-side role and membership authorization remains unchanged.
- **Source:** `DEG-17-OBI-014A`, commits `4937e2de8c268592d9392adedbb46ee5b286be99` and `042e4591c6ac70f32211052fc2522146a23af642`; final blob `6d0ee55883991fdabb1830edf9179f14149d6a18`; T1 PASS.
- **Verification:** T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. Screen 14 remains PARTIAL / UNVERIFIED pending authenticated role and identity-switch tests.


## 2026-12-19 — Screen 15 Wallet & Earnings identity isolation

- **Route/file:** `/studio/earnings` → `src/pages/studio/StudioEarnings.tsx`.
- **Behavior:** balance, withdrawal, contribution and error state is gated by authenticated owner ID and request generation. Identity loss clears all financial arrays and local payout details; stale requests/actions cannot overwrite the new session. Existing wallet ledger, withdrawal RPC and refund function are unchanged.
- **Source:** `DEG-17-OBI-015A`, commit `35d028a63cb8c38aa8fe1cd34ae0f0c69f30796f`, blob `bec7334152f80937c3ada32eea67d32258b10dd1`; T1 PASS.
- **Topology:** no database/RLS/RPC/provider/migration change. T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. Screen 15 remains PARTIAL / UNVERIFIED pending financial E2E and identity-switch tests.


## 2026-12-19 — Screen 15 Wallet & Earnings loading accessibility

- **Route/file:** `/studio/earnings` → `src/pages/studio/StudioEarnings.tsx`.
- **Behavior:** existing financial loading indicator exposes a named `role=status` region; spinner SVG is decorative. No financial state changes.
- **Source:** `DEG-17-OBI-015B`, commit `9f57a6641c3221a11d1f16c7d053fcd72ff7b58d`, blob `035673f8439fd124fbe24f3c50de9d9152f334fa`; T1 PASS. T2 local NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. PARTIAL / UNVERIFIED.

## 2026-12-19 — Ten-slice batch navigation roll-up

- Ten source/governance slices completed: `011K`, `012A`, `012B`, `012C`, `014A`, `015A`, `015B`, `002L`, `003F`, `DEG-CI-008`.
- Earlier workflow `50531317889` passed build, TypeScript, SSR/PWA smoke and TanStack navigation E2E for the then-current source; final page-level changes still require one manual current-main preflight.
- Stop after that controlled preflight and evidence read-back. Feature-specific authenticated E2E and accessibility verification remain open.


## 2026-12-19 — Shared creator route identity/path gate

- **File:** `src/components/auth/ProtectedCreatorRoute.tsx`.
- **Behavior:** the access result is bound to the exact authenticated user ID and pathname verified. On sign-out, identity switch or route/capability transition, children are hidden immediately until the new identity/path is checked. Existing role, approved-studio membership, capability and server action contracts are unchanged.
- **Source:** `DEG-17-OBI-000A`, commit `8a255f88fdbdbb7c5d323d30a8a2d66bc4459cc8`, blob `9b9acb9aaf8e5e89f30f621c6e3a9f130c2d96e0`; T1 PASS. Explicit auth-boundary path triggers the narrowed preflight; final T2 pending. T3/PG NOT APPLICABLE; T4/T5 pending.


## 2026-12-19 — Final batch verification (11 slices)

- Final current-main workflow `50532192030` PASS: native route generation, router import inventory, lockfile sync, clean install, production build, TypeScript, Nitro SSR/PWA smoke, authenticated-navigation Playwright E2E and generated route module step.
- CI trigger scope verified: a page-only source commit did not trigger preflight; a shared creator auth-boundary commit did. Same-ref cancellation is configured but not load-tested.
- All 11 source/governance slices have exact source/workflow read-back. Feature-specific E2E, screen-reader, payment, team permission, wallet/refund and live encoder checks remain open. No database/migration/provider mutation.
- Batch closed at 11 slices.


## Current topology and read-back — 2026-12-20

- Full current inventory: [DeGame Complete Product Inventory & E2E Execution Programme](../product/DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md).
- Last code-source HEAD: `b585aa2fcb45fe0c382a9e329a98594a3829a0d5` (later commits are documentation-only).; 82 web route files and six public API route files are present.
- Public API routes: `/api/public/whats-on`, `/api/public/events/:id`, `/api/public/account`, `/api/public/passes`, `/api/public/wallet`, `/api/public/version`.
- Viewer API finding: `/api/public/passes` reads `screening_tickets` only. The canonical live database view `user_ticket_entitlements` unions screening and live ticket rows. Reconcile this API and web My Seats before claiming cross-client pass parity; VOD `watch_code` is not in the view and must remain separately resolved.
- Live database (read-only): 88 public tables, 88 RLS-enabled, 135 policies, 127 public SQL functions and 40 public triggers. Supabase reports 51 deployed Edge Functions ACTIVE; source directory count 51. Code-hash/behavior parity not yet proven.
- Current provider binding: only observed non-removed binding is `payments/paystack`, disabled/non-live/health unknown. Do not report checkout or live broadcast as provider-ready.
- Expo topology: 169 files and 10 route/layout files; existing Flutter tree: 207 files. Expo still contains inherited Lovable API transport/config naming and no verified DeGame OTA/device acceptance. See inventory for details.
- Current route/source inventory is complete at path level, but route-by-route T4/T5 is not complete. Unrouted admin candidates remain subject to dependency inspection before removal.


## Stage 2 viewer entitlement wiring — 2026-12-20

- `GET /api/public/passes` now reads the caller-scoped `user_ticket_entitlements` security-invoker view and resolves event metadata from `public_screenings_catalog`.
- The output schema supports `active`, `upcoming`, `expired`, `refunded` and `revoked`. It intentionally excludes `ticket_code` and `watch_code`.
- Expo `Passes` consumes the expanded status set. The native event-detail route remains the CTA; native live playback is not implemented/certified.
- Web `UserDashboard` adds a live-pass section using the same canonical entitlement view. The existing screening ticket query remains to supply the VOD-specific watch code and its source metadata; this is not a substitute for the entitlement view.
- Live view security read-back: `security_invoker=true`; authenticated SELECT true; anon SELECT false. View has no current rows.
- Known guest-live gap: `LiveGuestClaim` requires a signed-in user; `authorize-live-playback` requires a valid Supabase Auth user. Guest live entry is not currently supported by this route/function path.
- T2 workflow `50571455108` rerun completed SUCCESS on checkout `ce376dacb8e7338eb3a8cd9f60e6db37a6cae20d`, containing code-source HEAD `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`. Production build, TypeScript, Nitro SSR/PWA smoke and authenticated-navigation Playwright E2E (1 passed) PASS. Feature-specific T4/T5 remain NOT TESTED.
- Current public catalogue read-back: five screenings, all past; zero upcoming. Current entitlement view returns zero rows. No real ticket/payment journey can be proven from existing records.



## 2026-12-20 Stage 2 demo test harness

- Isolated demo fixtures: `tests/fixtures/demo-catalogue.ts` — five clearly labelled fixture records spanning premiere, concert, sports, community and creator-live event types. The Playwright route interceptor returns these only to the test browser; no DB seed or production exposure exists.
- Browser journey spec: `tests/e2e/demo-catalogue-journeys.spec.ts` — public homepage multi-type discovery and listing-to-checkout route transition with payment-method endpoint intercepted as unavailable. It asserts no fabricated payment success.
- Workflow: `.github/workflows/tanstack-dependency-preflight.yml` now includes the fixture/spec paths and invokes both the authenticated-navigation and demo-catalogue specs. Exact-commit run is not yet evidenced; these tests remain unexecuted/unverified.
- Current viewer source contracts: `GET /api/public/passes` and web My Seats read `user_ticket_entitlements`; native pass screen uses generated API client. Existing VOD watch-code path remains distinct.
- Live catalogue data read-back: 5 published rows, 0 upcoming, 0 live. Payment provider binding remains disabled/non-live; no production seed or transaction performed.


## 2026-12-20 current-head runtime and deployment reconciliation

- **Repository CI/deploy topology:** complete Git tree contains two GitHub workflows: `migration-replay-reconciled.yml` and `tanstack-dependency-preflight.yml`. No repository-owned production deployment workflow was found. Migration replay is an isolated local Supabase/PostgreSQL job and rejects remote DB connection variables; it does not make isolation a production dependency. Root/Expo manifests and `bun.lock` contain no PGlite package/reference.
- **TanStack preflight:** placeholder Supabase values are scoped to Playwright E2E. Workflow-file self-trigger removed at commit `016f2b1e015785b1d26607e9f6003dfcf5fa4adf`; exact file read-back passed, execution after edit not tested.
- **Vercel deployment topology:** externally linked project `degametv` on the Mr Right Concept Com Hobby team. Project `live=false`; SSO protection enabled; aliases are generated Vercel domains; no `degame.tv` domain is attached. Latest production-target deployment canceled due ignored-build-step configuration. This is not a certified production runtime.
- **Canonical Supabase read-only runtime:** PostgreSQL 17.6; 283 migration ledger rows; 5 published catalogue entries, no future/live/cancelled entries; zero entitlement rows; `user_ticket_entitlements` is security-invoker. One `payments/paystack` binding exists and is disabled/non-live/health unknown.
- **Edge Function topology:** 51/51 deployed functions ACTIVE; 51 source entrypoints and exact slug-set parity. Bundle hash parity and behavioral parity remain unverified.
- **Viewer path:** `GET /api/public/whats-on`, `GET /api/public/events/:id` and `GET /api/public/passes` are TanStack server routes. Pass API queries `user_ticket_entitlements` and deliberately omits ticket/watch codes. Expo Passes consumes generated API contract. Web dashboard separately reads screening tickets plus live-source entitlements; it is not a single normalized UI list yet. Demo catalogue fixtures intercept `public_screenings_catalog` in Playwright only; no test run is recorded.
- **Acceptance status:** Stage 1 and Stage 2 remain open/partial. Full 82-route component audit, Expo physical-device acceptance, migration SQL/hash reconciliation, deployed/source function content parity, provider behavior, public-domain routing and real purchase-to-entry journey remain outstanding.


## 2026-12-20 — Public discovery live-lifecycle query

- `GET /api/public/whats-on` (`src/routes/api/public/whats-on.ts`) now reads active broadcasts separately from scheduled/upcoming and recent-past premieres. The live branch is based on `live_started_at IS NOT NULL`, `live_ended_at IS NULL`, and `cancelled_at IS NULL`; long-running broadcasts are not aged out by the 12-hour recent-premiere window.
- Live IDs are excluded from upcoming and past arrays to avoid duplicate cards and false ended-state presentation.
- Canonical catalogue schema columns were confirmed by read-only PostgreSQL. No DDL/data mutation.
- Source commit `1172e30449c0fefdb13c03eac9281c7221e5759b`; exact blob SHA `1420c3e7efe8472bb0ce911e7beead41435adaab`.
- Runtime/API/browser verification is NOT TESTED; current production catalogue contains no live/upcoming rows. This route is source-updated, not runtime-certified.


## 2026-12-20 — Edge Function source inventory verification

- Deployed Supabase Edge Functions: 51/51 ACTIVE.
- Repository `supabase/functions/*/index.ts` entrypoints: 51; exact slug-set parity with deployed functions.
- All 51 deployed entrypoint text bodies returned by Supabase `get_edge_function` match their corresponding `main` source file exactly. This establishes entrypoint text parity, not compiled bundle hash reproducibility, shared dependency parity for all bundles, or runtime behavior.
- No deployment or function mutation performed. Function behavior and provider integration acceptance remain NOT VERIFIED.


## 2026-12-20 — Migration ledger SQL visibility

- Canonical database object `supabase_migrations.schema_migrations` exposes `version`, `statements text[]`, `name`, `created_by`, `idempotency_key`, and `rollback`.
- Read-only evidence: 283/283 rows have non-empty SQL statements (283 total statements; ~851,464 reconstructed SQL characters). This enables a direct migration body reconciliation from the live ledger; it does not mean the reconciliation is complete.
- Name/path scan: 263 unique local filename matches, 4 multi-candidate matches, 16 no-direct-match rows. Exact statement/file matching remains open; no production migration changes or history edits.


## 2026-12-20 — Live stream resolution permission boundary

- Client consumer: `src/services/screeningCommunity.ts::resolveLiveStreamScreening(streamId,userId?)`.
- It directly selects `creator_id,screening_id` from `public.live_streams`, then reads `screenings` and `content` to derive room/host context.
- Canonical PostgreSQL read-back: `public.live_streams` has no SELECT grant to `anon` or `authenticated`; only `service_role` has SELECT. The canonical `user_ticket_entitlements` security-invoker view includes both `stream_id` and `screening_id`, but no viewer-safe stream metadata resolver is exposed.
- Existing `get_my_live_stream_lifecycle` accepts `p_screening_id`, not a stream ID, and returns lifecycle timestamps only. It is not a substitute for stream ownership/metadata resolution.
- Do not expose `live_streams` directly or weaken grants/RLS. A server-side resolver must authenticate the caller and enforce the appropriate viewer entitlement or creator/team ownership before returning only the minimum event metadata. Runtime acceptance remains BLOCKED until that contract is approved and implemented.

## 2026-12-20 — Authenticated live stream resolver route

- src/services/screeningCommunity.ts::resolveLiveStreamScreening now calls Supabase Edge Function resolve-live-stream-screening; the client no longer queries live_streams.
- Edge Function requires gateway JWT verification and independently calls Auth getUser(). It resolves live_streams.screening_id → tenant-matched screenings → content.creator_id; verifies content.creator_id equals live_streams.creator_id; host is only the canonical creator. Non-host viewers require a caller-scoped active row in user_ticket_entitlements for the same stream_id.
- Response is intentionally minimal: screeningId/isHost or screeningId=null/isHost=false/reason. It does not expose stream keys, playback URLs, tenant IDs or creator IDs.
- Deployed function read-back: ACTIVE version 2, verify_jwt true. Live grants unchanged: authenticated SELECT on security-invoker entitlement view; service_role-only SELECT on live_streams.
- T1/T2/PG-T3 PASS. Authenticated T4/T5 runtime acceptance remains pending CI run 361 (50653327302).


## 2026-12-20 — Resolver integration test mapping

- The isolated viewer wallet/playback journey now exercises the authenticated live room resolver after claiming the guest ticket, checking the canonical screening ID and non-host status, plus denial without a user JWT.
- Test source: tests/integration/viewer-wallet-playback.mjs, commit bd1fef4771130cb922551173015b9ffc94050b0e. Runtime acceptance pending workflow run 362 (50653606335).


## 2026-12-20 — Live room resolver gateway/Auth boundary

- resolve-live-stream-screening remains the only browser-facing stream-ID metadata resolver; browser code does not query live_streams.
- Gateway verify_jwt=false is intentional for this function because the local gateway rejected Auth-issued session tokens before handler execution. The handler itself requires a Bearer token and verifies it through Supabase Auth getUser() before service-role reads; caller identity is never accepted from the request body.
- Supabase deployment read-back: ACTIVE version 4, verify_jwt=false. Source config commit 9eb29aa09271921e80efe65d20f2b702bd20c4a1.
- Authenticated live-room integration acceptance remains pending workflow 363 / 50654201582; do not mark the resolver or Live Viewing Room route verified until positive entitlement and denied/anonymous paths pass.


## 2026-12-20 — Resolver acceptance evidence (partial)

- `src/services/screeningCommunity.ts` invokes `resolve-live-stream-screening`; browser callers do not SELECT `live_streams`.
- Deployed Edge Function read-back: ACTIVE v4, gateway `verify_jwt=false`; function handler validates the Bearer session with Auth `getUser()` before service-role reads. Caller-supplied user IDs are not trusted.
- Live PG read-back: `live_streams` SELECT remains service_role-only; `user_ticket_entitlements` remains security_invoker=true with authenticated SELECT and no anon SELECT grant.
- Isolated workflow 363 / 50654201582 passed the positive authenticated-entitled resolver assertion and anonymous-denial assertion, plus downstream live-playback journey. CI telemetry only; no independent runtime certification. Signed-in unentitled denial remains untested. Do not mark Live Viewing Room verified.


## 2026-12-21 — Canonical event and ledger schema read-back

**Live PostgreSQL 17.6 objects verified (not yet wired to application routes):**
- Tables: `events`, `ticket_tiers`, `event_split_rules`, `payment_intents`, `ledger_accounts`, `ledger_entries`, `ledger_postings`.
- Routines: `guard_event_lifecycle()`, `guard_published_event_splits()`, `fn_settle_payment_intent_split(uuid,text)`, `assert_balanced_ledger_entry()`, `reject_ledger_mutation()`.
- Triggers: event lifecycle guard; published split guard; immutable ledger posting guard; deferred initially-deferred balanced-entry guard.
- Grants/RLS: all seven tables have RLS enabled; service_role has table privileges; anon/authenticated have no table privileges. Trigger and settlement function EXECUTE grants are service_role-only.
- Migration ledger: `20261221050815`, `20261221050820`, `20261221051057`.
- **Boundary:** these objects are schema-level additions only. Existing `screenings`, `live_streams`, guest/live payment orders, webhook inbox, reconciliation jobs, `event_settlement_holds` and `wallet_ledger` remain the current product/payment/creator-wallet contracts until a verified integration slice wires them. No route or UI is mapped to the new objects yet.
- **Evidence:** `docs/governance/LEDGER.md` entries DB-BRIDGE-001 and DB-SEC-002. Application/runtime topology is NOT TESTED.

## 2026-12-21 — Payment reconciliation wiring update

- `payment-reconciliation-worker` dispatches provider-verified references into the existing canonical completion RPCs for live orders, guest screening orders, event contributions and personal-wallet top-ups before attempting job completion.
- Deployed function version 10 source is byte-identical to main source (RUN/HTTP). This proves source/deployment parity only; no order existed to execute.
- The new `payment_intents` and double-entry journal remain schema-only. No application route/worker currently creates a source mapping or journal entry.
- `events` remains empty. Existing `screenings`/`live_streams` remain authoritative; no automatic event backfill was performed because the five observed screening rows lack creator ownership and contain stale lifecycle/schedule data.
- Reconciliation E2E spec asserts source fulfilment and replay idempotency but has not run. Database-level completion guard and guest email outbox remain missing.


## DeGame Live first-party media architecture

- **Studio entry:** `/studio/live` → `src/routes/studio/live/index.tsx` → `src/pages/studio/StudioLive.tsx`.
- **Device preflight:** `src/components/studio/LiveDevicePreflight.tsx` (camera/mic permission on entry, screen-share preview by user action, local-only tracks, eight-point readiness checklist).
- **Ports:** `src/lib/live/ports.ts` (ingest, SFU, relay, transcoder, recorder, simulcast, CDN signer, DRM and playback).
- **Media services (architecture scaffold only):** `services/degame-sfu`, `services/degame-relay`, `services/degame-transcoder`, `services/degame-recorder`.
- **P0 regression:** `supabase/functions/_shared/live-stream-stop-lookup.test.ts` verifies the restored `media-provider-control` request-ID lookup and creator ownership filters.
- **Architecture evidence:** `docs/architecture/DEGAME-LIVE-P0-AUDIT.md` and `docs/architecture/DEGAME-LIVE-MEDIA-PLANE.md`.


## First-party DeGame Live media control surfaces — source inventory (2026-12-22)

| Surface | Source path | Contract / status |
|---|---|---|
| SFU attestation verifier | `supabase/functions/_shared/live-sfu-attestation.ts` | HMAC-SHA256 claim verifier, strict claim validation, timing-safe signature comparison and room/session binding. Source only; test/runtime gates remain. |
| SFU attestation tests | `supabase/functions/_shared/live-sfu-attestation.test.ts` | Unit/contract suite; package script `test:live-attestation`. |
| SFU attestation Edge Function | `supabase/functions/live-sfu-attestation/index.ts` | Loads session-room binding, invokes service-role-only `live_attest_sfu_ready` only after HMAC verification. Not deployed. |
| Edge gateway config | `supabase/config.toml` | `verify_jwt=false` for this function because dedicated HMAC signature is its authentication boundary; no public CORS allowance. |
| SFU service | `services/degame-sfu/main.go` | Go/Pion SDP offer-answer, HS256 signaling token validation, publisher ingest and RTP forwarding skeleton, authenticated health, signed readiness. Build/runtime NOT TESTED. |
| SFU tests/module | `services/degame-sfu/go.mod`, `services/degame-sfu/main_test.go` | Go module and signaling JWT contract tests. Not compiled. |
| Relay credential service | `services/degame-relay/main.go` | RelayCredentialPort with ephemeral coturn-compatible HMAC TURN credentials; no TURN packet daemon. Build/runtime NOT TESTED. |
| Relay tests/module | `services/degame-relay/go.mod`, `services/degame-relay/main_test.go` | Go module and credential tests. Not compiled. |

**Transport boundary:** browser media packets are intended to flow directly to dedicated SFU/TURN media nodes. Supabase is only the control-plane attestation/auth metadata path; Vercel is not in the media transport path. Public LIVE remains blocked until real service deployment and browser-to-browser media verification.

## 2026-12-22 — Auth callback origin safety (source-only)

- Signup, verification resend and password-recovery callback URLs are constructed by `src/lib/auth-redirect.ts`.
- Deployed callback origin is supplied through `VITE_AUTH_CALLBACK_ORIGIN`; localhost-only fallback uses the current local origin. The helper rejects malformed/non-origin URLs and remote HTTP.
- Call sites: `src/pages/Auth.tsx`, `src/hooks/useAuth.tsx`.
- Contract tests: `tests/unit/auth-redirect.test.ts`.
- Supabase remains the sole canonical DeGame identity/auth system. AeeID is not part of DeGame.
- **Status:** source committed and exact-file read-back complete; environment configuration, Supabase redirect allowlist, authenticated browser journey and hosted runtime are NOT TESTED/BLOCKED. No Auth/database/provider/deployment mutation.

## 2026-12-24 implementation delta — Elorae clean-room / Live / global creator positioning

**Observed source state:** direct GitHub writes to `main`; exact current HEAD is recorded in the latest STATE/LEDGER entry. This is source topology, not route/runtime certification.

| Surface | Canonical path | Current source disposition |
|---|---|---|
| Live discovery page | `src/pages/LiveDiscover.tsx` | Added. Reads published `public_screenings_catalog` records, separates currently-live from upcoming live event types, has search/loading/error/empty/retry states and links to canonical event details. |
| Live route | `src/routes/live/index.tsx` | Replaced cinema redirect with lazy-loaded LiveDiscover route. |
| Navigation | `src/components/layout/Navbar.tsx`, `src/pages/Index.tsx` | Primary Live navigation and homepage live rail open `/live`. |
| Live reactions | `src/components/video/LiveReactions.tsx`, `src/pages/LiveWatch.tsx` | Existing overlay reused. Inserts authenticated `user_id` to satisfy RLS; reads committed reaction rows through bounded polling because inspected Supabase Realtime publication excludes the live community tables. |
| Existing live chat/polls/seats | `src/components/events/LiveCommunityPanel.tsx`, `src/services/screeningCommunity.ts` | Existing DeGame canonical screening community remains authoritative; no Elorae chat/poll tables imported. |
| Creator/Pages | `src/routes/creator/$slug.tsx`, `src/features/pages/followAdapter.ts`, `pages`, `page_members`, `follows` | Reuse canonical Page/follow/public content model. Elorae CreatorSpace is a capability reference, not a second creator identity. |
| Global positioning | `src/routes/__root.tsx`, `src/pages/Cinema.tsx`, `src/pages/Producers.tsx`, `public/manifest.webmanifest` | Root metadata, catalogue and creator language, and PWA identity broadened beyond region- or film-only positioning. |
| Clean-room reconciliation | `docs/architecture/ELORAE_CAPABILITY_RECONCILIATION.md` | Source snapshot, capability mapping, exclusions, KICK/Twitch boundary and verification gaps documented. |

**External destination boundary:** KICK/Twitch are optional per-user OAuth destinations. DeGame Auth remains the only identity. Provider credentials/tokens remain server-side; adapter capability and authorization must be verified before destination selection. No operational OAuth or simulcast implementation is claimed by this source pass.

**Open proof:** final complete source read-back/diff, T2 static checks, T4 authenticated/denied-path tests, T5 runtime and exact PostgreSQL behavioral tests. Clips remain blocked on real DVR/media extraction, rights, processing and publication. Do not treat this map as a completion claim.

### Creator discovery extension — 2026-12-24

| Route | Component / data contract | Status |
|---|---|---|
| `/creators` | `src/pages/CreatorDirectory.tsx`; reads public, non-archived, non-suspended rows from canonical `pages`; search and creator onboarding CTA; links to `/creator/$slug`. | Source implemented; direct DB read-only confirms public Pages grant/RLS and 2 current public records. Runtime and E2E NOT TESTED. |
| `/creator/$slug` | Canonical Page storefront; follows use `follows` + `src/features/pages/followAdapter.ts`; published content uses `public_content_catalog`; now wrapped in persistent `MainLayout` with SPA internal links. | Reused and shell-aligned; no duplicate Elorae creator/follow schema. Full follow/content/notification E2E remains open. |

The primary Navbar Creators entry now points to `/creators`; the `/producers` page remains the creator/business information and onboarding landing page. The storefront's internal sign-in/content links use SPA navigation. No film-submission CTA remains on that landing page.


## DEG-RUN-20261225 — preflight evidence and execution boundary (2026-12-25)

- **Source baseline:** GitHub repository `Mr-Right-Concept-Com/degametv`, default branch `main`, observed HEAD `ffdde92e9f3e337e76798e78336a11abc328da6f`. No route/component/API/service/DB object was changed by this run.
- **Repository surfaces inspected:** package scripts/toolchain declarations; manual-only `.github/workflows/degame-source-verification.yml`; existing live/provider/E2E script inventory. The workflow exposes no automatic trigger and the connected API toolset has no dispatch operation.
- **Database topology (read-only):** canonical Supabase project `dxijsbbdtwtbwdaajiyn`, PostgreSQL 17.6. Public inventory: 124 base tables, 124 RLS-enabled, 18 FORCE RLS, 180 policies, 195 public functions, 51 non-internal public triggers, 336 migration records. No DB object or contract changed.
- **Verification mapping:** T1 documentation/repository metadata read-back partial; T2 commands NOT RUN; T3/PG inventory-only partial; T4 NOT TESTED; T5 BLOCKED due no executable runtime. GitHub/Vercel statuses remain supplementary.
- **Implementation result:** zero product slices; no new routes, APIs, components, services, provider adapters, DB objects or tests. The run is BLOCKED/FAILED, not a topology update or acceptance claim.
- **Next topology work:** resume the current ordered queue once an executable runner/checkout is available; update this map only when actual source/schema/runtime changes are verified.

## Outbound email acknowledgement contract — DEG-EMAIL-ACK-001

| Surface | Canonical path | Contract / disposition |
|---|---|---|
| Admin email configuration | `src/pages/admin/settings/EmailSettings.tsx` → `ProviderRegistryPanel` | Existing central email capability configuration and Vault-backed provider lifecycle; no parallel registry introduced. |
| Adapter | `supabase/functions/_shared/email-delivery-adapter.ts` | Provider-specific acknowledgement: Resend message ID; Postmark zero error code plus message ID; SendGrid HTTP 202 empty response or explicit positive body flag. Generic providers must configure `acceptance_path` and exact `acceptance_value`. |
| Dispatch | `supabase/functions/dispatch-email/index.ts` | Calls `isEmailDeliveryAccepted` before reporting provider acceptance; an arbitrary 2xx object is not success. Existing suppression checks, server-side Vault credential resolution and uncertainty fail-closed behavior remain. |
| Contract tests | `supabase/functions/_shared/email-delivery-adapter.test.ts` | Positive/negative provider acknowledgement, generic configured response path, malformed path, provider error and non-2xx cases added. Tests committed but not executed. |

**Evidence:** exact-source read-back at `0d85959f6b660478512c1015dbee38026c70457a`; eight source assertions PASS; standalone behavior probe 12/12 PASS. TypeScript suite, authenticated dispatch, provider sandbox, webhook receipt and runtime delivery remain NOT TESTED. No DB object or provider binding changed; no live email was sent. This slice is PARTIALLY_IMPLEMENTED, not a production-send enablement.
### Generic provider acknowledgement and receipt tracking continuation

- `supabase/functions/_shared/email-delivery-adapter.ts`: generic providers may configure `settings.acceptance_path` + `settings.acceptance_value` for explicit acceptance and `settings.message_id_path` for a nested message reference. Both use the shared own-property-only safe path reader; prototype-sensitive segments and inherited properties are rejected.
- `supabase/functions/dispatch-email/index.ts`: passes the resolved provider settings to response normalization, then persists the normalized message reference through the existing `email_delivery_messages` upsert.
- `supabase/functions/_shared/email-delivery-adapter.test.ts`: adds nested message-ID, blank ID, fallback ID, unsafe path, prototype-sensitive path and inherited-property regressions.
- **Evidence:** source commits `62f3fe56be21f23cd1c1293d5eeeec240d5c3c74`, `82336718b1366fdcfaf5d8f155c772cfa402516f`, `4946ab32e29260db44f054b5c6be849cece2e451`; exact-main source assertions 8/8 PASS; extracted exact-source helper behavior 11/11 PASS. Repository TypeScript suite, authenticated provider runtime, webhook receipt and real delivery remain NOT TESTED.
## OBI-02-PREF-001 — account-backed first-session preferences

| Surface | Canonical path | Contract |
|---|---|---|
| First-session onboarding | `src/pages/Start.tsx` | Reads completed account preferences before local drafts; saves through authenticated account-preference function; local storage remains a draft/resume aid. |
| Shared preference validation | `src/lib/account-preferences.ts` | Zod schema for display name, handle preference, allowlisted interests, notification choice booleans and completion state; completed account data wins over stale local draft. |
| Account persistence API | `supabase/functions/update-account-preferences/index.ts` | Validates Supabase Auth bearer token; service-side upsert of existing `profiles` row by unique `user_id`; merges `degame_preferences` into Auth user metadata; returns explicit success/partial failure. |
| Regression tests | `tests/unit/account-preferences.test.ts` | Invalid interest/notification input, account-vs-local precedence, draft resume and defaults. Committed; not executed. |

**Database contract:** existing `profiles.user_id` unique, `display_name` and `full_name`; RLS enabled; authenticated role has SELECT but no UPDATE grant. No grants/schema changed; server-side service-role write is scoped to the user ID derived from validated Auth token. **Status:** source implementation only. Function deployment, authenticated T4, runtime T5 and cross-device read-back remain NOT TESTED. Contact-change verification, enforceable privacy settings and notification delivery enforcement are separate open work.

## 2026-12-25 — OBI-02-PREF-001 deployment-state correction

Read-only Supabase Edge Function inventory for canonical project `dxijsbbdtwtbwdaajiyn` returned `update-account-preferences` as **ACTIVE, version 1, verify_jwt=false**, entrypoint `supabase/functions/update-account-preferences/index.ts`. The handler itself validates the Supabase Auth bearer token with `admin.auth.getUser(token)`; gateway `verify_jwt=false` does not remove this application-level authentication check. This corrects prior ledger statements that the function was not deployed. The inventory does not establish deployed artifact/source parity or prove authenticated success/denial, profile/Auth metadata read-back, browser refresh or cross-device persistence.

**Disposition:** deployment OBSERVED ACTIVE; T4 authenticated journey and T5 runtime behavior remain NOT TESTED. Do not redeploy solely to clear this item. Next required evidence is a positive and negative authenticated test using an authorized existing production test identity, followed by independent profile and Auth metadata read-back. No user record, schema, grant, secret or provider was changed in this inventory. Keep missing/invalid bearer tokens fail-closed.


## 2026-12-25 — DEG-EMAIL-ACK-001 navigation disposition

- No new user-facing route or navigation item was introduced. Email provider configuration continues through the existing authenticated Admin Provider Registry/Vault surface; outbound dispatch and provider webhook processing remain server-side.
- The provider-neutral test-mode change is internal runtime routing only. No UI navigation, public route, or admin permission boundary changed.
- Email provider runtime acceptance remains PARTIALLY_IMPLEMENTED; do not present outbound email as enabled until the queue's credential, authenticated sandbox, tracking, webhook and repository verification gates pass.


### DEG-AUTH-002 — email callback routing
- `/auth` now supports explicit Supabase `token_hash` OTP verification in addition to the existing PKCE `code` and implicit access-token callback formats.
- Shared parser: `src/lib/auth-redirect.ts`; callback UI and session handoff: `src/pages/Auth.tsx`; parser regressions: `tests/unit/auth-redirect.test.ts`.
- Successful callback continues through the existing AuthProvider session listener and the validated internal `next` destination; expired/invalid signup and invite links expose the existing resend recovery action.
- Runtime callback, configured email template and Auth redirect allowlist remain NOT TESTED.


### DEG-EMAIL-UNIFY-001 — Auth and platform email route convergence
- Auth actions (signup, resend confirmation, password recovery, invite, magic link, email change and reauthentication) are designed to enter through Supabase Auth Send Email Hook `auth-email-hook` and then converge on the same `dispatch-email` route as transactional platform email.
- Both routes resolve the selected provider, sender and Vault credential from the existing `service_provider_bindings` registry; no provider-specific frontend path or second SMTP configuration is introduced.
- Auth token-hash confirmation now has deliberate user-click verification at `/auth`; recovery has deliberate verification at `/reset-password`.
- The Auth hook is deployed, but the hosted Auth Hook setting and `DEGAME_AUTH_EMAIL_HOOK_SECRET` Edge Function secret are not configured. Email provider binding is not healthy. This is a target architecture with source/deployment parity, NOT yet a live operational path.


#### Auth email callback details
- Token-hash OTP action allowlist includes signup, invite, magic link, recovery, email change, email and reauthentication.
- Signup/invite/magic-link/email-change/reauthentication callbacks enter `/auth` and require a deliberate click to verify; recovery enters `/reset-password` and requires a deliberate click before password update. The self-service resend action is signup-only.


## 2026-12-25 — DEG-EMAIL-SOVEREIGN-001
- Existing admin route `/admin/settings/email` now hosts five tabs: Email Templates, Template Designer, Template Assignment, Email Provider Settings and Delivery Monitoring. No new public navigation route was added.
- Auth and transactional events share `email_event_assignments`; `auth-email-hook` and platform dispatch both render through the DeGame-owned template registry before provider delivery.
- Provider controls remain behind the existing Admin Provider Registry/Vault surface. Live email remains disabled pending Auth Hook secret/configuration, healthy Resend credential and end-to-end certification.

## Admin route-tree update — 2026-12-28 (source registration; runtime not certified)

The TanStack file-route tree now registers these admin modules and the sidebar exposes them:

| Route | Page component | Access gate | Evidence / limitation |
|---|---|---|---|
| `/admin/providers` | `src/pages/admin/ProviderControlPlane.tsx` | platform admin + `admin.providers` feature gate | Unified capability tabs; links to DeGame email-template administration and super-admin Godmode. Not browser-tested with an authenticated admin. |
| `/admin/live` | `src/pages/admin/live/StreamManagement.tsx` | platform admin + `admin.live` | Route registered; runtime/data actions not yet certified. |
| `/admin/ott` | `src/pages/admin/ott/ContentManagement.tsx` | platform admin + `admin.content_management` | Route registered; runtime/data actions not yet certified. |
| `/admin/marketplace` | `src/pages/admin/marketplace/MarketplaceManagement.tsx` | platform admin + `admin.marketplace` | Route registered; runtime/data actions not yet certified. |
| `/admin/monetization` | `src/pages/admin/monetization/BillingManagement.tsx` | platform admin + `admin.finance` | Route registered; runtime/data actions not yet certified. |
| `/admin/developer` | `src/pages/admin/developer/DeveloperPlatform.tsx` | platform admin + `admin.developer` | Route registered; runtime/data actions not yet certified. |
| `/admin/xr` | `src/pages/admin/xr/XRManagement.tsx` | platform admin + `admin.xr` | Route registered; runtime/data actions not yet certified. |
| `/admin/ticketing` | `src/pages/admin/ticketing/TicketManagement.tsx` | platform admin + `admin.content_management` | Route registered; `/admin/tickets` remains the existing ticket route. |
| `/admin/analytics` | `src/pages/admin/analytics/AnalyticsDashboard.tsx` | platform admin + `admin.analytics` | Existing analytics page reused; production role/data runtime still needs verification. |
| `/admin/creators` | `src/pages/admin/filmmaker/FilmmakerPortal.tsx` | platform admin + `admin.verification` | Creator/filmmaker management portal reused; full lifecycle actions not certified. |

`/admin` now owns the persistent `AdminRouteShell`; child page `AdminLayout` wrappers only set shared header metadata while inside that shell. `/admin/godmode` is a separate super-admin-only route and the server Edge Function independently enforces super-admin access. `/admin/settings/payment-gateways` redirects to `/admin/providers`. The legacy `/admin/settings/email` route remains the detailed DeGame-owned email template management surface linked from Provider Control Plane.

**Important:** route registration and static build do not prove that each route's real data queries, feature flags, tenant isolation or management actions work. Platform-admin-wide dashboard data remains blocked by current RLS boundaries on some underlying tables; see the 2026-12-28 Phase 2 entry in `STATE.md` and `LEDGER.md`.

## 2026-12-28 — First-Party Media Sovereignty + DeGame Ads
- Permanent media architecture decision: docs/architecture/ADR-026-FIRST-PARTY-MEDIA-SOVEREIGNTY.md.
- Stage 3A canonical DB state mapping, exact enum projection, RPC ownership, port mapping, takedown/failover contract and 3A–3I roadmap: docs/architecture/DEGAME-LIVE-3A-CONTRACT-RECONCILIATION.md.
- DeGame Ads first-party product/module boundary and provider-independence rule: docs/product/DEGAME-ADS.md.
- Decision index: docs/governance/ADR_REGISTER.md (ADR-026).
- Phase execution queue: docs/governance/QUEUE.md (3A complete; 3B next).

## 2026-12-28 — Stage 3B DeGame Native Signaling & SFU
- Stage 3B implementation, trust boundary, wire protocol, tests and remaining gates: docs/architecture/DEGAME-LIVE-3B-NATIVE-SFU.md.
- Native media node source: services/degame-native-media/.
- Control-plane port adapters and Supabase auth/audit callbacks: src/server/live/native-media-adapters.ts.
- Native default adapter composition: src/server/live/native-live-ports.ts.
- EdDSA signal-token issuance route: src/routes/api/live/sessions.$id.signal-token.ts.
- Existing canonical lifecycle/port contracts: src/lib/live/ports.ts.


## Founder scope target map — 2026-12-29 (NOT IMPLEMENTED/VERIFIED BY THIS ENTRY)

The [Founder Scope Reconciliation](../product/FOUNDER_SCOPE_RECONCILIATION_2026-12-29.md) adds target UX/API/data surfaces to the existing route inventory. This section is a target map, not proof that routes or components exist.

| Surface | Target experience | Required canonical wiring / proof |
|---|---|---|
| Public brand/home | Global DeGame identity, modular entertainment discovery, live/upcoming/replay and content rails | Brand config, canonical catalogue/discovery, responsive public E2E |
| Auth/onboarding | Universal identity and progressive capability activation | Existing Supabase Auth, profile/preferences, server-side grants, recovery/security E2E |
| Mobile primary nav | Home, Discover, Create (+), Inbox, You | Persistent shell, route-state continuity, permission-aware Create action sheet |
| Create/publish | Adaptive workflows for shorts, video, film, series, episodes, podcast, live and events | Canonical media/catalogue/rights/QC/draft/publish contracts and content-lineage tests |
| Page/Studio/organisation | Creator Page, Creator Studio, team/org workspaces | Existing Page/creator/org/team/RBAC contracts |
| Live | Viewer experience, broadcaster control room, chat, gifts, clips, replay, moderation | ADR-026 DeGame Native, canonical session/stream lifecycle, entitlement and moderation contracts |
| Hybrid live commerce | Open session becomes ticketed without stream restart | Same session identity, server-side entitlement continuity and denial/leakage E2E |
| Monetisation | Ads, Premium, memberships, gifts, tips, tickets | Canonical wallet/ledger/payment/entitlement and settlement contracts |
| Trust & Safety | Report entry points across content, chat, live, identity, org and commerce; one Admin queue; appeals/rules | Canonical report/audit/RLS/RPC contracts, AI adapter, age assurance and realtime invalidation |
| Obi | Exact canonical 22-step case study | docs/product/OBI_END_TO_END_CREATOR_CASE_STUDY.md; preserve exact step sequence |
| Elorae | Separate clean-room product/workspace | Recover authoritative clean-room spec before defining routes or claiming implementation |

Existing route inventory and compatibility aliases remain in force until audited. Do not create/delete routes based only on this target table. Record actual route, component, query, API, authorization, test and runtime evidence per implementation slice.


## Historical route/domain coverage additions — 2026-12-29 (target map only)
The route and navigation audit must include all surfaces and journeys listed in `../product/HISTORICAL_SCOPE_GAP_REGISTER_2026-12-29.md`, including guest checkout/claim, My Seats/wallet, event/private screening microsites, seat selection/lobby/check-in, protected playback, creator/business KYC/KYB, public and management Organization Pages, teams/roles, badges/milestones/plaques, affiliate/referral, Creator Studio, destination integrations, advertiser workspace, payout/financial operations, notification preferences/support, privacy/data export/deletion, Expo/native app and cross-device continuity. These are target coverage areas, not proof of route existence. Preserve explicit route/deep-link compatibility and permission boundaries. The new mobile Home/Discover/Create/Inbox/You pattern must provide discoverable access to My Seats, Studio and Admin; desktop shells remain contextual.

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

Navigation/experience implication: scheduled items retain their existing destination and type while exposing countdown and lifecycle-aware CTAs. A ticketed Event's canonical page becomes the live viewing destination when its authorised broadcast starts. Preserve My Seats as the ticket holder's entry point and the persistent application shell; do not create a separate disconnected live-event product.


## Brand and Page navigation alignment — 2026-12-29

Apply the DeGame Brand Guidelines v1.0 to the persistent global shell and all navigation destinations: Home, Discover, Create, Inbox and You, plus contextual My Seats, Studio and Admin. The public destination is Page, never Channel in product-facing labels. Page sections are capability-aware (Home, Videos, Live, Events, About); Shorts, podcasts, films/series, episodes, replays, clips, collections and premieres remain contextual content types/collections. Scheduled destinations display countdowns whenever they have a scheduled start; a ticketed Event's canonical page becomes its live destination after the authorised organiser starts streaming. Keep the same persistent shell across countdown, ticket entry and live playback.


## Live administration additions — 2026-12-29
- Admin Edge Function `admin-live-session-takedown` provides role-gated session takedown through the durable emergency-takedown ledger. Creator verification suspension shares the same ledger. Both remain readiness-gated until private media control adapters are accepted.

### Native ingest (Stage 3C)
- Adapter contracts, scoped grants, runtime endpoint resolution and stream-key lifecycle: `src/server/live/native-ingest.ts`.
- Canonical media-engine runtime configuration reader: `src/server/live/native-media-engine-config.ts`.
- Durable stream-key revocation bridge: `supabase/functions/_shared/live/native-ingest-takedown.ts`.
- Contract tests: `tests/unit/native-ingest.stage3c.test.ts`.
- Safety: stream-key persistence schema is intentionally not provisioned; native ingest remains disabled/not-ready and public LIVE remains NO-GO.

## Central Vault navigation
- Vault implementation: `src/lib/server/central-vault.ts` (AES-GCM, versioning, rollback, audit, Cloudflare KV adapter).
- Vault API: `src/worker/index.ts` route `POST /api/admin/providers/vault`.
- Admin provider control bridge: `supabase/functions/admin-provider-control/index.ts`.
- Email runtime credential resolution: `supabase/functions/dispatch-email/index.ts`; shared contract helper `src/lib/server/email-vault-adapter.ts`.
- Vault unit tests: `tests/unit/central-vault.test.ts`.


## Central Vault provider boundary
`admin-provider-control` saves provider credentials and webhook secrets through the DeGame Central Vault API. Operational provider metadata is persisted directly through a metadata-only `service_provider_bindings` upsert; the legacy credential-taking configuration RPC is not called. Settings are sanitized to remove secret-like fields. Regression coverage lives in `tests/unit/central-vault.test.ts`. Do not treat the provider credential path as production-ready until the updated Edge Function is deployed and runtime dummy round-trip/auth rejection checks pass.

## Provider credential boundary
- Admin provider configuration: `supabase/functions/admin-provider-control/index.ts`. Secrets are sent to DeGame Central Vault; operational provider metadata is upserted directly into `public.service_provider_bindings`. The legacy credential-taking provider configuration RPC is not used.
- Regression coverage: `tests/unit/central-vault.test.ts`.

- Current deployed `admin-provider-control` version: 529 (verified 2026-12-30); authenticated Vault round-trip and Edge Function secret-presence checks remain owner actions.

## Central Vault Admin navigation
- Admin → Provider Registry → Central Vault Diagnostics
  - Readiness: Vault API URL, Vault service token, SecretStoreAdapter type/configuration, encryption key.
  - Vault Self-Test: authenticated dummy save → resolve → revoke, plus unauthenticated 401 check.
  - Test Email: enabled only after a passing self-test; server repeats the self-test before dispatch.


## Stage 3C ingest-key persistence and takedown wiring — 2026-12-30
- Schema migration (staged, not applied): `supabase/migrations/20261230180002_live_ingest_stream_keys.sql`.
- Ingest contracts, SHA-256 hashing, scoped grants and Supabase persistence adapter: `src/server/live/native-ingest.ts`.
- Server-only idempotent revocation runner: `supabase/functions/_shared/live/stream-key-revocation.ts`.
- Admin session takedown integration: `supabase/functions/admin-live-session-takedown/index.ts`.
- Creator suspension integration: `supabase/functions/admin-creator-verification/index.ts`.
- Durable step JSON typing and retry ledger: `supabase/functions/_shared/live/durable-takedown.ts`.
- Coverage: `tests/unit/native-ingest.stage3c.test.ts`, `supabase/functions/_shared/live/stream-key-revocation.test.ts`, and `supabase/functions/_shared/live/durable-takedown-wiring.test.ts`.
- Release boundary: canonical Supabase still has no `live_ingest_stream_keys` table because no DDL was applied. Do not deploy the dependent Edge Functions until the migration is separately authorized and applied. Other media-node takedown operations remain unavailable; Native live stays disabled/not_ready and public LIVE remains NO-GO.

## Central Vault provider runtime loader — 2026-12-30

- Shared runtime resolver: `supabase/functions/_shared/central-vault.ts`.
- Metadata-only provider registry loader: `supabase/functions/_shared/service-provider-runtime.ts`.
- Resolver tests: `supabase/functions/_shared/central-vault.test.ts` and `supabase/functions/_shared/service-provider-runtime.test.ts`.
- Payment provider integration: `supabase/functions/_shared/payments/registry.ts`.
- Migrated runtime consumers: `platform-ai`, `ai-concierge`, `email-admin-management`, `test-email-provider`, `process-payment`, `process-live-payment`, `personal-wallet-topup`, `list-payment-methods`, `convert-currency`, `dispatch-push-notifications`, `run-identity-provider`, `run-business-provider`, `media-provider-control`, `media-ingest-control`, `media-ingest-worker`, `get-playback-url`, `authorize-live-playback`, `live-stream-webhook`, `domain-control`, and `provider-webhook`.
- Release gate: source/static checks pass, but runtime env configuration and authenticated Vault self-test are not yet certified. No Edge Function or Cloudflare deployment occurred.
- Exception: `live-destination-oauth` remains blocked because its staged migration and Edge Function still use Supabase Vault for PKCE, OAuth connection tokens, relay credentials, and ingest URL/stream-key secrets. The canonical database does not have its tables/functions and the migration is not applied. Do not deploy until redesigned around Central Vault.

## Central Vault server-side secret workload path — 2026-12-31 (source-verified)

- Worker route: `POST /api/admin/providers/vault` in `src/worker/index.ts`. Internal workload calls use `x-degame-vault-assertion`, not a static service-token or Authorization bearer header.
- Assertion: HMAC-SHA256, audience `degame-vault-resolve`, 30-second client expiry, request-body SHA-256 binding, and explicit action/capability/providerKey/secretKind/actorId scope. Worker verification rejects expired, overlong, mismatched, invalid-actor and unscoped mutation assertions.
- Creator-scoped namespaces: `live_destination_oauth` (`state_` / `connection_`), `live_destination_relay` (`relay_`), and `live_destination_session` (`target_`). The actor UUID participates in the Central Vault storage key as well as the signed resolve/save/revoke scope. Global provider resolution cannot read creator-scoped keys.
- Deno service client: `supabase/functions/_shared/central-vault.ts` exports `resolveCentralVaultSecret`, `saveCentralVaultSecret` and `revokeCentralVaultSecret`; `service-provider-runtime.ts` prefers `DEGAME_VAULT_RESOLVE_HMAC_KEY` and temporarily falls back to `DEGAME_VAULT_SERVICE_TOKEN` strictly as an HMAC key.
- Memory adapter is cached per Worker environment only for `local`/`test`; production remains restricted to configured persistent adapters.
- Unit coverage: `src/worker/index.test.ts` and `supabase/functions/_shared/central-vault.test.ts` (27/27 passing in the latest verified run). Root typecheck, targeted helper TypeScript check, ESLint and production build also pass.
- This workload path is not yet wired into `live-destination-oauth`. The deployed Edge Function remains version 49; no migration or runtime deployment occurred. Migration and deployment remain approval-gated.


## Production-readiness topology requirements — 2026-12-31

Use [PRODUCTION_READINESS_PROGRAM_2026-12-31.md](./PRODUCTION_READINESS_PROGRAM_2026-12-31.md) as the acceptance contract for the whole platform. Extend this map as each PRP slice is verified: Admin route/permission registry; public/auth/viewer/creator/Page/org/Studio/Admin routes; asset upload/import/storage/delivery pipeline; provider registry and Central Vault request/response path; PWA update lifecycle; native/desktop clients; Zod form schemas and server validation; observability and test coverage. Do not add inferred routes, APIs, bindings or capabilities. Mark unverified topology UNKNOWN/NOT-CERTIFIED and cite exact source, schema, deployed version and tests for every REAL entry. In particular, map and verify the browser → authenticated Admin API → provider control service → Cloudflare API → SecretStoreAdapter path and the canonical asset identity path.

## Target capability map additions — not yet verified (2026-12-31)
Target topology only. Populate actual paths, routes, tables, APIs, providers and tests after source/schema inspection; do not invent implementation locations.

| Target domain | Required capability | Canonical dependencies | Verification |
|---|---|---|---|
| Live parity | Creator control room, ingest, chat/moderation, polls, guests, clips, replay, gifts/memberships, analytics, mobile/IRL | Existing broadcast lifecycle, Native media, identity, moderation, wallet/ledger, notifications, provider fabric | Capability matrix + real multi-role journeys + device evidence |
| Bento design | Shared responsive cards, typography, icons, rich text, grids, forms, tables, navigation | Existing app shell, semantic tokens, design system | Route inventory, visual regression, accessibility, viewport matrix |
| Admin CMS | Pages, blocks, templates, menus, taxonomy, metadata, campaigns, scheduled publishing, revisions, rollback | Existing catalogue/content/media/Page services and API bridge | Persisted draft→preview→publish→rollback + public render readback |
| UUID CRUD | Stable resource identity, create/edit/rename/archive/restore/delete/clone/import/export | Canonical resource IDs, server domain services, dependency graph | CRUD, authorization, tenant isolation, dependency and recovery tests |
| God Mode | Time-bound elevation, sensitive action approvals, audit and break-glass | RBAC/ABAC, session assurance, immutable audit, recovery | Denial/expiry/dual-control/rollback evidence |


## 2026-12-31 — Central Vault workload consumer cutover

- No public route, API route, database object, provider topology or deployment target changed in this source slice; the verified navigation/runtime topology remains unchanged.
- Internal Edge Function credential resolution now uses the existing DeGame API Central Vault endpoint through the shared signed HMAC client. Admin control-plane calls continue through the same endpoint with the authenticated admin JWT.
- `dispatch-email` no longer accepts a caller-selected API-base header. Runtime API origin remains centrally configured and provider-neutral.
- Live destination OAuth still has an unverified legacy Supabase Vault path and missing database metadata tables. Do not map that path as operational until the forward migration, Central Vault integration, deployed function and authenticated E2E are verified.


## 2026-12-31 — Creator Management server-side access boundary

- Admin surfaces: `/admin/filmmaker/creators` (Creator Management), `/admin/studio-applications`, `/admin/payouts`, and `/admin/godmode` now obtain `studio_accounts` summaries through Supabase Edge Function `/functions/v1/admin-studio-management`.
- POST actions: `list_creator_accounts` and `list_studio_applications`; request schemas are strict and bounded to 250 records. Function verifies JWT, resolves the user, checks current `user_roles` for `super_admin` or `platform_admin`, then uses service_role server-side. Responses are allowlisted; CAC storage paths and full payout/tax identifiers are not returned. Studio CAC files are temporary signed URLs (300 seconds).
- Creator Management and Studio Applications retain existing server-authorized action RPCs. Payouts now uses `review_studio_account` rather than a direct table status update. Godmode's tier list uses the same creator summary.
- Database objects/schema/ACL/RLS were not modified. Runtime function v1 deployed with `verify_jwt=true`; unauthenticated probe returned 401. Authenticated role-positive/negative E2E remains pending test identity availability.


## Admin control plane registry checkpoint — 2026-12-31

Admin navigation is now sourced from src/lib/admin/adminRouteRegistry.ts rather than a separately maintained sidebar list. Registry currently covers 35 route definitions and 23 navigation entries across Overview, Live & Content, Creators & People, Commerce & Revenue, Platform, Customer Support, Settings and Links. Support Inbox is represented as an authenticated route with an active-support-agent permission check. Mobile navigation uses the AdminLayout Sheet drawer and closes on navigation. This is T1 implementation evidence only; real action permissions, data outcomes and device runtime acceptance remain open under PRP-03.

## Admin mobile navigation accessibility — 2026-12-31

- Both `AdminRouteShell` and the standalone `AdminLayout` mobile drawer instances in `src/components/admin/AdminLayout.tsx` now provide a screen-reader-only dialog title (`Admin navigation`) and description (`Navigate between DeGame administration sections.`).
- Existing menu trigger remains labelled `Open menu`; selecting a sidebar destination invokes the existing close callback.
- Regression assertion: `src/lib/admin/adminRouteRegistry.test.ts` checks both title/description instances, trigger label and close callback. Targeted suite 6/6 PASS; ESLint and application typecheck PASS.
- Browser/mobile/assistive-technology runtime acceptance remains NOT TESTED; this is source topology, not proof of runtime behavior.

## Admin route registry implementation checkpoint — 2026-12-31

- Canonical inventory: `src/lib/admin/adminRouteRegistry.ts` owns Admin route IDs, route-file paths, owners, route guards, feature keys, lifecycle aliases and navigation metadata.
- Sidebar consumer: `src/components/admin/AdminSidebar.tsx` now renders from `ADMIN_NAVIGATION_SECTIONS` and `ADMIN_EXTERNAL_LINKS`; it no longer carries an independent hardcoded navigation tree.
- Active-route semantics: `isAdminNavigationItemActive` normalizes trailing slashes, matches nested route boundaries without matching sibling prefixes, and keeps the Admin dashboard item specific to `/admin`.
- Source-level registry checks: `src/lib/admin/adminRouteRegistry.test.ts` verifies route IDs, TanStack layout/index pairs, route-file existence, alias targets, owner/guard presence, privileged Admin/God Mode guards, internal link coverage, navigation order and duplicate destinations.
- Evidence: targeted suite 9/9 PASS; sidebar ESLint PASS; application typecheck PASS. This does not prove every route action has a server-side outcome, every page has complete loading/retry behavior, or mobile/browser/device parity. Those remain open under PRP-03.
- Auth journey source: `src/pages/Auth.tsx` has name/email/password autocomplete and required field semantics. T2 browser/account/recovery verification remains open under PRP-04.


### PRP-03C — Admin registry-to-router parity guard (2026-12-31)

- **Status:** PARTIALLY_COMPLETED. T1 static regression evidence passes; T2 authenticated Admin workflow and real runtime authorization are NOT TESTED. PRP-03 remains IN_PROGRESS.
- Added a regression test that reads every registered Admin route module, extracts its literal TanStack `createFileRoute` path, and compares it with the canonical registry path after trailing-slash normalization. This prevents registry/route-tree drift; it does not certify page data/actions or server authorization.
- Changed: `src/lib/admin/adminRouteRegistry.test.ts`.
- Evidence: `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` — 12/12 PASS; targeted ESLint — PASS; `npm run typecheck` — PASS; `npm run build` — exit 0; `git diff --check` — PASS. Existing build warnings: chunk size and upstream TanStack module-level directives.
- T3/PG: NOT APPLICABLE; no database contract/schema changed. T4: static route declaration regression test only. T5: authenticated browser/runtime journey NOT TESTED.
- No database, migration, provider, secret, payment, deployment or production runtime changes.
- Next: PRP-03D — route-to-data/action/authorization and loading/empty/error/retry evidence for operational Admin routes.


### PRP-03D — Admin authorization lookup recovery state (2026-12-31)

- **Status:** PARTIALLY_COMPLETED. T1 source/lint/typecheck evidence passes; T2 authenticated role-denial and transient-service-failure browser tests NOT TESTED. PRP-03 remains IN_PROGRESS.
- Changed `src/components/auth/ProtectedAdminRoute.tsx`: distinguish a failed administrator-role lookup from a confirmed non-admin result. A failed lookup now renders an accessible fail-closed alert with a retry action; it does not silently redirect the administrator away. Retry re-runs the same server-backed Supabase role query, disables while fetching, and does not grant access. Confirmed non-admin remains redirected.
- Verification: targeted ESLint PASS; `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` — 12/12 PASS; `npm run typecheck` PASS; `git diff --check` PASS. Production build from preceding PRP-03C source baseline passed; not rerun after this isolated guard UI change.
- No schema/RLS/policy change, no database mutation, no provider/payment/secret/deployment change. The client role lookup is still not a substitute for server-side authorization on each protected operation; that mapping remains open.
- T1: PARTIAL PASS. T2: NOT TESTED. Next: PRP-03D remaining route-to-data/action/server-authorization mapping and positive/negative browser proof.

## 2026-12-31 — Admin route guard parity verification

- `src/lib/admin/adminRouteRegistry.test.ts` now statically checks that registered Admin route modules enforce their declared authorization guard and feature gate.
- Route topology and navigation destinations are unchanged. This adds source-level guard/feature-gate parity evidence only; it does not certify server-side data/action authorization or runtime journeys.


## 2026-12-31 continuation — Admin authorization evidence navigation

- Admin route and navigation registry tests: `src/lib/admin/adminRouteRegistry.test.ts`.
- Admin server-function authorization source contracts: `src/lib/admin/adminEdgeAuthorization.test.ts` and `src/lib/admin/adminSensitiveFunctionsAuthorization.test.ts`.
- Covered server functions: `supabase/functions/admin-payouts`, `admin-platform-control`, `admin-provider-control`, `admin-live-session-takedown`, and `admin-creator-verification`.
- These tests assert source-level authorization invariants only. They are not substitutes for authenticated runtime authorization evidence; see the latest STATE and QUEUE entries.

- Live signaling envelope parser and focused validation tests: `src/lib/live/signaling.ts`, `src/lib/live/signaling.test.ts` (DEG-LIVE-SIGNAL-001; parser-only evidence).

- SFU health attestation contract and public-broadcast readiness decision: `src/lib/live/readiness.ts`, `src/lib/live/readiness.test.ts` (DEG-LIVE-SFU-002; input-contract evidence only).


- SFU health probe transport hardening and regression coverage: `src/lib/live/sfu-health.server.ts`, `src/lib/live/sfu-health.server.test.ts` (DEG-LIVE-SFU-003; redirect-token-leak and cache safety; no runtime SFU certification).

- Bounded SFU health response parsing and regression tests: `src/lib/live/sfu-health.server.ts`, `src/lib/live/sfu-health.server.test.ts` (DEG-LIVE-SFU-004; 16 KiB streaming response cap and fail-closed JSON parsing).

- Live signaling envelope bounds and regression tests: `src/lib/live/signaling.ts`, `src/lib/live/signaling.test.ts` (DEG-LIVE-SIGNAL-002; identifier and payload resource limits).

- **DEG-LIVE-ORCH-001 — Private provisioning and emergency takedown contract tests:** `src/server/live/native-live-orchestration.test.ts`; evidence and limitations in `docs/governance/STATE.md`, `QUEUE.md`, and `LEDGER.md` (2026-12-31). Public LIVE remains NO-GO; runtime SFU and durable idempotency acceptance remain open.
- DEG-LIVE-SIGNAL-002 outbound signaling envelope validation: `src/lib/live/signaling.ts`, `src/lib/live/signaling.test.ts`, `docs/governance/STATE.md`, `docs/governance/QUEUE.md`, `docs/governance/LEDGER.md`.
- DEG-LIVE-TOKEN-001 signaling grant adapter preflight: `src/server/live/native-media-adapters.ts`, `src/server/live/native-signaling-token-adapter.test.ts`, `docs/governance/STATE.md`, `docs/governance/QUEUE.md`, `docs/governance/LEDGER.md`.
- DEG-LIVE-TOKEN-002 EdDSA grant signing contract: `src/server/live/native-signaling-token-adapter.test.ts`; evidence and limitations in `docs/governance/STATE.md`, `QUEUE.md`, and `LEDGER.md`.
- DEG-LIVE-SFU-TOKEN-001 native SFU grant claim validation: `services/degame-native-media/src/tokens.ts`, `services/degame-native-media/tests/native-media.test.ts`; evidence and limitations in governance STATE/QUEUE/LEDGER.
- DEG-LIVE-JOIN-ROLLBACK-001 participant join compensation: `services/degame-native-media/src/room-manager.ts`, regression in `services/degame-native-media/tests/native-media.test.ts`; evidence and limitations in governance STATE/QUEUE/LEDGER.
- DEG-LIVE-SOCKET-JOIN-ORDER-001 WebSocket join ordering: `services/degame-native-media/src/server.ts`; state, queue and verification evidence indexed in governance records.

## Native signaling transport hardening — 2026-12-31

- WebSocket admission and participant lifecycle: services/degame-native-media/src/server.ts.
- Per-connection token-bucket limiter: services/degame-native-media/src/signaling-rate-limit.ts.
- Runtime policy parsing and validation: services/degame-native-media/src/config.ts.
- Native service regression and integration coverage: services/degame-native-media/tests/native-media.test.ts and services/degame-native-media/tests/signaling-rate-limit.test.ts.
- Runtime settings: DEGAME_SIGNALING_RATE_LIMIT_CAPACITY, DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND and DEGAME_SIGNALING_MAX_PENDING_MESSAGES.
- Local behavior: 64 KiB WebSocket/application frame limit, no compression, 4429 rate/queue close, 4400 invalid-message close, 4401 expired/inactive grant close, and cleanup after disconnect during pending join.
- Evidence: final native media suite 19/19 PASS; native service typecheck, targeted ESLint and diff check PASS.
- Boundary: local per-connection only. No distributed rate limiting, shared durable JTI store, cross-node room state, deployed SFU runtime or production LIVE certification is implied.


## Admin route resilience and loading topology — 2026-12-31

- Shared Admin shell and recovery: src/components/admin/AdminLayout.tsx.
- AdminRouteErrorBoundary contains render/lazy-import failures within the page-content region, preserving AdminSidebar/AdminHeader. Its fallback uses role=alert and provides a reload action; diagnostic logging stays client-side and raw error text is not shown.
- AdminRouteLoading is the shared role=status, aria-live=polite loading presentation for lazy Admin page modules.
- Core route modules now using AdminRouteLoading: src/routes/admin/index.tsx, analytics.tsx, creators.tsx, filmmaker-applications.tsx, studio-applications.tsx, live.tsx, screenings.tsx, ticketing.tsx, tickets.tsx, users.tsx, payouts.tsx, sales.tsx, promo-codes.tsx, gifts.tsx.
- Regression coverage: src/lib/admin/adminRouteRegistry.test.ts (16 tests).
- Remaining Admin route modules still require shared loading fallback adoption and page-level data/action/server-permission mapping. Browser fault injection, authenticated Admin action flows, mobile runtime and assistive-technology acceptance remain NOT TESTED.


## PRP-03 Admin loading fallback continuation — 2026-12-31

- 11 further route modules now import AdminRouteLoading from src/components/admin/AdminLayout.tsx:
  - src/routes/admin/developer.tsx
  - src/routes/admin/filmmaker.tsx
  - src/routes/admin/godmode.tsx
  - src/routes/admin/marketplace.tsx
  - src/routes/admin/monetization.tsx
  - src/routes/admin/ott.tsx
  - src/routes/admin/providers.tsx
  - src/routes/admin/settings/brand-profiles.tsx
  - src/routes/admin/settings/branding.tsx
  - src/routes/admin/settings/email.tsx
  - src/routes/admin/settings/verification.tsx
- Combined with 14 previously standardized routes, 25 Admin route modules now share the accessible loading fallback. Remaining legacy fallback modules: settings/index.tsx, support/index.tsx, support/knowledgebase.tsx and xr.tsx.
- Regression coverage: src/lib/admin/adminRouteRegistry.test.ts (17 tests).
- Loading feedback is a shared UI component only; it does not certify route data/action/server permission wiring or authenticated Admin runtime behavior.

## 2026-12-31 — Admin loading fallback route map continuation

The shared `AdminRouteLoading` fallback is now adopted across all 29 Admin route modules in the current Admin route inventory and is enforced by `src/lib/admin/adminRouteRegistry.test.ts` (18 tests passing). The final four routes covered in this continuation are:

| Route module | Route | Page / guard behavior | Loading fallback |
|---|---|---|---|
| `src/routes/admin/settings/index.tsx` | `/admin/settings/` | NotFound route retained | `AdminRouteLoading` |
| `src/routes/admin/support/index.tsx` | `/admin/support/` | SupportAdmin behind `ProtectedAdminRoute` | `AdminRouteLoading` |
| `src/routes/admin/support/knowledgebase.tsx` | `/admin/support/knowledgebase` | SupportKnowledgebase behind `ProtectedAdminRoute` | `AdminRouteLoading` |
| `src/routes/admin/xr.tsx` | `/admin/xr` | XRManagement behind `ProtectedAdminRoute` and `FeatureGate(admin.xr)` | `AdminRouteLoading` |

This map records route-level loading UI only. It does not certify route data completeness, server-side action authorization, audit logging, mobile/device behavior, screen-reader runtime behavior, or authenticated positive/negative workflows. PRP-03 remains IN_PROGRESS.
