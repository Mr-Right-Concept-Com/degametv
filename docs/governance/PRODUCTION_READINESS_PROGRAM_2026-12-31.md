# DeGame Full Production Readiness Programme — 2026-12-31

**Authority:** Founder-approved scope, subordinate only to the Product Constitution and accepted ADRs. This programme extends existing DeGame controls; it does not replace, erase, or silently supersede prior product, domain, security, migration, media, commerce, live, identity, or operational contracts.

**Repository:** `Mr-Right-Concept-Com/degametv` · **Execution branch:** `main` only  
**Audit baseline:** `317317a827811014509f290253587448651e461b` (the commit used for the 2026-12-31 screenshot-led audit; re-read main before each execution).  
**Release verdict at baseline:** **NO-GO — NOT PRODUCTION READY.**  
**Purpose:** turn the full 2026-12-31 production-readiness audit and founder requirements into one dependency-ordered, evidence-gated implementation programme for the entire DeGame platform: public web, authentication, viewer, creator, Page/organisation, Studio, Admin, PWA, Android, iOS and desktop.

## Execution checkpoint — 2027-01-02 (PRP-00 complete; PRP-01 in progress)

**Current release verdict: NO-GO.** This checkpoint updates execution evidence without changing the programme's scope, safety rules or release Definition of Done. Current implementation code SHA: `986c072640b9da0f4bf2318f8f174dce7b59d2dc` on `main`. Exact-SHA GitHub Actions run `53246910359` (run 117) completed **SUCCESS**.

### PRP-00 — complete

- Canonical live migration ledger: **352 unique versions**, **352/352 exact executed-body matches**, zero unmatched bodies. `npm run verify:migrations:live-ledger` passes.
- All 65 rows outside the original 283-row manifest are now mapped to one exact local executed-body file and matching Git blob hash. The original 17 body-mismatch candidates, 3 no-source candidates and 2 normalized-only candidates were resolved by recovering the exact executed SQL bodies. Twenty-two exact bodies are preserved in `supabase/migrations_legacy_archive/reconciled/2027-01-01/executed/`. No migration history was rewritten.
- Four forward-only migrations are applied to authoritative Supabase project `dxijsbbdtwtbwdaajiyn`: provider capability registration (`20270101210522`), OAuth state/connection persistence (`20270101210810`), native ingest stream-key persistence (`20270101211029`), and Central Vault handoff (`20270101213107`). No production user, creator, payment, wallet, ticket, entitlement or financial data was seeded or modified.

### PRP-01 — in progress

- `live-destination-oauth` is ACTIVE at **version 61** (`verify_jwt=false` intentionally; the handler performs bearer-token/user validation). `admin-provider-control` is ACTIVE at **version 556** (`verify_jwt=true`). Both deployed entrypoints were read back and matched the pushed source.
- Provider-neutral OAuth supports `client_secret_post`, `client_secret_basic` and public PKCE `none`; public-client revocation inherits the token-auth method unless an explicit override is configured. The Admin provider registry accepts the same public-client token method.
- Four live-destination persistence tables are server-only and RLS protected. The OAuth state, connection and session-target tables FORCE RLS. Authenticated users have no direct table grants; only owner-scoped listing RPCs are granted to `authenticated`. SQL secret-returning getters were retired.
- Runtime probes: OAuth callback without state returns 400; unauthenticated OAuth and Admin provider POSTs return 401; Admin preflight returns 200.
- Verification: live-destination/Vault/relay suite **43/43 PASS**; native-ingest suite **7/7 PASS**; Worker Vault suite **20/20 PASS**; targeted ESLint, application typecheck and production build PASS; exact-SHA GitHub Actions run 117 PASS, including Deno type-check, Go SFU/relay tests and builds, and Docker media image/Compose validation.
- Cloudflare `degame-api` is deployed with Central Vault KV and the `DEGAME_VAULT_SERVICE_TOKEN` secret binding name. The private Supabase runtime endpoint resolves to that Worker. Secret values were not read or exposed.

### Remaining PRP-01 acceptance gates

- Supabase Edge Function HMAC-key presence/value parity with the Cloudflare Worker is **NOT VERIFIED** by the connected Supabase tooling. The Worker secret binding name exists; this does not prove the Edge Function has the same key.
- Authenticated Central Vault save/resolve/revoke/rotate/rollback/retire E2E, denied-role checks and secret-redacted deployed-log checks remain NOT TESTED; no authenticated creator/admin session was available to exercise protected paths.
- The live provider registry contains zero `live_destinations` / `live_relay` bindings. Real OAuth client IDs/secrets and provider manifests are not configured. Provider OAuth callback/refresh, destination create/status/delete, relay and native-ingest provider E2E remain NOT TESTED. No provider was fabricated or enabled.
- Live OAuth states, connections, targets and ingest stream-key rows remain at zero. Public LIVE remains NO-GO; Paystack remains disabled.

