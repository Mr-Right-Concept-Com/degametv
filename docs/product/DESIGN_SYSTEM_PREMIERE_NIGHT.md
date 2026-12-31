# DeGame Design System — The Premiere Night

**Product:** DeGame  
**Domain:** `degame.tv`  
**Design baseline:** Founder-approved 2026-12-15  
**Status:** Target design specification; current UI conformance not yet audited.

## 1. Experience promise

Netflix feels like a library, Twitch like a gaming arcade, and Spixie like a ticket page. DeGame should feel like an event happening right now—and the viewer has a seat.

Every important surface answers:
1. What's on?
2. Is it live, coming soon, on sale or available to rewatch?
3. How do I get in?

The design must make time, access and anticipation visible. Posters alone are insufficient; lifecycle state and the next action are core interface elements.

## 2. Chosen art direction

**Afro-modern cinematic premium** is the approved direction:
- Cinematic premium is the foundation: deep charcoal, elegant display typography, atmosphere, restraint and gold for premium moments.
- Afro-modern is the distinctive identity layer: confident warmth, expressive art direction, culturally aware visual storytelling and bold creator artwork without limiting the global content palette.
- Electric-live is the energy layer: restrained neon/energy cues for active streams, realtime activity and creator interactions.

Hierarchy: **Cinematic first → Afro-modern identity second → Electric-live energy third.**

Avoid generic streaming-dashboard aesthetics, excessive neon, noisy gradients, casino-like reward effects and imitation of another platform's branded interface.

## 3. Five design principles

### 3.1 Time is the main interface
Every relevant content card/page communicates a live state:
- LIVE NOW.
- Starts in 2h 14m (example formatting only; calculate actual time).
- ON SALE.
- PREMIERE.
- REPLAY UNTIL Fri (actual date/time and timezone).
- AVAILABLE TO WATCH.
- ENDED.
- CANCELLED / POSTPONED where applicable.

Countdowns derive from authoritative timestamps and viewer locale/timezone. Never hardcode countdown values or show stale states. Use accessible text alongside animation and colour.

### 3.2 One ticket, everywhere
A pass is a tangible digital object:
- Stylised ticket card.
- QR code or secure entry token.
- Event/title and ticket tier.
- Validity window and remaining time.
- Status and Enter action.
- Device/territory restrictions where useful.

Email, My Seats, event page and mobile clients render the same canonical ticket data. The QR is not itself the sole authorisation source.

### 3.3 Almost no-friction entry
Never require account registration before eligible guest checkout. Flow: Email → ticket selection → payment → confirmed pass → enter or add to calendar. Offer account creation/claim after purchase or entry. Preserve strong verification and security; frictionless must not mean unauthorised.

### 3.4 Creator brand leads; DeGame frames
Title/event pages can use approved creator key art and theme tokens within consistent DeGame navigation, checkout, accessibility, safety, legal and ticket components. Customisation cannot obscure trust, refund, access or platform identity requirements.

### 3.5 Dark cinema base, warm accents
Use deep charcoal cinema surfaces, one primary brand accent configured by Admin, red for LIVE, gold for paid/premiere/member moments, display type for titles and clean sans-serif for interface. Motion should be subtle and purposeful: lights dimming on entry and a tasteful ticket-tear effect on purchase.


### 3.6 Universal scheduling and Event-to-Live

Countdown is a general capability for any item with a scheduled start time, not an Events-only feature. Scheduled livestreams, content releases, premieres, screenings, podcasts, broadcasts and formal Events may all display a countdown while retaining their own content/domain type. Use canonical timestamps, explicit timezone labels, DST-safe calculations and server-authoritative lifecycle state.

For ticketed Events, the Event page evolves from announcement and countdown to ticket sale, event-day readiness and then the live viewing destination when the authorised creator/organiser actually starts broadcasting. Reaching the scheduled time alone does not make an Event Live. Holders of tickets whose offer explicitly includes live access enter with that same ticket, validated server-side against settlement, ticket status, session association and refund/revocation state. Replay/VOD access is separately evaluated unless the ticket explicitly bundles it. Preserve no-stream, late-start, postponement, cancellation, reconnect and replay-processing states.

