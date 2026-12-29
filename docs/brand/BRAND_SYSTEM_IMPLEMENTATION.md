# DeGame Central Brand System — Implementation Contract

**Date:** 2026-12-29  
**Status:** Source integration in progress; production runtime configuration and release verification remain separate gates.

## Product requirement

Every public and authenticated DeGame surface must consume the same runtime brand profile. Components must not independently invent logos, colours, typography, product names or brand copy. DeGame is the default platform identity; tenant/organisation brand profiles are controlled overrides, not separate product brands.

## Runtime profile contract

The canonical profile key is `platform.default`. The versioned `platform_branding_registry` remains the source of truth, with public profile selection by configured host and fallback to `platform.default`.

Supported config fields:
- Identity: `platformName`, `tagline`, `supportEmail`.
- Logo assets: `logoUrl`, `logoLightUrl`, `markUrl`, `markLightUrl`, `faviconUrl`, `pwaIconUrl`, `socialImageUrl`.
- Palette: `primaryColor`, `secondaryColor`, `accentColor`, `backgroundColor`, `textColor`, `mutedColor`, `liveColor`.
- Typography: `fontFamily` (legacy compatibility), `fontDisplayFamily`, `fontBodyFamily`.
- Host metadata: `customDomain`, `controlDomain`, `releaseDomain`.

Defaults follow Brand Guidelines v1.0: DeGame; “Entertainment Without Boundaries.”; #080808; #171717; #FFFFFF; #A1A1AA; #FFB400; #ED1C18; Poppins. Gold is the primary action/highlight colour. Red is reserved for LIVE state and the supplied logo-dot outline.

## Admin change workflow

1. An authorised platform administrator opens Admin → Settings → Branding / Brand Profiles.
2. Select `platform.default` or an authorised tenant profile.
3. Change supported identity, logo URL, colour, font or domain metadata fields.
4. Supply a meaningful audit reason and save against the loaded version.
5. The server verifies authentication, platform capability, version and domain uniqueness; it writes through the audited RPC.
6. Connected web clients refresh from the public registry. The PWA manifest is generated from the selected runtime profile. No frontend rebuild is required for supported changes.

The current UI accepts approved asset URLs/same-origin paths. Asset hosting/storage and URL availability must be verified before publishing. A URL field does not itself upload a file. DNS, TLS, provider and deployment configuration are separate operations.

## Non-negotiable visual rules

- Use the supplied logo assets without redrawing, stretching, recolouring or effects.
- Use wordmark on headers and mark for compact/icon surfaces; do not place both together.
- Keep dark surfaces as default. Use light logo assets only on light surfaces.
- Do not use Marquee Gold for text on white.
- Do not use Live Red as a general primary/action colour.
- Keep brand architecture divisions as DeGame + one word; no separate division logos.
- Poppins is the recommended display/body family. The custom wordmark is not typed in Poppins.

## Required coverage

Web public shell, authenticated shell, auth, onboarding, Page profiles, Creator Studio, Live, Events, scheduled countdown surfaces, Cinema, Discover, search, tickets/checkout, My Seats, wallet, Inbox/messages, community, Admin/Admin Vault, email/transactional notifications, errors/empty/loading states, SEO/Open Graph, PWA, and Expo/native surfaces.

## Acceptance

- All primary actions use Marquee Gold with a readable dark foreground.
- Live state is the only product use of Live Red (apart from supplied logo dot outline).
- All shell logo placements use supplied official assets.
- Platform name, tagline, palette, logos, favicon, PWA icon and fonts load from the active profile.
- Admin updates are permission-gated, version-checked and audited.
- Changing profile values updates connected clients without a rebuild.
- PWA manifest uses the selected profile; installed-app refresh behavior is tested on supported devices.
- Tenant profiles do not gain platform-wide privileges.
- Cross-surface screenshot/accessibility review confirms consistency and contrast.
- No branding update changes identity, payment, ticketing, content rights, hosting or provider routing.
- No production database migration or deployment is implied by a source/docs commit.

## Known release gates

The existing 2026-12-15 branding audit states that the UUID/capability SQL proposal was not applied and the new Edge Function was not deployed at audit time. Reconfirm current live state before claiming admin profile CRUD is production-ready. Do not apply historical SQL proposals or modify live registry data without an approved migration/reconciliation and explicit release authority.

## Source assets

The supplied logo pack and social-square pack are the master source packages. Runtime SVG assets are mirrored under `public/brand/`. The uploaded landscape and portrait logo intros (with and without sound) remain approved creative source material; they should be wired into campaign/video workflows only where explicitly needed, not auto-played throughout the product.


## Founder adoption and live-state revalidation — 2026-12-29