PRP-00 is closed. Complete the authenticated Central Vault and real provider-configuration acceptance gates in PRP-01 before starting PRP-02 Creator Management identity/RBAC and PRP-03 Admin control-plane acceptance. Continue the remaining programme in dependency order and preserve all payment/provider disablement and Public LIVE safety gates until independently verified.


## 1. Authority, preservation and precedence

This programme is the canonical execution scope for the new platform-wide production-readiness work. Existing controls remain authoritative for their original domains:
- Product identity, scope and invariants: `PRODUCT_CONSTITUTION.md`.
- Durable architecture: accepted ADRs and architecture contracts, especially ADR-026 First-Party Media Sovereignty, ADR-017 Independent Verification, ADR-021 Live Database First Development, ADR-022 Build-Test-Promote-Verify, ADR-023 Mobile Client and OTA Reconciliation, ADR-024 Continuous Full-Stack Engineering DNA and ADR-025 Cost-Aware Verification Gates.
- Product outcomes and journeys: `../product/MASTER_PRODUCT_SPEC.md`, the Obi end-to-end case study, creator/Page/onboarding/live/ticketing/commerce contracts and The Premiere Night design system.
- Provider-neutral architecture: `../product/PROVIDER_FABRIC_CONTRACT.md`, `../architecture/DEGAME_UNIVERSAL_PROVIDER_FABRIC.md`, `../architecture/DATABASE_PROVIDER_ADAPTER_BOUNDARY.md` and ADR-026.
- Evidence and release gates: `VERIFICATION_PROTOCOL.md`.
- Current implementation cursor: `QUEUE.md`; current facts/blockers: `STATE.md`; append-only history: `LEDGER.md`; verified topology only: `NAV_MAP.md`.

Preserve all existing documents, history, scope, contracts, migration evidence and decisions. Extend, cross-link and explicitly supersede stale status; never delete prior requirements or mark an unverified capability complete. Where this programme conflicts with a canonical ADR, schema, migration, live runtime or existing product contract, stop the affected slice, record the conflict and reconcile through the ADR process before implementation.

## 2. Non-negotiable founder requirements

1. **Real production functionality only.** No mock data, fake records, demo fallbacks in production, placeholder buttons, fake success, fabricated analytics/revenue, simulated payments, pretend integrations, dead routes, empty actions presented as complete, or TODOs represented as finished.
2. **Vendor/provider agnostic by architecture.** Every vendor capability must sit behind typed, versioned, validated adapters and capability contracts. No vendor-specific logic in product/domain/UI layers. Providers must be selectable, swappable, replaceable, rotatable, disableable and removable through authorised runtime configuration without rebuilding the application wherever the capability contract permits.
3. **No hardcoding.** No provider names/URLs, credentials, project IDs, account IDs, environment-specific endpoints, bucket names, model IDs, payment brands or deployment addresses in product/domain logic. Resolve runtime configuration from the platform control plane and central secret boundary. Public non-secret build configuration is permitted only where unavoidable and must remain environment-configurable and validated.
4. **DeGame-owned control.** Provider registry, capability policy, Admin configuration, Central Vault, audit history and runtime selection belong to DeGame. Secrets never enter browser bundles, client storage, ordinary database rows, logs or source control.
5. **First-party sovereignty.** Preserve ADR-026: DeGame Native media is primary; external media vendors are optional secondary adapters. Preserve first-party Ads architecture and existing policy; do not introduce mandatory Google/Meta/TikTok dependencies. All vendor integrations remain optional and removable.
6. **One canonical platform.** Reuse existing identity/Auth, Page/org/team, catalogue, media, broadcast lifecycle, ticket/pass, entitlement, wallet/ledger, payment, notification, moderation and audit domains. No parallel identities, duplicate wallets, ticketing, ledgers, media catalogues, provider registries or lifecycle engines.
7. **Live DB and migration safety.** Inspect the connected production database before proposing changes. Preserve live data and migration history. No production DDL, `db push`, migration replay, history repair, destructive data change, reset or schema mutation without the required reconciliation, approved migration plan, explicit authorization and ADR/control evidence. Historical migration drift remains a separate gate.
8. **Cloudflare is the production deployment platform.** Vercel is development/sandbox only. Never deploy production to Vercel. Do not create CI deployment workflows. Keep the existing main-only execution policy and repository commit discipline. Do not touch `degame-slice2-workspace`.
9. **Safety gates remain binding.** Native live engine stays disabled/not-ready until its independent certification; public `create_live` remains guarded; Paystack remains disabled until explicit provider and payment certification; Resend remains inactive until Vault and delivery certification. No real charges, payouts, customer emails or provider activation during tests unless separately authorised.
10. **Evidence over assertion.** A source change, green build, mock test, route render, configured secret, or dashboard button is not E2E proof. Every slice needs exact-SHA read-back, tests, real authorised workflow evidence and recorded residual risks.

## 3. Audit baseline and confirmed defects