## 4. Design tokens and governance

The following are semantic tokens, not fixed hardcoded brand values:
- `surface.canvas`, `surface.panel`, `surface.elevated`.
- `text.primary`, `text.secondary`, `text.muted`.
- `brand.primary` — runtime-configurable in Admin.
- `state.live` — red semantic state.
- `state.premium` — gold semantic state.
- `state.upcoming`, `state.available`, `state.expired`, `state.error`, `state.warning`.
- `border.subtle`, `focus.ring`, `overlay.scrim`.
- Typography tokens for display, heading, body, label and numeric/countdown.
- Spacing, radius, elevation, motion-duration and responsive-breakpoint tokens.

Admin can configure the primary brand accent and approved theme presets. Live/premium/error semantics must retain accessible contrast and meaning; Admin cannot configure away essential safety/status distinctions. No hardcoded brand accent in components. Creator themes are scoped to title/Page surfaces and cannot override platform trust/safety semantics.

## 5. Typography, artwork and motion

- Display type for cinematic titles and event names.
- Clean, highly legible sans-serif for controls, labels, metadata and body copy.
- Countdown numerals should be clear and stable; avoid layout jitter.
- Strong artwork hierarchy with responsive crops and safe areas.
- Respect creator artwork rights and image focal points.
- Motion is short, purposeful and interruptible.
- Entry transition may dim the surrounding lights subtly.
- Purchase success may use a ticket-tear animation; provide reduced-motion alternative.
- LIVE pulse must not flash rapidly or create accessibility hazards.
- Respect `prefers-reduced-motion`; provide static equivalents and avoid autoplay audio.

## 6. Public Home — “Tonight on DeGame”

1. **Adaptive panoramic hero:** rotates/changes between live now and the biggest upcoming premiere based on real platform state and Admin curation. CTA: Watch Now, Get Ticket, Notify Me or Enter.
2. **Live Now rail:** previews, verified viewer counts and restrained red LIVE pulse.
3. **Premieres this week:** horizontal schedule grouped by day. Signature DeGame calendar strip with timezone-aware dates and clear ticket state.
4. **Discovery rails:** Films, Series, Events & Concerts, Sports, Replays, Free to Watch.
5. **Because you follow…:** personalised for signed-in viewers only where preference/consent and data are available.
6. **Promoted creators/Fan Blast:** visibly labelled placements.
7. Empty and quiet-period states still provide scheduled content, curated collections and discovery. Never invent a live stream, countdown or viewer count.

Homepage focus is an **automatically adaptive mix**, not a permanently Live-first or Premiere-first layout.

## 7. Title/event microsite

- Creator-led key art, approved colours and trailer/preview.
- Consistent DeGame frame and trust controls.
- Sticky ticket/action bar follows lifecycle: Notify Me → Buy Ticket → Enter Live → Watch Replay → Ended / Get notified of re-release.
- Tabs: About, Cast & Crew, Schedule (where relevant), Creator, Reviews and Clips after release.
- Trust row: viewing window, device/concurrent-view limit, refund policy, territory availability and age/access guidance.
- Clear schedule timezone, ticket availability, pricing currency and purchase conditions.
- Share and QR actions.

## 8. Checkout sheet

A contextual sheet/drawer on desktop and accessible full-screen or bottom sheet on mobile:
1. Email.
2. Quantity/tier.
3. Currency and payment method availability.
4. Payment.
5. Success ticket.

The user sees the charged currency and total before confirming. Do not use client-side pricing as financial truth. On success show ticket-tear animation (or reduced-motion equivalent), ticket card and Enter Now / Add to Calendar. Same pass is emailed. Loading, pending, failure, retry and email-delivery-failure states must be designed.

## 9. Live room — “The Screening Room”

Desktop: primary video on the left; contextual right panel switches between Chat, Polls, Gifts and Info. Mobile: full-screen player with swipe-up panel, accessible buttons and clear ticket/access state.

