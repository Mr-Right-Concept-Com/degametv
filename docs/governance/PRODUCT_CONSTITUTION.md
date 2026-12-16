# DeGame Product Constitution

## 1. Identity

**Canonical product name:** DeGame  
**Primary domain:** `degame.tv`  
**Experience identity:** The Premiere Night  
**Positioning:** A unified digital entertainment, virtual cinema, live-broadcasting, creator-economy and media-distribution platform.

“DeGame TV” is not the official product name. The `.tv` domain is the platform's web address, not part of the brand name. Existing repository, database, cloud project and legacy route identifiers may retain `degametv` where renaming would create unnecessary risk; any technical rename requires dependency analysis and an approved migration plan.

## 2. Mission and promise

DeGame makes digital entertainment feel like an occasion: viewers discover what is happening, understand whether it is live/upcoming/available to rewatch, and know how to get in. Creators and businesses can publish, broadcast, distribute, build an audience and monetise through one connected platform.

## 3. Industry and scope

Digital entertainment, cinema, films, series, virtual premieres, ticketed events, live broadcasting, sports, concerts, video-on-demand, creator channels, community, creator economy, media distribution, storefronts and commerce.

Product scope includes:
- Catalogue, discovery, title/event pages and creator/business channels.
- Guest-first checkout, ticket/pass, ticket wallet and secure entitlements.
- Creator/business onboarding, KYC/KYB, review and Studio permission lifecycle.
- Media ingestion, processing, QC, rights, storage and publication.
- Live broadcast provisioning, browser/encoder/mobile ingest, provider lifecycle, simulcast and recording/replay.
- Protected playback, VOD, replay windows, territory/device/age policy.
- Live chat, community, moderation, clips, polls and engagement.
- Creator monetisation: tickets, memberships, gifts, tips, coins/rewards, ads and sponsorship.
- Canonical wallet, immutable ledger, settlement, reconciliation and payouts.
- Notifications, support, analytics, AI assistance and reporting.
- Provider registry/Vault, custom domains, microsites, runtime branding and feature modules.
- God Mode / Mission Control.
- Web/PWA and native clients using shared contracts.

The full target is defined in `docs/product/MASTER_PRODUCT_SPEC.md`.

## 4. DeGame's differentiators

1. The Premiere Night: time and access are central to the interface.
2. One canonical ticket/pass everywhere.
3. Guest-first email → payment → entry, without forced registration before eligible purchase.
4. Live → recording → replay → paid VOD → expiry in one lifecycle.
5. Cinema, live entertainment and creator economy in one product.
6. Creator and Business operating infrastructure, not only streaming tools.
7. Emerging-market-ready local and international payment adapters.
8. Creator-led microsites within a consistent DeGame trust frame.
9. Provider-agnostic architecture and customer-data portability.
10. Runtime-configurable brand, providers, policies, fees, modules and homepage.
11. One app shell with Watching, Studio and Admin modes.
12. Transparent viewing window, territory, device, age and refund conditions.

## 5. Non-negotiable invariants

- Canonical identity, catalogue, event, media, ticket, payment, entitlement, wallet, immutable ledger, settlement, notification, provider and lifecycle systems must be reused; no duplicate domain systems.
- A creator/business receives Studio capabilities only after the applicable registration, application, verification and approval process.
- Payment-confirmed entitlements only. No client-trusted pricing or access grants.
- Provider-confirmed live lifecycle, signed webhook/status reconciliation, idempotent processing and protected playback.
- One canonical ticket model across email, dashboard, title/event page and supported clients.
- One wallet, one immutable financial ledger and one settlement/payout engine. Corrections use compensating entries; never silently mutate financial truth.
- One universal gifting/tipping engine integrated with canonical financial contracts.
- Guest access is secure, expiring, scoped and claimable without duplicate identities or tickets.
- Providers, domains, branding, credentials and feature availability are configuration, never hardcoded.
- External metrics remain distinguishable from DeGame-native metrics.
- Server-side authorization, RLS/RBAC, tenant isolation where applicable, auditability and safe recovery are mandatory.
- Customer content/data portability is preserved.
- No fake integrations, fabricated data/revenue/views, placeholder success or unsupported completion claims.
- No production readiness claim without exact-commit E2E, security, operations and external dependency evidence.

## 6. Architecture doctrine