The following are findings recorded by the 2026-12-31 screenshot-led audit at the baseline SHA above. They must be revalidated against current main and live services before changing anything; findings are not permission to mutate production.

### Confirmed P0 defects
- **Creator Management:** UI reports `permission denied for table studio_accounts`. Audit evidence found the table and an admin RLS policy but no `authenticated` table privilege; the logged-in actor was reported as `super_admin`. Correct through least-privilege server-side administrative operations or a carefully scoped permission design that preserves RLS, tenant isolation and auditability. Never make the table public or grant broad access.
- **Provider Control Plane schema mismatch:** provider response sanitizer removes `secret_kind` from approved nested `secretVersions` metadata while frontend Zod expects it; screenshot error path: `providers[1].secretVersions[0].secret_kind`. Preserve only explicitly allowlisted non-secret metadata; never expose secret values.
- **Vault runtime connection:** deployed `admin-provider-control` reported `MISSING_DEGAME_API_URL`. `VITE_DEGAME_API_URL` is browser build-time config and does not configure the Edge Function runtime. Establish a single authenticated, runtime-configurable service-to-service route with no browser secrets, no hardcoded URL and no legacy static service-token bridge.
- **Vault contract/transport:** screenshots show `Failed to fetch`, readiness values `UNKNOWN`, and Vault Self-Test `FAIL` with Save/Resolve/Delete/Unauthenticated `NOT RUN`. Certify browser → authenticated control API → Edge Function/control service → Cloudflare API → selected SecretStoreAdapter → KV/other configured store. Align typed request/response schemas, CORS, auth, timeouts, error mapping and readiness.
- **Provider secret metadata:** response contracts, provider registry, secret version lifecycle and diagnostics are not aligned end-to-end. Verify list, save, resolve, rotate, rollback, retire/delete, audit redaction and adapter selection with actual isolated test secrets.
- **Current main baseline and CI:** the previous audit found Cloudflare builds successful for baseline SHA, but latest GitHub Actions evidence was for an earlier SHA. Current SHA must receive its own full CI/build/test evidence.

### Other baseline findings / not yet fully certified
- Admin route/sidebar structure exists but route validity, permission mapping, page data/actions and operational E2E are incomplete or unverified.
- Viewer, creator, public, auth and Admin journeys are not comprehensively certified.
- Universal asset upload and URL ingestion are not consistently available across all asset fields.
- Responsive overflow appears across the app; screenshot evidence includes mobile Admin layout and overlays.
- Zod validation exists in parts of the system but is not consistently enforced end-to-end.
- PWA update prompts are globally mounted; public visitors should not receive authenticated-user update prompts.
- Android, iOS and desktop parity is not proven.
- Interface copy includes unnecessary jargon, duplicate explanations and technical language.
- Do not infer failures or successes outside the evidence; maintain REAL / PARTIAL / BLOCKED / PLANNED / NOT-CERTIFIED status labels.

## 4. Platform-wide quality and architecture contract

### 4.1 Provider and vendor fabric
- One canonical capability registry with stable capability IDs, provider manifests, typed input/output schemas, health/readiness, availability, region/tenant policy, priority/failover, cost/limits, version compatibility and lifecycle state.
- Runtime adapter factory selects an implementation from Admin-managed configuration; no import-time vendor selection and no provider-specific conditional logic scattered across features.
- Central Vault owns encrypted secret material, versioned rotation, rollback, scoped resolution and redacted audit events. Secret references and metadata may be persisted; plaintext values may not.
- Support configured adapters (including first-party/native, Cloudflare KV, HTTP Vault and isolated memory/test adapters where already designed). Test adapters must never be selectable in production.
- Provider add/change/disable/replace/remove must be atomic or safely staged, health-checked, reversible, auditable and have a no-provider failure mode. Removal requires dependency scan and data portability.
- Avoid lock-in in database, Auth, storage, CDN, email, payments, analytics, AI, streaming, transcoding, notifications, search, observability, hosting and deployment.
- Maintain a portability matrix, adapter contract tests, provider certification records and failure/failover tests.

### 4.2 Admin control plane
Admin is the platform's authenticated operational control plane, not a disconnected collection of dashboards. Establish one central route-and-permission registry and generate navigation, breadcrumbs, search, page metadata and access checks from it.
Required navigation domains:
- Overview and platform health.
- Users, identity, roles, sessions and verification.
- Creators, applications, Pages, organisations, teams and moderation.
- Content catalogue, assets, uploads, review, rights and publishing.
- Live operations, broadcast sessions, destinations, chat moderation, incidents and takedowns.
- Events, screenings, ticketing, passes, promo codes and entitlements.
- Commerce, wallet, ledger, payments, gifts, tips, memberships, earnings, settlements, refunds, disputes and payouts.
- Provider infrastructure: registry, Central Vault, storage, media, email, payments, streaming, AI and integrations.
- Platform operations: feature flags, runtime config, domains, branding, releases, health and diagnostics.
- Customer support, cases, knowledge and agents.
- Security, audit, access reviews, privileged actions and governance.

