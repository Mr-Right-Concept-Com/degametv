# DeGame naming and platform-branding configurability audit

**Date:** 2026-12-15  
**Branch:** `main` only  
**Connected Supabase project:** `dxijsbbdtwtbwdaajiyn`  
**Scope:** Canonical product naming, runtime brand identity, admin write path, UUID capability/privilege model.

## Founder direction

- Public product name is **DeGame**, not DeGameTV or DeGame TV.
- `degametv` remains a repository/project/technical identifier where changing it would break infrastructure references.
- The public platform name must not be a compile-time constant. A platform administrator must be able to rename it and update tagline, visual identity, logo, favicon, colors, typography and brand-domain metadata without rebuilding the frontend.
- Platform administration must be capability/permission based, with UUID identifiers and audited CRUD. `platform_admin` and `super_admin` receive the full platform-branding capability set. Tenant/licensee admins do not receive platform-wide privileges by default.
- Brand configuration is runtime data. It must not be confused with domain ownership, DNS/TLS verification, canonical origins, project identifiers or provider routing.

## Live database findings (read-only)

- `platform_branding_registry` currently contains one public record: `brand_key = platform.default`, `version = 2`.
- Its current `brand_config.platformName` is the legacy value `DeGameTV`.
- The table currently has a text `brand_key` primary key and no UUID row identifier.
- The role enum includes `super_admin`, `platform_admin`, `licensee_admin`, `creator`, `moderator` and `viewer`.
- No platform capability/role-capability tables currently exist.
- The existing `update_platform_branding` routine is executable by `service_role` only and validates `super_admin` only.
- The current White Label page wrote to `platform_settings.branding`, while the runtime provider prefers `platform_branding_registry`. This meant a successful legacy settings write could leave the visible brand unchanged.
- The current page exposed to both platform and super admins, so the previous write path did not match the route's advertised platform-admin access.
- No schema, role, permission, production data or migration history was changed during this audit.

## Source work committed directly to main

- `BrandingProvider`: default identity is now generic when runtime configuration is unavailable; legacy `DeGameTV` values normalize to `DeGame`; runtime metadata (document title, author, Open Graph site/title/description and Twitter title/description) follows the registry.
- `usePageTitle`: page titles now use the current runtime platform name.
- Public Navbar and Footer: logo alt text, image source and copyright name now read from runtime branding.
- `index.html`: static pre-hydration title/metadata use a neutral fallback instead of baking a product name into the HTML.
- White Label admin page: loads the canonical registry first, falls back to legacy settings for migration compatibility, normalizes the legacy name to DeGame, and submits changes through the new authenticated admin Edge Function instead of writing directly to the legacy setting.
- Added `supabase/functions/admin-platform-branding/index.ts`: authenticated CRUD API; verifies the caller, resolves UUID-backed role capabilities, uses service-role RPCs, validates domain names and applies optimistic version checks.
- Enabled explicit JWT verification for the new function in `supabase/config.toml`.
- Added `docs/architecture/sql/DEG-BRAND-002-platform-branding-capabilities.sql` as a forward-only SQL proposal. It adds UUID row IDs, UUID capability and role-grant tables, full branding CRUD RPCs, audit records, optimistic concurrency, default-profile deletion protection, and a compatibility projection for existing domain-settings readers.

## Important deployment boundary

The SQL proposal is **not** in `supabase/migrations`, has not been applied, and has not been run against production. The new Edge Function has not been deployed. The live database does not yet contain the capability tables or UUID column required by that function. Therefore platform-admin branding writes are not yet runtime-ready.

Do not apply the proposal to production until the migration-history discrepancies have been semantically reconciled and the SQL has passed a disposable database rehearsal. Do not grant platform-admin access by weakening RLS or exposing service-role credentials to the browser.

## Remaining implementation/verification

1. Rehearse DEG-BRAND-002 against a disposable DeGame database and adjust it to the exact live schema.
2. Verify create/read/update/delete, version conflict, audit logging, default-profile protection, unauthorized role denial and cross-tenant denial.
3. Deploy the Edge Function only after the matching migration is approved and applied.
4. Add a profile-management UI for non-default brand profiles if multi-profile white-labeling is required; the current White Label form edits the canonical default profile.
5. Make the installed PWA manifest and any server-rendered/SEO metadata derive from the active runtime brand. Static manifest values remain a separate pre-hydration/installed-app concern.
6. Scan all remaining user-facing strings, legal copy, email templates, media assets and domain placeholders for legacy DeGameTV wording. Keep technical IDs, repository names, project refs and immutable historical migration names unchanged.
7. Run lint, typecheck, build, Edge Function checks, accessibility and authenticated admin E2E on the exact main commit.