Pre-show lobby: countdown, allowed early chat, sponsor slot and event details. During live: restrained overlays, reactions and gifts. Post-live: actual replay-until time, creator follow and next-event recommendations.

Do not overwhelm the stream with notifications, gifts or sponsor motion. Provide user controls for reduced motion, chat visibility and optional overlay suppression.

## 10. Page experience

A Page is DeGame's universal public destination for an individual Creator, public figure, company/studio, event organiser, church/NGO, school or other approved category. One Page system adapts its presentation, fields, permissions, capabilities and verification requirements to its category; do not create separate Page products.

The Page shell uses the supplied DeGame frame and the Page owner's approved artwork: banner, avatar/mark, identity and category, follow/join actions where enabled, verification and team context, and lifecycle-aware content/event cards.

Core sections are capability- and content-aware rather than a mandatory fixed tab set:
- Home.
- Videos (where published content exists).
- Live (where live capability/content exists).
- Events (where scheduled events exist).
- About.

Shorts, clips, podcasts, films/series, episodes, replays, collections, premieres and screenings are contextual filters/collections or content metadata. They appear when relevant; they are not separate products or compulsory Page tabs. A Page with no Live capability must not display an empty Live tab; a Page without Events must not display a dead Events tab.

The same account manages its personal identity, Creator capability and authorised Pages through the profile/Page switcher and Studio. Page identity and organisation permissions remain distinct from the person's canonical account.

## 11. One authenticated app shell / three modes

One sidebar on desktop and bottom navigation on mobile, with a mode switcher:
- Watching.
- Studio.
- Admin.

Show only authorised modes. Preserve shared identity, notification system, design tokens and core navigation. Mode changes should feel like changing workspace context, not leaving DeGame or opening an unrelated app.

### Watching — My Seats
Up Next countdown, ticket wallet grouped Live/Upcoming/Replay/Expired, Continue Watching, Following, Memberships, Coins/Wallet, Receipts/Refunds and Become a Creator.

### Studio — Control Room
Overview with today's reconciled earnings, live/upcoming events, tasks and quick stats. A large + Create button opens Go Live Now, Schedule Live Event, Film Premiere, Series/Episode, Clip and Post/Announcement. Guided form has left step list, central form and live page preview on desktop. Every field has hint/example. AI can draft synopsis, tags and price suggestions and accessibility checks, but creators review/confirm. Final readiness checklist precedes Publish. Success shows share link, QR and social sharing.

Go Live console: preview, health meters, destinations, chat moderation, scenes/overlays where supported, recording status and Go Live. Browser camera for beginners; secure OBS/vMix stream credentials for professionals.

Other Studio sections: Content Library with lifecycle timeline, Audience/CRM, Analytics, Earnings/Withdrawals, Promotions/Fan Blast, Team and Page Settings.

### Admin — Mission Control
Live platform pulse; streams, concurrent viewers and revenue based on verified metrics; provider health (payments, video, email, KYC/KYB) with green/amber/red and detail; alert queue; one Verification queue; AI pre-checks; approval policy switch; searchable God Mode entity table; controlled view/impersonation and audit history; Branding live preview; Modules; Providers test/live; Fees; Policies; Homepage curation.

Sensitive controls require permission, confirmation, audit and safe rollback. “God Mode” does not override security or financial invariants.

## 12. Responsive behaviour

### Viewer mobile-first
- Bottom navigation where useful.
- Full-screen player and swipe-up panel.
- Thumb-friendly ticket and checkout actions.
- Readable countdown and lifecycle badges.
- Offline/poor-network recovery and clear retry states.
- PWA installability and deep linking.

### Studio/Admin desktop-first
- Efficient information density, multi-column forms, preview panes and control surfaces.
- Responsive mobile fallback for essential tasks and account/security functions.
- Keyboard support and visible focus.
- No hover-only controls.

## 13. Accessibility and content safety
- WCAG-aligned contrast, semantic structure, labels, keyboard navigation and screen-reader announcements.
- Captions/subtitles and accessible media metadata where supported.
- Reduced motion and no flashing LIVE animation.
- Clear audio/video autoplay controls.
- Age, territory, content warnings and reporting controls.
- Do not rely on colour alone for lifecycle or health state.