Every route must declare route ID, owner domain, permission, navigation group, device/layout class, data contract, server action/API, audit requirement and test IDs. Every page/action must have server-side authorization, tenant/object scoping, loading/empty/error/denied/success/retry states and real persistence. Remove dead links only after deep-link and workflow reconciliation. God Mode is not an authorization bypass. Admin navigation must work on mobile, tablet, desktop and supported native shells.

### 4.3 Universal asset and media experience
Upload from device is the default interaction; external URL is optional. Every applicable image/logo/avatar/banner/cover/poster/thumbnail/video/audio/document/brand asset field should support:
- Upload from device with progress, cancellation where safe, retry, resumable multipart where supported, type/size limits and clear errors.
- Select existing DeGame-owned asset from a permission-scoped Media Library.
- Optional paste/import URL; URL is never mandatory when file upload is valid.
- Preview, crop/transform where relevant, replace, remove, alt text/caption, rights/attribution and usage context.
- Draft persistence and safe recovery from navigation/session interruption.

External URL ingestion must happen server-side and be treated as untrusted input: HTTPS policy, DNS/IP resolution checks, SSRF/private-network blocking, redirect limits and revalidation, MIME sniffing, byte/file limits, malware scanning/quarantine, decompression-bomb controls, content hash/deduplication, licensing/rights declaration, source attribution, normalization/transcoding and durable DeGame storage. Never fetch arbitrary URLs from the browser or expose internal fetch endpoints. Reject unsupported/DRM/protected/private/expired content rather than bypassing provider controls or copyright. For supported external hosted media, import or use a compliant provider adapter, normalize into DeGame asset identity and deliver through DeGame playback/player surfaces. Persist source provenance and rights.
- One canonical asset identity and media lifecycle across public, viewer, creator, Studio, Admin and native apps.
- First-party DeGame Native media remains primary per ADR-026; vendor connectors are optional and removable.

### 4.4 Responsive, accessible design system
Use The Premiere Night design system and existing semantic tokens; do not create scattered fixed styles or rebrand from scratch. Establish reusable responsive primitives for shell, navigation, cards, grids, forms, tables, dialogs, toasts, tabs, media players, uploaders and control-room surfaces.
Mandatory viewport widths: 320, 360, 375, 390, 430, 768, 820, 1024, 1280, 1366, 1440, 1600 and 1920 px; portrait/landscape and safe-area cases.
Acceptance includes no unintended horizontal overflow; no clipped text/icons/images/buttons; sensible wrapping; fluid media; accessible touch targets; keyboard/focus; contrast; reduced motion; screen-reader labels; fixed overlays that do not cover critical actions; mobile drawer/tab behavior; and dense admin tables with intentional mobile presentation. Test public, auth, viewer, creator, Page/org, Studio, Admin, forms, dialogs, players and upload flows.

### 4.5 Forms, validation and copy
- Zod schemas are canonical per domain and shared/reused where appropriate; validate on client and server at trust boundaries.
- Context-aware conditional forms; ask only necessary information; derive known values; distinguish required/optional; do not collect duplicate or speculative fields.
- Inline field errors, accessible labels, pending state, idempotent submit, duplicate protection, recoverable failures and success confirmation based on persisted server result.
- No browser-only validation as a security boundary.
- Audit every signup/signin/recovery/verification, profile, creator application, Page/org, content, event, ticket, payment, payout, Admin and settings form.
- Remove jargon, duplicated instructions, implementation explanations, placeholder marketing copy and excessive helper text. Keep concise user-facing language and progressive disclosure. Do not remove legally required consent, rights, safety or financial disclosures.

### 4.6 PWA and update lifecycle
- Public/anonymous users receive silent safe update or automatic refresh only when no unsaved state/active critical operation is at risk; no authenticated-user update modal for public routes.
- Authenticated viewer, creator and Admin receive a clear update affordance when a verified release is ready.
- Add update controls in Admin, Creator/Studio and authenticated viewer navigation where appropriate.
- Defer activation during payment, broadcast, upload, playback-critical, form submission or unsaved work; preserve state and support rollback.
- Update state comes from real deployed version/manifest metadata, not hardcoded version or fake status.
- Verify service-worker cache migration, stale-client compatibility, offline/reconnect, OTA/native policy and safe reload.

### 4.7 Cross-platform parity
Maintain one capability matrix across responsive web/PWA, Android, iOS and desktop. Test authentication, viewer, creator, Page/org, upload, playback, live, notifications, commerce, settings and Admin operations according to supported platform capability. Shared domain rules and API contracts; platform-specific adapters only at device boundaries. Do not claim native support from directory presence or web rendering. Record platform-specific unsupported capabilities explicitly and safely.

## 5. Dependency-ordered implementation programme

