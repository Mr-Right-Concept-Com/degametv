# DeGame Creation Flow — Unified UX and E2E Control

**Authority:** Product flow control for the 17-screen experience and Elorae capability reconciliation.  
**Canonical implementation:** `/studio/create` → `StudioCreate` → `StudioSubmit`.  
**Identity:** DeGame Supabase Auth; creator authorization and server-side policy remain authoritative.

## Product decision

Creators should experience one creation workspace, not separate product silos for films, series, short-form, events and live broadcasting. The single Create destination offers two intent tabs:

- **Create content** — film, series, episode, short, trailer, music video, podcast/video podcast, gaming, sports, education, VOD, recorded event and replay formats where the canonical content schema supports them.
- **Go live** — broadcast, concert, conference, talk, gaming, watch party, sports, worship/community and other live-event formats.

The two modes share the same workspace shell, identity, draft ownership, metadata validation, media pipeline, rights declaration, release planning and final confirmation. Mode selection is represented in the URL so links, refresh and browser history retain intent. It must not create duplicate routes, duplicate creator identities, separate media libraries or parallel publication services.

## Canonical end-to-end creation journey

1. **Choose intent** — content or live event. Preserve the chosen mode on refresh and browser back/forward.
2. **Describe** — title, format, synopsis/event description, genre/category and format-specific metadata. Hide irrelevant fields instead of presenting one overwhelming universal form.
3. **Prepare assets** — poster/artwork, trailer and master media. Uploads use the resumable multipart pipeline; quarantine, scanning, transcoding and READY are distinct states. Never label an upload published or playable until processing confirms it.
4. **Declare rights** — rights holder, ownership type, territory, exclusivity, distribution scope and attestation. Rights failure leaves the production in draft and must not be bypassed by the UI.
5. **Plan release/access** — on-demand, premiere or live; event date/time/timezone, free or ticketed access, base-currency price, replay policy and event visibility. Server-side validation is authoritative.
6. **Save draft or publish** — draft is the safe default. Publishing requires verified identity, valid rights, required assets and pricing/access contracts. Idempotent retries must not create duplicate productions or screenings.
7. **Provision live delivery** — only after a live event exists, request a configured encoder capability. Display ingest URL/key only after provider confirmation; never expose them in ordinary browser data, logs or analytics. Simulcast is separately gated by connected destinations and a healthy relay provider.
8. **Manage after creation** — one production record links to its screening/event, media jobs, ticket/pass entitlements, analytics and existing wallet/ledger. The creator returns to My Content, My Screenings or Live Control Room without losing context.

## Cross-capability reconciliation

| Concern | One canonical source | UX rule |
|---|---|---|
| User identity | Supabase Auth | External platform OAuth only connects a destination; it never creates a DeGame identity. |
| Creator/Page identity | Existing Pages, creator membership and authorization contracts | Do not invent a second creator profile or organization membership model. |
| Content and events | Canonical content, submission and screening lifecycle | A film premiere and a live event share release planning but keep their distinct lifecycle and entitlement semantics. |
| Media | Existing multipart ingest, quarantine, scan, transcode and storage contracts | Reuse one media library and job state; no fake clip, thumbnail or playback success. |
| Rights | Existing rights declaration and server-side recording contract | Rights is a required gate, not an optional decorative form section. |
| Access and money | Existing checkout, entitlement, wallet and ledger | Ticket, replay, gift and settlement state must derive from verified server events; never create a parallel wallet. |
| Live delivery | Existing live session, encoder provider and relay capability | DeGame Live works independently; third-party simulcast is optional and provider-confirmed. |
| Notifications | Existing notification/outbox and push delivery | Creation, review, publication, processing and event lifecycle emit through the same notification identity/preferences. |
| Analytics | Existing server-derived event/content/ledger records | Never infer viewers, revenue or conversion from client-side counters. |

## Elorae extraction decisions

Elorae's strongest patterns are retained as capability intent, not copied as a second architecture:

- Stream discovery → canonical live and cinema discovery.
- Stream playback → entitlement-authorized DeGame playback.
- Chat, polls, reactions and moderation → the existing screening community and moderation contracts.
- Creator spaces and follows → canonical Pages, Page memberships and follows.
- Communities → Page identity for durable communities; event-room community for a screening.
- Multistream → Admin-configured destination adapters plus a separately configured relay provider.
- Notifications → existing notification/outbox system.
- Studio analytics → existing server-derived analytics and financial ledger.
- Clips → intentionally gated until source-time/DVR, media extraction, rights, processing and publication are real end to end.
- AI generation → provider-neutral, verified provider output only; no random metadata, fabricated metrics, stock filler or hardcoded model/gateway.
- Tips, marketplace and fractional/revenue-share economy → no import until payment verification, immutable ledger, ownership, licensing and legal review are complete.

## 17-screen acceptance controls

Each screen must pass the original M01–M10/D01–D07 reference reconciliation and all applicable checks:

- T1: source/type/lint/static contract.
- T2: production build and route/SSR smoke.
- T3: visual reference, responsive layout, accessibility and interaction states.
- T4: functional journeys using canonical services, including failure/retry/empty/loading states.
- T5: authenticated role journeys and authorization denials.
- PG: read-only database evidence for the canonical tables, RLS, grants and RPC contracts.

A route returning HTTP 200 is only route smoke, not screen completion. A test skipped because a dedicated approved test identity, provider registration, relay, media fixture or external approval is absent remains **NOT RUN / BLOCKED**, never PASS. The duplicated M06/M07 live-room references remain one canonical live-room implementation.

## Current operational blockers

- Dedicated approved creator/viewer/admin E2E identities and non-destructive fixtures must be supplied through CI secrets; never use customer credentials or mutate live customer records.
- The live-destination OAuth migration remains committed only pending explicit authorization and migration-ledger reconciliation.
- KICK/Twitch OAuth app registrations and a real relay provider are not configured; other platforms require their own approved API access.
- Actual clip extraction/processing and full authenticated Elorae capability regression remain open.
- Public LIVE remains NO-GO; Paystack remains disabled. No production schema, migration, provider secret, payment, broadcast or deployment mutation is authorized by this document.

## Required evidence

Attach GitHub Actions run IDs and artifacts for lint, typecheck, contract tests, production build, Worker SSR, route smoke, Playwright 17-screen matrix, authenticated creation flow, media processing, live-room chat/poll/moderation, notifications and role-denial journeys. Record skipped tests and missing external dependencies explicitly. Re-run after each relevant source change.