The founder has approved adoption of Brand Guidelines v1.0 for the DeGame platform. The uploaded PDF's original Draft for Approval label is preserved as source provenance; the founder's explicit instruction is the implementation approval.

### Read-only live registry check
The connected DeGame Supabase project was checked read-only. The public `platform.default` record remains at version 2 with legacy values: platform name `DeGameTV`, tagline `Your cinema. Your premiere.`, logo path `/brand/degametv-lockup.svg`, and primary colour `#ed1c18`. The branding registry UUID column, platform capability tables and create/update/delete RPCs are present. The `admin-platform-branding` Edge Function is ACTIVE with JWT verification enabled. This confirms the admin write architecture is deployed, but it does not mean the default brand record has been updated.

### Source corrections committed
- Runtime `BrandingProvider` normalizes the known legacy tagline to “Entertainment Without Boundaries.” in addition to the legacy platform name, red primary colour and retired logo path.
- Dynamic PWA manifest applies the same legacy-tagline fallback, preventing an old registry value from leaking into installed-app metadata.
- Admin Brand Profiles normalizes the legacy tagline when opening the default record and now provides dark- and light-surface previews before saving.
- Brand changes remain version-checked, capability-gated and audited through the authenticated Admin function. Asset fields accept approved same-origin paths or HTTPS URLs; they do not upload binary files.

### Remaining activation and verification
1. An authorised platform administrator must open Admin → Settings → Brand Profiles, select `platform.default` (currently version 2), review the preview and save the approved identity with an audit reason. This is the correct audited write path; do not bypass it with direct SQL.
2. Verify that the public registry returns the updated values and that the live web shell, auth, metadata, footer, PWA manifest and email templates render the new identity.
3. Complete a repository-wide visual/string sweep for old brand assets and product-facing “Channel” wording; retain technical legacy identifiers only where compatibility requires them.
4. Complete responsive desktop/mobile and accessibility review. Test installed PWA refresh behaviour separately.
5. Verify runtime update propagation and admin authorization using the existing test suite and exact source commit. No deployment was performed in this documentation/source pass.

**Current status:** Source branding and admin controls are present and the backend capability architecture is live. Runtime source now safely normalizes legacy display values. The canonical production registry row is still legacy data and has not yet been saved through the authenticated Admin workflow; full platform-wide visual conformance and production activation are therefore NOT VERIFIED.


### Supplied asset packs and use
- The runtime `public/brand/` directory contains the approved dark/light wordmarks, dark/light marks, app icon and favicon. The remaining official monochrome and solid-dot SVG variants from the supplied logo pack have now been added without redraw, along with the full-bleed app-icon-square SVG for maskable PWA use.
- The supplied raster PNG logo/icon variants remain the source artwork for print, app-store and other raster-specific outputs. The 1080px and 2000px social-square pack is reserved for DeGame-owned social profiles/posts and approved campaign templates. The source pack has not yet been mirrored into the repository/app bundle; until it is hosted in an approved asset location and selected in Brand Profiles, runtime social metadata falls back to the square app icon.
- The four supplied logo-intro videos (16:9 and 9:16, each with/without sound) are official DeGame promotional assets. Use them for DeGame-owned promos and creator-marketing templates where explicitly selected; do not automatically prepend DeGame branding to independent creator uploads or broadcasts.
- Watermarks follow the guide: use the mark only, at low opacity in a corner. Any creator-facing watermark treatment must remain opt-in and must not imply DeGame owns the creator's content.

### Updating brand assets later
Admin → Settings → Brand Profiles is the supported runtime configuration surface. An authorised administrator can change the wordmark/mark, colors, typography, tagline, PWA and social image URLs for a versioned profile. Save with an audit reason; the update path is authenticated, capability-gated and version-checked. The current editor accepts approved same-origin asset paths or HTTPS URLs; direct binary upload from the Admin form is not implemented. Until an approved asset-upload workflow is added, upload/host the new asset through an approved asset location first, then paste its URL/path into the profile. Do not create a new storage bucket or bypass the audited branding function without explicit approval.


### Transactional email branding
Transactional email has a separate `email_brand_themes` configuration in Admin → Email Settings. Renderer fallback colors and typography, auth-email fallback styling, sender display-name defaults, and the Admin theme preview now align with DeGame's dark/charcoal/gold/white identity. Existing email theme rows are not assumed to be updated by the platform Brand Profiles record. An authorised administrator must review and save the default email theme in Email Settings, including its absolute logo URL, header/footer HTML, colors and Poppins font, then send controlled test emails for signup/verification, password reset, ticket receipts/reminders and creator onboarding. The production email-theme row was not changed or verified in this pass; no email was sent and outbound sending gates remain unchanged.