### PRP-00 — Baseline, reconciliation and safety preflight (P0)
Re-read main SHA, worktree, CI, Cloudflare deployment, Supabase schema/functions, provider bindings and all relevant controls. Reconcile screenshot evidence with live source. Record environment configuration presence without exposing values. Establish reproducible test accounts/fixtures in isolated environments. Preserve migration drift and live DB safety rules.
**Exit:** current SHA and service versions recorded; every finding revalidated or marked stale/unconfirmed; no destructive operation; baseline checks and known failures recorded.

### PRP-01 — Runtime/API and Central Vault stabilization (P0)
Resolve the confirmed provider control-plane response schema, runtime API endpoint configuration, authenticated transport, CORS, timeouts, auth propagation and error mapping. Remove legacy static-token assumptions; do not restore insecure token bridges. Establish server-only runtime configuration and typed contracts shared/contract-tested across frontend, Edge Function and Worker. Make diagnostics truthful and distinguish configured, reachable, authenticated, adapter-selected, encryption-ready and self-test outcomes.
**Exit:** authenticated super-admin can refresh readiness and execute isolated save→resolve→rotate→rollback→retire/delete tests; unauthenticated and non-admin requests are denied; no secret appears in response/log/UI; exact active adapter reported; all tests pass on deployed versions. Real email test remains separately gated until an actual provider is enabled and approved.

### PRP-02 — Creator Management permissions and identity/RBAC (P0)
Resolve `studio_accounts` access through the canonical server-side admin service or exact least-privilege grants plus RLS. Inspect policies, ownership, tenant scopes, RPCs and existing roles before migration. Test super_admin positive path and all denied roles, tenant isolation, row ownership, audit events and revocation. Reconcile all identity/creator/Page/org/team permissions.
**Exit:** creator list/detail/approve/reject/suspend/restore actions work against real records with transactional audit and server enforcement; no public data exposure; no broad grants.

### PRP-03 — Admin route registry and platform control plane (P0)
Inventory every current Admin route, sidebar item, component, API, permission and data source. Reconcile to one route/permission registry and the navigation domains in §4.2. Fix dead links, wrong grouping, duplicate routes, mobile drawer, route guards, page loading/error/retry, data contracts and actions. Add Admin update affordance. All actions must reach actual server-side functionality.
**Exit:** every visible navigation item has a route, owner, permission, working real data/action, mobile/desktop acceptance, audit requirements and test coverage; no mock cards or placeholder destinations.

### PRP-04 — Auth, public and account journeys (P0)
Audit public pages, signup/signin, email verification, OAuth where supported, password reset, session refresh/expiry, guest-to-account claim, onboarding, profile and role/capability transitions. Simplify form fields and copy without weakening consent, fraud or rights controls. Preserve single Supabase Auth identity and existing progressive creator capability model.
**Exit:** real positive/negative end-to-end journeys, duplicate-account handling, recovery and session/device tests; client/server Zod validation; no placeholder success.

### PRP-05 — Universal asset/media pipeline (P0)
Inventory every asset field and existing upload path/storage/provider adapter. Deliver one shared asset picker/uploader and canonical media library; make upload default and URL optional. Implement secure URL ingestion/import and provenance/rights as in §4.3. Reconcile existing multipart upload and ADR-026 native media lifecycle; do not create a second media catalogue.
**Exit:** real image/logo/document/video/audio upload, replace, remove, select and optional URL import through all relevant roles and surfaces; server authorization, quarantine/security, durable storage, playback/rendering, rights, retries and mobile testing proven. Unsupported external sources fail safely with clear explanation.

### PRP-06 — Global responsive design and accessibility (P0)
Inventory and remediate shared components and all routes using §4.4 viewports. Remove fixed-width assumptions and overflow. Standardize breakpoints, safe areas, typography, image handling, grids, tables, modals, navigation and overlays.
**Exit:** automated viewport overflow checks plus manual screenshot/interaction acceptance for every route class and all mandatory widths; no known P0/P1 overflow or inaccessible critical controls.

### PRP-07 — Viewer/public experience (P1)
Complete discovery, search, catalogue, Page, content detail, player, My Seats, following, inbox, account, notifications and all guest/auth transitions using existing product contracts.
**Exit:** real data and complete playback/entitlement journeys; server permissions and loading/empty/error states; no fabricated content or analytics.

### PRP-08 — Creator, Page, organisation and Studio (P1)
Complete application/review, capability grants, Page ownership, team invites/roles, Studio navigation, creation flows, drafts, publishing, analytics, community and moderation. Preserve the established Creator→approval→same-account capability→Page ownership→Studio/Create progression and existing Obi case study.
**Exit:** real creator lifecycle and complete publish-to-public-view journey; role/tenant tests and creator end-to-end case study acceptance.

### PRP-09 — Admin operational domains (P1)
Complete content review, media, live operations, events/ticketing, commerce/finance, support, security/governance, platform config and provider controls. Each module must reuse canonical domain services and have real audit, authorization, reconciliation and failure handling.
**Exit:** every Admin module has end-to-end real operations; no links-only or dashboard-only completion.