**Status:** Runtime display-name pivot is implemented in source; capability-backed platform-admin CRUD is implemented as source plus an unapplied SQL proposal, not yet production-verified. DEG-BASE-001 remains in progress.

## Visual asset fallback correction

The live registry's logo/favicon paths still reference legacy `degametv` asset filenames. The runtime parser now refuses to render those legacy assets after the rename: it displays the configured platform name as text and uses a neutral platform icon until a new asset is configured. The neutral PWA icon is also used in the static document shell and manifest. The stored legacy paths remain untouched pending an audited registry update.

## Runtime identity regression guard

Added `scripts/check-brand-identity.mjs` and wired it into both the main Quality Gate and Phase 2 Certification. It rejects fixed DeGame/DeGameTV display literals in the primary public identity surfaces and asserts the legacy DB-name normalization remains present. This is a focused guard for the shell and document metadata, not yet a repository-wide scan of every legal, transactional email, content and marketing string.

## Authentication, contact and ticket email follow-through

- The authentication screen now renders the runtime platform name.
- The contact screen uses the runtime platform name and configured support email. It no longer hardcodes the legacy support mailbox; when no support address is configured it fails clearly instead of opening an obsolete address.
- Guest ticket confirmation email now loads the public brand registry and uses the configured name for HTML, subject and text. A legacy DeGameTV value is normalized to DeGame; missing branding falls back to the neutral label Platform.
- The identity regression guard now includes Auth and Contact plus assertions that the ticket email uses the runtime brand.

**Support contact note:** the live branding and platform-settings records contain no configured support email. The Contact page therefore shows an explicit unconfigured state and does not fall back to the retired hardcoded mailbox. A platform administrator must set the support email in the canonical brand configuration after the capability migration is rehearsed and enabled.


## Full profile CRUD and multi-domain runtime selection — 2026-12-15

- Added `/admin/settings/brand-profiles` with list/create/update/delete operations through `admin-platform-branding`. Each record exposes its generated UUID and optimistic version; audit reason is mandatory; the default profile cannot be deleted.
- The branding capability model grants read/create/update/delete only to `platform_admin` and `super_admin`. The SQL acceptance test explicitly rejects a `licensee_admin` grant. Public brand profiles cannot claim the same configured custom/control/release hostname.
- Runtime `BrandingProvider` now selects the public profile whose configured hostname matches the request host, falling back to `platform.default`. Navbar, footer, auth, contact, metadata and transactional ticket email consume that selected profile.
- Added a replaceable public branding adapter and Vercel `/api/manifest` endpoint. The PWA manifest is generated from the selected public profile at request time, including platform name, tagline, theme/background colors and configured PWA icon. Credential/name/icon changes are not baked into the frontend bundle. Adapter endpoint/key may be configured with `PLATFORM_BRANDING_ADAPTER_URL` and `PLATFORM_BRANDING_ADAPTER_KEY`; current fallback uses the existing public Vite Supabase URL/key.
- `index.html` now uses generic metadata and the dynamic manifest endpoint. Runtime metadata updates canonical URL, Open Graph/Twitter titles/descriptions/images, favicon and Apple touch icon.
- Added repository-wide runtime brand-literal scanning (excluding explicit legacy compatibility adapters) and checks for brand CRUD/domain routing/PWA wiring. Both Quality Gate and Phase 2 run the guard and syntax-check the manifest adapter.
- PWA manifest delivery is now source-wired; installed browser PWAs may refresh their cached manifest on the browser's next update check rather than instantly. Production deployment and browser install/update verification remain outstanding.
- The brand UUID/capability SQL proposal and CI environment SQL proposal are still not applied. Admin CRUD and dynamic manifest are not yet certified against the live production registry.


## FOUNDER BRAND DIRECTION — DeGame Brand System v1.0 (2026-12-29)

The founder supplied DeGame Brand Guidelines v1.0 (Draft for Approval), logo pack, social-square pack and four landscape/portrait logo-intro videos. The canonical brand line is **Entertainment Without Boundaries.** DeGame is a Content & Entertainment Platform, not a filmmakers' platform. The promise is **Create. Share. Discover. Experience. Earn.**

