# DeGame Brand Guidelines v1.0

**Status:** Founder-approved for DeGame platform adoption on 2026-12-29. The supplied PDF itself retains its original “Draft for Approval” label; the founder's explicit instruction to use it as the platform identity authorises this adoption.  
**Source:** Uploaded `degame-brand-guidelines.pdf`, Version 1.0.  
**Brand line:** **Entertainment Without Boundaries.**  
**Product name:** **DeGame** (written as `degame` in the supplied wordmark; domain `degame.tv`).

## 1. Brand essence

DeGame connects content creators, audiences, broadcasters, entertainers, publishers, brands and entertainment businesses in one ecosystem. Its category is **Content & Entertainment Platform**, not a filmmakers' platform.

The brand promise is: **Create. Share. Discover. Experience. Earn.**

The platform carries video and short-form content, film and cinema, live, music, education, entertainment, events, sports, podcasts and community.

The experience should feel as cinematic as a movie premiere, as intuitive as a modern technology platform, as exciting as a live entertainment event, and as accessible as a global entertainment destination with African roots and international appeal.

Personality: confident, cinematic, innovative, welcoming, international, creator-friendly and premium without being intimidating.

## 2. Voice and language

Use plain, warm and confident language. Prefer short sentences and avoid jargon. The following are proposed expressions from the supplied guide, not an exhaustive or immutable copy standard:

| Surface | Expression |
| --- | --- |
| Homepage | Entertainment without boundaries. |
| Creator onboarding | Your creativity deserves a bigger stage. |
| Live broadcasting | Your audience. Your moment. Live. |
| Cinema | Every premiere deserves an audience. |
| Discovery | Find what moves you. |
| Creator Studio | Create. Publish. Earn. |
| Community | Entertainment brings us together. |
| Errors | That did not work. Here is what to try next. |

## 3. Logo system

One name, two logo assets. The secondary mark is the `de` lifted out of the wordmark unchanged: two rings sharing one stem. The dot is the only colour element. It is category-neutral by design.

- **Primary:** supplied wordmark, on dark or light surfaces as appropriate.
- **Secondary:** supplied `de` mark for avatars, app icon, loading and watermark.
- Use supplied SVG/PNG assets unchanged. Never retype the name or redraw any letter.
- Never stretch, squash, rotate, crop, recolour or add shadows/effects to the logo.
- Never place the wordmark on busy imagery, on gold, or beside the mark.
- Do not place it against an edge; preserve clear space.
- Wordmark minimum: 96 px / 24 mm print. Mark minimum: 24 px / 6 mm print. Favicon minimum: 16 px using the solid-dot version.
- Clear space: half the outer diameter of the `d` ring on every side.
- At large sizes (mark 48 px+, wordmark 160 px+, print), the dot is Marquee Gold with a Live Red outline. At small sizes it is solid Marquee Gold with no outline. One-colour reproduction uses the ink colour for the dot.

## 4. Colour system

| Token | Hex | Use |
| --- | --- | --- |
| Midnight Black | `#080808` | Main background |
| Charcoal | `#171717` | Cards and surfaces |
| Pure White | `#FFFFFF` | Primary text on dark |
| Soft Grey | `#A1A1AA` | Secondary text |
| Marquee Gold | `#FFB400` | Brand dot, primary actions, highlights |
| Live Red | `#ED1C18` | LIVE state, live dot outline, recording states only |

Proportion target: Midnight 60 · Charcoal 20 · White 15 · Grey 3 · Gold 2. Red appears only for LIVE states and the logo dot outline.

Marquee Gold on black has strong contrast (about 11:1). On white it is below 2:1, so never use gold for text on light backgrounds; use black text and reserve gold for shapes. Live Red is not a general brand fill or primary action colour.

## 5. Typography

Poppins is the recommended typeface (SIL Open Font License), in Light, Regular, Medium and Bold. The custom wordmark is never recreated in Poppins.

| Role | Style | Reference size / line |
| --- | --- | --- |
| Display | Poppins Medium | 40 / 46 |
| Heading | Poppins Medium | 24 / 30 |
| Body | Poppins Regular | 14 / 22 |
| Caption | Poppins Regular | 11 / 16 |