### PRP-10 — Validation, UX copy, accessibility and quality (P1)
Run a complete form/schema inventory, client/server Zod coverage report, field minimization, copy audit, accessibility and usability pass across all surfaces. Add schema contract tests and prevent invalid requests at API boundaries.
**Exit:** 100% of production forms have documented schemas and server validation; no known unnecessary/jargon-heavy copy on critical public/auth/viewer/creator/admin journeys; accessibility checks pass.

### PRP-11 — Live, ticketing, commerce and provider certification (P1; safety-gated)
Reconcile and implement existing live media, scheduled items/countdowns, Event→live transition, ticket entitlement, playback, replay, gifts/tips/membership, canonical wallet/ledger, payments, settlement, payouts, moderation, takedown and provider failover contracts. Preserve Native-first media, canonical `live_broadcast_sessions` authority, one pass/entitlement model, payment idempotency and existing safety locks.
**Exit:** isolated end-to-end certification for every lifecycle; no real payment/provider activation until separately approved; native engine and public live guard remain disabled until independent production-readiness evidence and approval.

### PRP-12 — PWA, Android, iOS and desktop parity (P1)
Complete update lifecycle, navigation, auth/session, deep links, upload, playback, notifications, device permissions, offline/reconnect, background behavior and supported admin/creator operations across target platforms.
**Exit:** platform feature matrix filled with exact build/device/version evidence; release artifacts signed/configured as required; unsupported features declared, not faked.

### PRP-13 — Full regression, security, performance and launch certification (release gate)
Run independent verification protocol: clean install, lint, typecheck, unit/integration/contract tests, DB/migration verification, RLS/RBAC, security scans, E2E, Playwright, device/viewport, accessibility, load/performance, failure/recovery, backup/restore, observability, Cloudflare build/deploy/rollback and smoke tests. Verify all user roles and real workflows.
**Exit:** all P0/P1 queue items closed; all critical journeys pass; no unresolved critical/high security issues; migration and live service status reconciled; no mocks/placeholders in production paths; exact release SHA and Cloudflare versions certified; explicit release approval recorded. Until then status remains NO-GO.

## 6. Required end-to-end journeys

Each journey must be tested from a real entry point to persisted result and visible read-back, with success, denied, invalid, timeout, retry and duplicate-submit paths as applicable:
1. Public visitor → discover → detail → guest checkout/claim where supported → entitled watch.
2. Signup → verification → sign-in → recovery → session refresh/revoke.
3. Viewer → follow Page → notification preference → watch/following/history.
4. Viewer → creator application → review decision → capability activation on same identity.
5. Creator → Page creation/ownership → team permissions → Studio → upload/import asset → draft → preview → publish → public playback.
6. Creator → scheduled broadcast/event → countdown → start → ticket entitlement → viewer entry → end → replay/clip lineage.
7. Viewer → gift/tip/membership/ticket → ledger/receipt/entitlement → refund/reversal where applicable.
8. Admin → creator moderation and account actions → audit trail.
9. Admin → provider configuration → Vault self-test → provider health/selection → failure/failover/rollback.
10. Admin → upload/brand/configuration → visible public/viewer/creator changes without rebuild where runtime-configurable.
11. PWA public/authenticated update lifecycle without interrupting active operations.
12. Cross-device continuation of the same account/content/entitlement state.

## 7. Evidence, status and Definition of Done

Use the repository's existing truth vocabulary: **REAL, PARTIAL, BLOCKED, PLANNED, NOT-CERTIFIED**. A slice is not DONE unless all relevant criteria are met:
- Current source and exact SHA read-back.
- Correct typed contracts and no hardcoded provider/environment values.
- Real persistence and canonical domain service use.
- Server-side auth, RBAC/RLS, tenant/object authorization.
- Validation, idempotency, audit, retries and failure behavior.
- Automated tests (unit, integration, contract, E2E as applicable).
- Actual authenticated browser/device test with evidence.
- Responsive and accessibility verification.
- Runtime/deployment verification against the exact deployed SHA/version.
- No mocks, placeholders or fake success in production paths.
- STATE, QUEUE, NAV_MAP and LEDGER updated with evidence and residual risks.

A passing build alone is not feature acceptance. A test double is permitted only in isolated test code. All production data shown must originate from real persisted records or truthful empty states.

## 8. Work tracking and change synchronization

- QUEUE owns ordered tasks with unique IDs, dependencies, affected files/routes/contracts, acceptance and exact proof.
- ROADMAP owns strategic phases PRP-00 through PRP-13.
- STATE owns current blockers, revalidated facts, exact environment/version evidence and release verdict.
- LEDGER is append-only; never rewrite historical entries.
- NAV_MAP lists only verified routes, APIs, data, adapters, runtime bindings and tests; unknowns remain unknown.
- CONTROL_INDEX points here as the current platform-wide production programme and preserves prior reading order.
- Master Product Specification links this programme for product-wide nonfunctional/operational acceptance.
- ADR_REGISTER cross-links existing binding decisions; new ADRs are required only when implementation introduces a genuinely new durable architectural decision.
- Detailed domain documents remain authoritative for their own domain; this programme does not duplicate or replace their business rules.