### Visual identity
- Midnight Black `#080808`, Charcoal `#171717`, Pure White `#FFFFFF`, Soft Grey `#A1A1AA`, Marquee Gold `#FFB400`, Live Red `#ED1C18`.
- Gold is the primary action/highlight colour. Live Red is reserved for LIVE status, the logo dot outline and recording states; it is not a general primary action or brand fill.
- Poppins is the recommended display/body family. Use the supplied custom wordmark unchanged; never recreate it with a font.
- Use supplied wordmark on headers, supplied `de` mark for compact/icon surfaces. Never show both together in one lockup. No stretching, recolouring, rotation, cropping, shadow or redraw.
- Brand divisions use DeGame + one word (DeGame Live, Cinema, Studio, Discover, Community, Events, Business); no separate division logos.

### Whole-platform application
Branding applies to public pages, navigation, authentication, onboarding, viewer/creator dashboards, Creator Studio, Pages, Live, Events and scheduled countdowns, Cinema, Discover, ticketing/checkout, My Seats, wallet, Inbox, community, Admin/Admin Vault, email/notifications, SEO/Open Graph, error/loading/empty states, mobile and PWA/native experiences.

### Central configurable Brand System
The versioned `platform_branding_registry` is the single source of truth. Authorised platform administrators change platform name, tagline, logos (dark/light wordmark and mark), favicon, PWA icon, social image, primary/accent/live/background/surface/text/muted colours, display/body fonts, support identity and host metadata through Admin. Updates are capability-gated, version-checked and audited; supported runtime changes propagate without rebuilding. Tenant profiles inherit DeGame unless explicitly overridden. Asset URLs must resolve before publishing; URL fields do not upload files. DNS/TLS and provider routing remain separate controls.

### Source status and release boundary
- Official SVG wordmark/mark/favicon/app-icon assets are mirrored in `public/brand/`.
- Web CSS, Tailwind, runtime BrandingProvider, Admin Brand Profiles, PWA manifest and manifest endpoint have source updates to align with the supplied identity.
- Expo/native palette defaults have been aligned to the same core palette.
- Runtime database configuration, capability-backed admin CRUD, all-surface visual QA, native runtime loading, production deployment and installed-PWA refresh are not certified by these source commits. Reconcile the existing branding capability migration and live registry before claiming production readiness. Do not apply DDL or deploy as part of this documentation decision.
- The supplied guide is marked Draft for Approval; founder approval is required before treating v1.0 as an immutable production standard.


## Founder brand package and source implementation — 2026-12-29

The founder supplied Brand Guidelines v1.0 (Draft for Approval), official logo pack, social-square pack and landscape/portrait intro videos with and without sound. New canonical docs: `docs/brand/DEGAME_BRAND_GUIDELINES_v1.0.md` and `docs/brand/BRAND_SYSTEM_IMPLEMENTATION.md`. Official SVG wordmark, mark, favicon and app-icon assets are now in `public/brand/`.

Source changes on main: `BrandingProvider` defaults and runtime tokens align with DeGame; legacy DeGameTV/default red/Inter values normalize to DeGame/gold/Poppins; Admin Brand Profiles exposes light/dark wordmark and mark, live/muted/text colours, social image and display/body fonts; legacy Branding settings route points to Brand Profiles; web/Tailwind and Expo/native palettes use the new core colours; static and generated PWA manifests use DeGame identity and supplied icon. Public footer uses the approved tagline.

**Not certified:** No production registry update, migration, Edge Function deployment, asset storage upload, all-route logo audit, runtime admin CRUD, build, native QA or deployment was performed in this source pass. The earlier audit's DEG-BRAND-002 proposal must be reconciled to current live migration history before any production DDL. The source BrandProfiles UI accepts asset URLs/paths; it does not upload binary files. The supplied brand guide remains Draft for Approval.


## 2026-12-29 read-only revalidation

The founder approved adoption of the supplied DeGame Brand Guidelines v1.0 and requested platform-wide implementation. Read-only checks against the connected production Supabase project confirmed:

- `platform_branding_registry` includes its UUID column.
- Platform capabilities schema is present.
- `create_platform_branding`, `update_platform_branding` and `delete_platform_branding` RPCs are present.
- `admin-platform-branding` Edge Function is ACTIVE and JWT verification is enabled.
- Public `platform.default` remains version 2 with legacy `DeGameTV` name, `Your cinema. Your premiere.` tagline, `/brand/degametv-lockup.svg` logo path and `#ed1c18` primary colour.

Source changes now normalize the legacy tagline in the runtime branding provider and dynamic PWA manifest, and Admin Brand Profiles previews dark/light surfaces before save. The production registry has not been written: activation must happen through the authenticated, version-checked Admin workflow with an audit reason. No direct SQL update, DDL, payment/provider change or deployment was performed. Full rendered-surface QA and product-facing Channel→Page sweep remain OPEN. Do not interpret the presence of the registry/RPCs or the source changes as production brand activation.