## 6. Logo placement and motion

| Surface | Asset | Rule |
| --- | --- | --- |
| Website/app headers | Wordmark | Dark by default; light version on light surfaces |
| Loading, splash, empty states | Mark | Dot is the only colour and only moving element |
| Favicon, tabs, PWA icon | Mark / supplied icon | Rounded black tile; solid dot at small sizes |
| Avatars and social | Mark or wordmark | Square, centred, full clear space |
| Video intros and watermark | Mark | Solid dot; low-opacity corner watermark |
| Print and packaging | Wordmark | Plain light or black face; single-ink allowed |

The wordmark and mark should never be shown together in the same lockup because they repeat the same `de`.

Only the dot moves after the logo has drawn on; letter shapes never change:
- Idle: still.
- Live: red outline pulses softly, approximately every 1.5 seconds.
- Loading: dot travels once around the `d` ring, then settles.
- Success: dot grows briefly, then returns to size.
- Finance, legal and enterprise: dot stays still.

The supplied logo intro is approximately seven seconds in the uploaded landscape and portrait versions. Use the supplied videos as approved motion source assets; do not redraw the logo animation.

## 7. Brand architecture

One ecosystem. Division names use **DeGame + one word**, set in Poppins Medium. Divisions do not receive separate logos; use the DeGame mark only where an icon is needed.

- DeGame — parent platform.
- DeGame Live — live broadcasting and streaming.
- DeGame Cinema — movies, films and premieres.
- DeGame Studio — content creation and publishing.
- DeGame Discover — content discovery.
- DeGame Community — audience and creator communities.
- DeGame Events — events, premieres and ticketing.
- DeGame Business — organisations, brands and commercial accounts.

## 8. Central programmable Brand System

Branding must run through the entire platform, not just the homepage. A central, versioned Brand System is the single source of truth. No logo, colour or font should be hardcoded into individual UI components. An authorised administrator must be able to change supported settings from Admin without rebuilding the frontend. Branding must remain independent of hosting and infrastructure providers.

The system should centrally control:
- Wordmark (dark/light), mark, favicon, PWA icon and social image.
- Platform name and tagline.
- Primary/action, accent, live-state, background, surface, text and muted colours.
- Display and body typography.
- Hero/page background.
- Email and notification identity.
- PWA name, theme colour and icons.
- Tenant/organisation overrides, which inherit DeGame unless explicitly configured.

The runtime registry is versioned and audited. Changes use optimistic version checks, capability-based authorisation and an audit reason. Public clients refresh from the active profile; no frontend rebuild is required for supported registry changes. Domain display configuration is not proof of DNS ownership, TLS issuance or canonical-origin control.

## 9. Surfaces that must carry the brand

Homepage; navigation and sidebars; authentication; onboarding; viewer and creator dashboards; Creator Studio; live broadcasting; cinema catalogue and content pages; ticketing and checkout; wallet; notifications; messaging; community; search and discovery; Admin and Admin Vault; email templates; error pages; loading screens; empty states; mobile and PWA.

## 10. Asset governance and release checks

Use supplied assets exactly. Before public launch:
- Run trademark and visual-similarity searches for the `de` mark, wordmark and DeGame name in key markets.
- Match colours on printed proofs and verify the Poppins licence in production.
- Test favicon and app icon on real devices at minimum size.
- Check the brand across desktop and mobile.
- Keep supplied master assets locked; changes should be versioned and reviewed.

The supplied guideline labels this version **Draft for Approval**. It becomes the locked production standard only after founder approval.

## Founder adoption and product-language alignment — 2026-12-29

The founder has directed that this identity brand the entire DeGame platform. Apply the brand consistently across all public and authenticated surfaces, not only marketing or the homepage. The product-facing term is **Page** (never Channel in navigation, UI, onboarding, marketing or product documentation). Page categories adapt one universal Page system; content formats remain unified metadata and contextual collections, not separate products. Any scheduled activity may show a countdown. A ticketed Event becomes a live destination when its authorised organiser starts the stream, and a valid live ticket grants entry through server-verified entitlement.

This product-language alignment does not alter the supplied logo geometry, palette, typography or division naming rules.