## 9. Immediate execution cursor

Start with PRP-00 revalidation, then PRP-01 Vault/API stabilization and PRP-02 Creator Management access. Do not jump to visual polish while runtime/control-plane defects remain. In parallel only, independent responsive inventory and Admin route inventory may proceed if they do not mutate live systems or bypass dependencies. Then proceed strictly by dependencies through PRP-13.

**Current status at document creation: all PRP items are PLANNED/OPEN except audit findings explicitly marked confirmed at the stated baseline. No implementation completion is implied by this document.**

## Founder expansion — competitor parity, design evolution and Admin CMS (2026-12-31)
This extends PRP-00–PRP-13; it does not replace any earlier domain acceptance.

### PRP-14 — Live capability parity with Twitch, Kick, YouTube Live and TikTok LIVE
Reconcile existing DeGame live, media, community, creator, commerce and event capabilities against the expanded matrix in the competitor benchmark. Inspect and reuse broadcast lifecycle, Native media engine, chat, moderation, guests, clips, VOD, follows, memberships, gifts, wallet/ledger, analytics and notifications. Implement missing journeys end-to-end across supported clients: creator control room, ingest/health/reconnect, discovery, scheduling, interactive live, moderation, multi-guest, clips, replay, monetisation, mobile/IRL and optional external distribution. Preserve one-ticket-everywhere, guest checkout, event/premiere/screening, same-session free-to-paid gating, replay commerce, Pages/teams, first-party media and Ads. Native live engine and public live creation remain independently gated.
**Exit:** no critical parity family left unclassified; each supported capability has real journey tests, platform status, authorization/security tests, provider/policy notes, exact-SHA evidence and honest blockers.

### PRP-15 — Unified premium bento design system and global copy/accessibility pass
Evolve the Premiere Night system into Monzo-inspired clarity + responsive bento while preserving DeGame identity. Audit/redesign public, auth, viewer, creator, Studio and Admin shells; typography, rich text, cards, icons, grids, navigation, tables, forms, overlays, empty/error/loading states and responsive behavior. Remove jargon, duplicate explanations and unnecessary copy while retaining legal, rights, safety, financial and consent disclosures.
**Exit:** shared tokens/components, visual regression, content/copy review, accessibility and responsive tests across mandatory viewports and real device classes. No placeholder metrics/cards or dead actions.

### PRP-16 — WordPress-class Admin CMS, resource CRUD and governed God Mode
Build on the central Admin route/permission registry and canonical DeGame services. Provide a first-party CMS/page builder, reusable blocks/templates, rich text/media, navigation/menu manager, taxonomy, metadata/SEO, campaigns/announcements, scheduled publishing, preview/approval/revisions/rollback, localization where supported and asset library. Add runtime management for feature flags, branding/tokens, modules, workflows, notification templates, provider bindings and platform settings. Provide UUID-addressable resource CRUD, rename, archive/restore, safe delete, clone/recreate, bulk operations, import/export and dependency previews. Target ≥90% of routine content/configuration/platform administration without code edits or rebuilds.
**Security:** God Mode is explicit, time-bound and audited; server-side RBAC/ABAC, tenant/object scope, step-up auth, reason capture, immutable logs, dual control for high-risk actions and rollback are mandatory. CMS cannot override payment/entitlement/ledger/live safety invariants or write arbitrary SQL.
**Exit:** real persisted page/content/config CRUD, preview→approval→publish→rollback, version history, UUID lookup, safe delete/dependency checks, audit, authorization-denial tests and cross-client rendering pass.

### Shared acceptance for PRP-14–16
Inspect existing code/schema/API dependencies before adding systems; reuse canonical domains; use versioned typed contracts; keep vendors configurable/removable; use isolated test fixtures only in tests; update queue/state/ledger/navigation; pass exact-commit T1 and real T2. No production DDL or deployment is implied by this scope update.

### PRP-16 additional acceptance detail — measurable 90% operating coverage
The Admin CMS must cover site/page composition, content and media, menus/navigation, taxonomy, SEO/metadata, campaigns/announcements, scheduled publishing, form builder, workflow/approval queues, notification templates, feature/module registry, design tokens, runtime settings, provider capability bindings, domain configuration, support/moderation queues, operational dashboards, UUID search, bulk actions, import/export, dependency-aware archive/restore/delete and audit/revision history.

Create an Admin Operations Catalogue covering every routine task family and publish a measured coverage result. At least 90% of the inventoried routine tasks must be completed end-to-end inside Admin without source edits, rebuilds or manual database changes. Classify the remainder explicitly as approval-gated, engineering-only, legally restricted or unsupported. Do not game the denominator.

