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