## 14. Design QA acceptance
A design is not accepted solely because it looks polished. Verify:
- Every event/title card shows correct lifecycle and next action.
- Countdown uses server-authoritative time and viewer timezone.
- Ticket is consistent across email, dashboard, page and mobile.
- Guest checkout does not force registration.
- Creator themes cannot hide platform trust/access information.
- Live room works at desktop and mobile breakpoints.
- Watching/Studio/Admin modes share one shell and enforce entitlements.
- Studio preview reflects actual published-page configuration.
- Admin branding changes are runtime-configurable and do not require a code rebuild.
- Motion has reduced-motion alternatives.
- Loading, empty, error, pending, denied, expired and success states are covered.

## 15. Implementation note
This is a design target. Existing components and routes must be inventoried first. Reuse and refactor before creating parallel components. Do not infer current implementation from this document.

## 2026-12-19 — Founder confirmation: 17-screen implementation baseline

All 17 supplied M01–M10/D01–D07 references are required. M06/M07 are two confirmations of one canonical live-room screen, not duplicate implementations. Follow this system's semantic tokens: deep-charcoal/dark-cinema surfaces; Admin-configured `brand.primary` for primary actions; red for LIVE/critical state; restrained gold for premium/premiere/member moments. Do not hardcode a replacement primary palette. Preserve Afro-modern cinematic direction, accessibility, responsive compositions and creator-led artwork. This is target clarification, not visual-implementation evidence.

## Premium bento experience — Monzo-inspired clarity, DeGame identity
**Founder direction:** 2026-12-31. This evolves The Premiere Night; it does not replace it.

### Design objective
Combine the clarity, restraint, approachable confidence, crisp typography, hierarchy, whitespace and frictionless interaction quality associated with Monzo with a rich modular bento layout. Retain DeGame's Afro-modern cinematic premium art direction, event-led identity, time/access hierarchy and restrained live energy. Do not copy Monzo's layouts, assets, colours, icons or proprietary visual language.

### Bento composition rules
- Responsive grids of intentional cards/tiles with varied spans and clear purpose, data owner and action.
- Combine cinematic hero cards, status cards, editorial/media cards, live activity, schedules, creator cards, ticket/pass cards, charts and contextual action panels.
- Use rich media, meaningful iconography, restrained gradients/textures, deliberate whitespace and consistent elevation; avoid clutter and generic dashboard sameness.
- Shared card anatomy: optional eyebrow/status, title, concise support, primary metric/media, contextual action, and loading/empty/error states.
- Never hide key information behind hover-only interactions; support touch, keyboard and assistive technology.
- Use real data/states only. No fabricated metrics, fake avatars or placeholder charts.

### Typography, icons and rich content
Define a controlled scale for display, page title, section heading, body, metadata, labels and numeric data. Prefer concise labels and hierarchy over explanatory paragraphs. Use one coherent icon family with consistent stroke, optical size, semantic meaning and accessible labels; no emoji as core navigation icons. Rich text supports approved headings, links, lists, quotes, embeds and media blocks with sanitization and safe rendering.

### Apply across surfaces
- Public discovery: cinematic/editorial bento, real live/upcoming/available states and adaptive schedule.
- Viewer: watch/pass/follow activity, continue watching, notifications and account actions without dashboard clutter.
- Creator/Studio: live health, content pipeline, audience, schedule, earnings and next actions; metrics must be real and provenance-labelled.
- Admin: calm mission-control bento, operational alerts, queues, approvals, provider health and contextual CRUD tables.
- Mobile: reflow to single-column/compact grids; preserve task priority and bottom navigation; no forced horizontal bento scrolling for core actions.

### Acceptance
Shared tokens/components, visual regression snapshots, accessibility checks, no overflow at mandatory viewport widths, real content states, reduced-motion support, touch/keyboard parity and usability tests for public, viewer, creator and Admin journeys. Inspiration is not implementation evidence.