- Inspect → Reuse → Reconcile → Wire → Unify → Harden → Verify.
- Preserve existing canonical systems; audit before adding or replacing services.
- Separate domain capabilities from replaceable infrastructure/provider adapters.
- Use capability-based provider contracts, server-side secrets and health/fallback policies.
- Validate all external inputs at trust boundaries; enforce authorization server-side.
- Use safe, version-controlled migrations and recoverable lifecycle transitions.
- Keep the product unified without forcing unrelated domains into a monolith or prematurely splitting services.
- Distinguish target capability from verified current implementation.

## 7. Product experience doctrine

Official design direction: **Afro-modern cinematic premium**—cinematic dark foundation, confident warm identity and restrained electric-live energy.

The five principles:
1. Time is the main interface.
2. One ticket, everywhere.
3. Almost no-friction guest entry.
4. Creator brand leads; DeGame frames.
5. Dark cinema base, warm accents.

Homepage focus is an automatically adaptive mix of live, premieres, schedule, catalogue and personalised content. The full system is specified in `docs/product/DESIGN_SYSTEM_PREMIERE_NIGHT.md`.

## 8. Product boundary

DeGame remains its own product. Do not import another portfolio product's architecture or silently merge product identities. Shared infrastructure may be reused only through explicit, versioned contracts.

## 9. Change authority

Material changes to mission, public brand, scope, rights, money movement, identity, security, provider activation, data ownership or product boundaries require an ADR and explicit owner decision where appropriate. Founder-approved product direction in the master specification is the target baseline; implementation still requires repository reconciliation and verification.


## Engineering verification constitution — ADR-017

The founder-mandated independent T1–T5 + PostgreSQL verification gate is a product-wide invariant until the founder explicitly declares DeGame launched and supersedes ADR-017 through a new accepted ADR. Every implementation slice must be independently verified before the next begins. GitHub Actions/OIDC, Vercel and third-party CI/deployment statuses are supplementary telemetry only, never acceptance authority. See [ADR-017](ADR-017-INDEPENDENT-VERIFICATION.md) and [Verification Protocol](VERIFICATION_PROTOCOL.md).


## Founder mandate — canonical Supabase runtime, replaceable provider adapter

- DeGame already has its canonical Supabase project and authentication. Reuse the existing project and existing Supabase Auth; do not create a second cloud Supabase project, paid branch, duplicate identity store, or replacement auth system as a prerequisite for development or ordinary authenticated verification.
- Current canonical runtime project is `dxijsbbdtwtbwdaajiyn` (Supabase project `degametv`, ACTIVE_HEALTHY, PostgreSQL 17). Treat this identifier as deployment/configuration metadata only; never hardcode project IDs, URLs, keys, vendor names or credentials in product/domain logic.
- Supabase is the current configured implementation behind the database/auth provider boundary. Keep provider-specific SDKs and configuration confined to the adapter/integration layer; domain features consume stable application ports/contracts. Preserve the existing Supabase Auth user/session lifecycle and existing database/RLS contracts. A future self-hosted PostgreSQL or another provider must be swappable by replacing adapter/configuration, not rewriting product modules.
- Runtime app configuration must be injected through environment/configuration and secret adapters. Public publishable keys may be client-side; service-role/database credentials remain server-side only. Never commit secrets or place privileged credentials in browser bundles.
- Verification policy: use the existing canonical Supabase project for read-only schema/auth/config inspection and explicitly non-destructive integration smoke tests. Run migration replay, SQL security suites and destructive/lifecycle fixtures against the repository's ephemeral local Supabase/PostgreSQL stack (the same Supabase engine and migration contracts), not against production and not against a newly provisioned paid cloud project. Authenticated browser fixtures should use Supabase Auth in that isolated local stack unless a separately approved non-production fixture on the canonical project is available. Do not mutate real user, wallet, payment, ticket, identity or creator data to satisfy tests.
- The GitHub OIDC remote-test-environment control plane and `DEGAME_CI_CONTROL_*` variables are not prerequisites for the normal local-Supabase verification path. Do not configure them to point tests at the canonical production project: the existing `ci-test-environment` function explicitly rejects using its own project as the disposable test target. Reconcile/remove that unnecessary remote-target dependency only after local migration replay and equivalent verification are working; do not weaken safety checks.
- No new Supabase project/branch, database migration, production setting change, or auth mutation is authorized by this mandate. This is an architecture and verification direction, not permission to alter production data.