Module/extension management must be manifest-based, versioned, dependency-aware, permission-scoped and restricted to signed/approved code. Admin may configure and operate modules; it must not execute arbitrary code or provide an unscoped SQL console. Every action calls the owning domain service and preserves canonical identity, finance, entitlement, media, live and security invariants.

Test the full lifecycle: create → draft → preview → review/approve → publish/schedule → observe public/runtime effect → revise → rollback → archive/restore; plus resource create/edit/rename/clone/export/import and dependency-aware deletion. Verify role/tenant denial, step-up, dual approval, audit completeness and failure recovery.

## 10. Implementation reconciliation — 2027-01-01

This section records verified implementation progress after the baseline audit. It does not relax the Definition of Done in section 7 or convert static/unauthenticated checks into end-to-end acceptance.

### Exact source and CI baseline

- Code baseline: `0c6042e6818840ddca3e5dac5d2920af56c5f10a`, pushed to `main`.
- Exact-SHA GitHub Actions run: `53194621688` — PASS. Its lockfile/build job completed generated-route checks, lockfile validation, pinned Wrangler installation, production build/prerender, TypeScript, viewer contract tests, Nitro/PWA smoke and TanStack navigation E2E.
- Local evidence: 39 targeted Node tests PASS across Admin route registry, analytics contracts/aggregation/endpoint and Creator Management boundaries; targeted ESLint PASS; application typecheck PASS; production build EXIT 0; local navigation-stability Playwright 1/1 PASS.

### PRP-00 — Baseline and release-safety revalidation

**Status: IN PROGRESS.** Main SHA, exact-SHA CI, current Admin Edge Function versions, Cloudflare API Worker health/unauthenticated denial and provider-disablement state have been revalidated. The live migration ledger contains 348 rows; the 2026-12-20 audited manifest covers 283 canonical rows. The 65 rows outside that manifest include 18 entries separately reconciled on 2026-12-20 and 47 later entries. Body-hash comparison finds 43 exact file-body matches, 2 limited normalized matches, 17 candidate-file/body mismatches and 3 rows with no direct source candidate; 18 of the 20 body mismatches are later entries. See `MIGRATION_DRIFT_AUDIT_2027-01-01.md` and `evidence/live-migration-ledger-2027-01-01.json`. Timestamp-only differences are not proof of pending migrations. No production DDL, replay, reset or migration-history mutation is authorized by this status update.

### PRP-01 — Central Vault and API runtime

**Status: IN PROGRESS.** `admin-provider-control` v554 is active with JWT verification and exact source parity. The private `platform_settings.degame_api_endpoint` setting resolves to the API Worker; Cloudflare `/healthz` returns 200 and the protected Vault route returns 401 without authentication. Full authenticated Admin → Provider Control → Worker → Vault save, resolve, rotate, rollback, retire, denied-role and secret-redaction E2E remains NOT TESTED. No provider was activated.

### PRP-02 — Creator Management permissions and identity/RBAC

**Status: IN PROGRESS.** `admin-studio-management` v10 is active with JWT verification and exact source parity. Creator content and live operations are read through the authenticated platform-admin service boundary; domain failures are mapped to actionable API errors. Full positive/negative authenticated creator lifecycle, identity/business-evidence workflow, audit-log proof and permission acceptance remain NOT TESTED. No production schema or RLS change was made.

### PRP-03 — Admin route registry and operational control plane

**Status: IN PROGRESS.** The Admin route registry covers 32 route definitions and references all 33 modules under `src/routes/admin`; route import/guard tests pass. `admin-analytics-overview` v107 and `admin-studio-management` v10 are active with source parity. Analytics uses the platform-admin role contract, bounded real-data aggregation, live+combo ticket coverage and safe truncation behavior. Live Operations reads are server-side. Local navigation E2E and exact-SHA CI navigation E2E pass. Authenticated Admin route/action acceptance, complete route-to-data/permission mapping, responsive device matrix and screen-reader accessibility remain open.

### Release gates and execution order

- Live service-provider bindings remain disabled: Resend, Flutterwave, mobile money, Paystack and Stripe. Paystack remains disabled.
- Public LIVE remains NO-GO. No payment, refund, payout or external transaction was initiated.
- A private runtime-origin setting was upserted and three Supabase Edge Functions were deployed; these are the only live configuration/deployment changes recorded in this continuation. No DDL or migration-history change occurred.
- No dedicated DeGame admin E2E credentials/session were available; no production admin account was impersonated or created. Authenticated positive-path tests remain explicit blockers.
- Continue in dependency order: finish PRP-00 source/migration reconciliation, then PRP-01 authenticated Vault lifecycle, PRP-02 creator identity/RBAC acceptance and PRP-03 authenticated Admin control-plane acceptance. PRP-04 onward remains queued behind the P0 gates.
