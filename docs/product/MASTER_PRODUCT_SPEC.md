# DeGame — Master Product Specification

**Product:** DeGame  
**Primary domain:** `degame.tv`  
**Repository:** `Mr-Right-Concept-Com/degametv` (repository slug remains a technical identifier; it does not define the public brand).  
**Product experience:** **The Premiere Night**  
**Design direction:** Afro-modern cinematic premium, with restrained electric-live energy.  
**Document status:** Founder-approved product and experience baseline, 2026-12-15.  
**Implementation status:** NOT VERIFIED. This specification records target behavior and acceptance criteria; it does not claim that current code, database, providers or deployments already implement them.

## 1. Product definition

DeGame is a unified digital entertainment, virtual cinema, live-broadcasting, creator-economy and media-distribution platform. The primary web destination is `degame.tv`. The product name is **DeGame**, not “DeGame TV”; the `.tv` domain is a distribution address and must not be treated as part of the canonical product name.

DeGame combines:
- Cinema-style films, series, episodes, premieres, rentals and replays.
- Free and paid live broadcasts, events, concerts, sports and other entertainment.
- Creator and business Pages, storefronts and audience communities.
- Browser, professional encoder and mobile broadcasting.
- Ticketing, guest email access, memberships, gifts, tips and other creator monetisation.
- Creator/business onboarding, identity and business verification, payouts and analytics.
- White-label title/event microsites, custom domains and distribution.
- A unified viewer experience, Creator Studio and privileged Admin/Mission Control.
- Provider-independent infrastructure, governed by a configurable control plane.

DeGame must feel like an entertainment event happening now, where the viewer has a seat—not merely a static content catalogue, gaming arcade or ticket checkout page.

## 2. Mission, positioning and unique value

### Mission
Make digital entertainment feel like attending an occasion, while giving creators and businesses the infrastructure to publish, broadcast, monetise, distribute and grow an audience in one connected platform.

### DeGame's differentiators
1. **Premiere-to-live-to-replay commerce:** one lifecycle and entitlement system connects cinema premieres, live events, replay windows and VOD.
2. **Guest-first access:** email → payment → ticket/pass → entry, without mandatory registration before purchase.
3. **One visible ticket everywhere:** the same canonical pass is represented in email, viewer dashboard, event page and supported mobile clients.
4. **Creator-owned presentation:** each title/event can carry its own key art, brand colours and microsite identity within a consistent DeGame frame.
5. **Creator and business infrastructure:** identity/KYC/KYB, teams, content rights, audience, monetisation, settlement and analytics—not just streaming.
6. **Emerging-market-ready commerce:** local currency, Paystack, Flutterwave, Stripe and mobile-money adapters where configured, legally available and verified.
7. **Provider independence:** replaceable video, payment, identity, email, storage, CDN, analytics and other providers behind capability-based adapters and server-side secret management.
8. **Unified entertainment and creator economy:** cinema, live, Pages, clips, memberships, gifts, tips, paid access and distribution share consistent identity and domain contracts.
9. **Configurable platform operations:** branding, fees, policies, providers, homepage curation and feature modules are governed through Admin/Mission Control.
10. **Portability and ownership:** preserve customer content/data portability and avoid making the product's domain logic dependent on a single vendor.

### Positioning statement
**DeGame — The Premiere Night.** A destination where entertainment happens, creators build audiences and businesses, and everyone has a seat.

## 3. Product principles

- **Time is a primary interface.** Every relevant content object communicates its state and time: Live Now, Starts in…, On Sale, Replay Until…, Available to Watch or Ended.
- **One ticket, everywhere.** A canonical ticket/pass remains consistent across Pages.
- **Guest-first, account-optional checkout.** Do not force account creation before payment.
- **Creator brand leads; DeGame frames.** Microsites can be distinctive without fragmenting the platform.
- **One connected product.** Watching, Studio and Admin are modes in one application shell, not unrelated applications.
- **One source of truth per domain.** Reuse canonical catalogue, event, identity, ticket, payment, entitlement, wallet/ledger, notification, provider and lifecycle services.
- **Secure by default.** Server-side authorization, RLS/RBAC, protected playback, signed webhook verification, idempotency and auditability.
- **No fake functionality.** No fake payments, fabricated views/revenue, placeholder success, pretend provider connections or unconnected controls.
- **Evidence before claims.** Implemented, partially implemented, blocked, unverified and production-certified are distinct states.
- **Mobile-first viewing; desktop-first operations.** Viewers get a polished mobile experience; Studio and Admin optimise for desktop while remaining usable on mobile.

## 4. Audience and account modes

### Public visitor / guest viewer
Can discover public content, view title/event pages, purchase eligible passes using email, receive a secure access link, enter entitled screenings and optionally create/claim an account afterward. Guest access must not bypass payment, territory, age, device, expiry or content policy.

### Registered viewer
Can access My Seats, claim eligible guest purchases, follow Pages, continue watching, manage memberships, wallet/coins, receipts, refunds, notifications and profile.

### Creator
Creator is a progressive set of platform capabilities attached to the existing viewer identity, not a separate account or disconnected verification product. A viewer applies through one Become a Creator flow; identity/review checks are part of enabling the requested creator capabilities. Approved Creator capability enables applicable creation, publishing, live and event-organiser tools under policy. Affiliate and Partner are subsequent capability/qualification levels, not identities. Page KYB and company payout verification remain separate entity-level gates where a Page seeks ticket-selling or withdrawal capability.

### Business
Uses the same platform and Studio foundations with business verification, authorised representatives, business documents, business payout details, teams and appropriate business controls.

### Studio team member
Uses role-scoped access. Existing role concepts to reconcile include OWNER, ADMIN, PRODUCER, BROADCASTER, FINANCE_VIEWER and MODERATOR; exact role names and permission mappings must be verified against the live schema and existing implementation before changes.

### Platform administrator / operator
Uses Admin/Mission Control with explicit RBAC, step-up controls for sensitive actions, audit history and least privilege. God Mode is not an unrestricted security bypass.

## 5. Application information architecture

### Public navigation
- Home — “Tonight on DeGame”.
- Explore — unified discovery and search.
- Cinema — films, series, episodes and premieres.
- Live — live now and scheduled broadcasts.
- Pages — creator and business public identities/storefronts.
- Following — followed Pages and activity, personalised when signed in.
- Clips — short highlights and shareable moments.
- Search — cross-platform search.
- My Seats / account entry — optional sign-in and ticket access.

Public discovery and eligible guest purchase must work without login.

### Unified authenticated application shell
One persistent shell with a mode switcher:
- **Watching** — viewer dashboard and entertainment.
- **Studio** — creator/business workspace.
- **Admin** — Mission Control.

Only entitled modes are visible. Switching mode must not create a second identity, duplicate data system or disconnected visual product. Desktop uses a consistent sidebar; mobile uses an appropriate bottom tab/navigation pattern.

### Viewer dashboard — My Seats
- Up Next: next ticketed event with countdown and Enter action.
- My Passes: Live, Upcoming, Replay and Expired, with remaining validity window.
- Continue Watching.
- Following: who is live, upcoming and newly published.
- Memberships and perks.
- Coins and Wallet.
- Receipts, transactions and refunds.
- Notifications and account/profile controls.
- Persistent but non-blocking Become a Creator entry.

### Creator Studio — Control Room
- Overview.
- Create.
- Content Library.
- Live Control Room.
- Events and schedule.
- Pages/storefronts.
- Audience/CRM.
- Community and moderation.
- Clips/highlights.
- Monetisation.
- Wallet, earnings and withdrawals.
- Analytics.
- Promotions/Fan Blast.
- Team and roles.
- Distribution.
- Page and account settings.

### Admin — Mission Control
- Platform pulse and alert queue.
- Users, identities, creators and businesses.
- Verification and review queue.
- Content, rights and moderation.
- Live streams and video pipeline.
- Tickets, checkout, payments, wallet, ledger, settlement and payouts.
- Community and safety.
- Providers, credentials/configuration and health.
- Domains, microsites and release routing.
- Branding, modules and feature gates.
- Fees, pricing, policies and territory rules.
- Homepage rails, hero and promoted slots.
- AI configuration, analytics, notifications and audit logs.

## 6. Public experience and “The Premiere Night”

### Home — Tonight on DeGame
- Full-width panoramic hero that adaptively prioritises live now, a major upcoming premiere or a balanced mix based on actual schedule, curation and event state.
- Hero CTA changes with entitlement and lifecycle: Watch Now, Get Ticket, Notify Me or Enter.
- Live Now rail with previews, viewer counts where verified, and a red live indicator.
- “Premieres this week” horizontal timeline grouped by day; this is a signature DeGame component.
- Rails for Films, Series, Events & Concerts, Sports, Replays and Free to Watch.
- Promoted creators and Fan Blast placements, clearly labelled as promoted.
- “Because you follow…” for signed-in users, with appropriate consent and privacy controls.
- Empty, quiet-period and failed-data states that remain useful; never fabricate viewer counts or live events.

### Adaptive hero policy
The homepage is data-driven, not hard-coded:
- Major live moment: prioritise Live Now.
- Major premiere approaching: prioritise Coming Soon / Premiere countdown.
- Several important moments: balanced adaptive hero or curated sequence.
- Quiet period: catalogue, upcoming schedule, replays and creator discovery.
- Returning signed-in viewer: personalised recommendations and followed Pages.
Admin can curate and configure eligible placements. Automated ranking must respect safety, editorial controls, sponsorship disclosure and user preferences.

### Title/event microsite
A title/event has a dedicated public page and may support a custom domain such as `title.degame.tv` or an approved creator-owned domain. Proposed canonical route patterns include `/title/:slug`, `/event/:slug`, `/live/:slug` and `/@:handle`; these are target route concepts, not claims about current routes. Existing routes must be mapped and preserved through aliases/redirects during migration.

The page supports:
- Creator/title key art, artwork palette and approved brand customisation.
- Trailer/preview, muted loop where appropriate and user-controlled playback.
- Synopsis, details, categories, metadata, cast/crew and rights attribution.
- Multi-day schedule where relevant.
- Creator/Page details and follow action.
- Ticket tiers, availability, sale windows and access rules.
- Viewing window, territory availability, device/concurrent stream limits, age/content guidance and refund policy shown clearly before purchase.
- Post-release reviews, clips and community elements where enabled.
- Sticky lifecycle CTA: Notify Me → Buy Ticket → Enter Live → Watch Replay → Ended / Notify for Re-release.
- Share links, QR code and calendar actions.

### Checkout — contextual sheet
Checkout should remain in context where practical, using a responsive sheet/drawer or equivalent accessible flow:
1. Email.
2. Ticket quantity/tier and any permitted add-ons.
3. Currency determined from supported locale/region and payment availability; user can see and confirm the charged currency.
4. Available payment methods: configured Paystack, Flutterwave, Stripe and/or mobile money adapters.
5. Payment confirmation and ticket issuance.

Do not trust client prices, fees, discounts, currency conversions or entitlement parameters. Recalculate and validate server-side. Use idempotency and reconcile asynchronous payment status before issuing paid access. Do not expose provider secrets.

Success experience: tasteful ticket-tear animation, ticket details and an appropriate action: Enter Now if available/live, or Add to Calendar / View Event if upcoming. The canonical ticket is also sent by email. Email failure must not lose a confirmed purchase; retry and expose a safe retrieval route.

## 7. Ticket, checkout and entitlement contracts

### Canonical ticket
A ticket/pass is a persistent access credential/reference, not merely a QR image. It should include:
- Stable ticket identifier and event/content reference.
- Buyer/guest email association and optional account claim.
- Ticket tier/quantity relationship.
- Payment/fulfilment state.
- Valid-from and valid-until timestamps.
- Territory, age and policy constraints where applicable.
- Device/concurrent-view limits where applicable.
- Redemption/access state and audit history.
- QR code or secure entry token that does not expose sensitive data.

Email, dashboard, event page and mobile must render the same canonical ticket. Secure links must be scoped, revocable/rotatable where appropriate, rate-limited and resistant to enumeration and replay abuse.

### Guest and signed-in flows
- Guest: email → payment → confirmed ticket → secure email link → eligible watch access.
- Signed-in: purchase associates with the account and appears in My Seats.
- Guest claim: user verifies control of email and claims/links the ticket to an account without duplicating ticket or entitlement.
- Existing-account collision: do not silently merge identities; use verified account recovery/claim process.
- Email failure: preserve paid entitlement and offer safe resend/recovery.
- Refund/reversal: revoke or adjust access according to policy and ledger reconciliation; retain audit evidence.

### Entitlement enforcement
Every playback attempt must evaluate payment/entitlement status, title/event lifecycle, time window, territory, age policy, device/concurrency limits, ticket status, creator/platform restrictions and any suspension/revocation. UI visibility is not authorisation. Enforce on the server at playback-token issuance and relevant playback/session checks.

### Availability and lifecycle automation
Target lifecycle: Draft → Scheduled/Upcoming → On Sale → Pre-show → Live → Processing → Replay Available → VOD/Available → Expired/Delisted, with cancellation, postponement, failure and re-release branches. Exact state model must be reconciled with existing database contracts before implementation.

A scheduler/worker must transition availability, notify entitled users, publish replay when ready, delist when windows expire and recover safely after job failure. All transitions must be idempotent, observable and auditable.

## 8. Creator and Business onboarding

One public/dashboard entry: **Become a Creator**. No parallel application journeys.

### Guided flow
1. Choose Creator or Business with a side-by-side explanation of eligibility, capabilities and requirements.
2. Identity details and identity evidence.
3. Selfie video, liveness and face-match where legally and technically supported.
4. Business registration/details and required documents for Business.
5. Payout account and beneficial-owner/representative details as required.
6. Review and submit.
7. Status tracker: Submitted → Checking → Needs Information → Approved / Rejected / Appeal / Suspended, with plain-language updates and email/notification.

### Verification operations
- One canonical verification case-management system and one unified review queue, with KYC, KYB, content-rights and payout review categories and specialised workflows.
- Manual, automatic and hybrid approval policies configurable by authorised administrators.
- AI may assist with document completeness, duplicate detection, risk flags and reviewer summaries; AI cannot grant regulated approval or bypass human/policy gates unless an explicitly approved lawful policy permits it.
- Sensitive documents and bank/tax details stored in protected storage/Vault patterns, not public profile fields or client-readable secrets.
- Preserve evidence, consent, retention/deletion policies, reviewer decisions, reasons, appeal and audit history.
- Migrate legacy verification records only after mapping, reconciliation, backups and rollback design.

## 9. Studio Create and content lifecycle

One prominent **+ Create** entry with a chooser:
- Go Live Now.
- Schedule Live Event.
- Film Premiere.
- Series / Episode.
- Clip.
- Post / Announcement.

Every flow is guided, contextual and resumable. Layout target: left step list, central form and live public-page preview to the right on desktop; mobile uses progressive steps and preview access.

Suggested steps, adapted by content type:
1. Basic information.
2. Artwork, trailer and media assets.
3. Category, metadata, cast/crew and accessibility.
4. Rights, ownership and distribution territories.
5. Monetisation and ticket tiers.
6. Availability, scheduling and replay windows.
7. Access, age, device and territory restrictions.
8. Preview and quality checks.
9. Readiness checklist and publish/schedule.

AI assistance may draft synopsis, descriptions, tags, promotional copy, accessibility suggestions and pricing guidance. It must be advisory, clearly labelled, editable and permission-bounded. It cannot fabricate rights, attest to compliance, set final commercial prices without creator confirmation or publish without explicit user action.

Publishing readiness checks should include applicable rights, media/QC, artwork, metadata, pricing, access policy, schedule/window, captions/accessibility, and legal/safety checks. Success screen provides shareable link, QR code and supported social share actions.

## 10. Live broadcasting and video infrastructure

### Broadcast modes
- Browser camera/microphone for beginners, using an appropriate WebRTC/WHIP-compatible path.
- Professional encoder support including OBS and vMix through supported RTMP/RTMPS and SRT ingest paths.
- Native mobile broadcasting.
- Provider-backed ingest and simulcast destinations.

### Creator Go Live console
- Preview and stream state.
- Bitrate, FPS, dropped frames, latency and connection health.
- Viewer counts only from authoritative measured telemetry.
- Destination selection: DeGame and configured external destinations such as Twitch, Kick and YouTube.
- Recording status and stream markers.
- Chat and moderation panel.
- Scene/overlay controls where supported.
- Monetisation controls.
- Stream key management, secure rotation and revocation.
- Clear preflight, connection, live, reconnecting, ending, processing and failure states.

### Media pipeline
Target pipeline: INGEST → VALIDATE → TRANSCODE → PACKAGE → DELIVER → RECORD → PROCESS → REPLAY/VOD → EXPIRE/ARCHIVE.
Capabilities include adaptive bitrate ladders, low-latency modes, recording, replay generation, thumbnails, captions/transcripts where supported, storage lifecycle, CDN delivery, failover, observability and playback authorisation.

Provider-specific capabilities (for example low-latency modes, SRT, DRM, simulcast, recording or analytics) must be capability-declared and tested. No UI may imply an unavailable provider capability.

### Stream lifecycle
Provisioning, stream-key issue, ingest confirmation, live state, heartbeat/health, reconnect, graceful end, recording finalisation, replay processing, publication and failure recovery must be reconciled against provider webhooks/status APIs. Verify signatures, deduplicate events, use idempotent transitions and reconcile missed/out-of-order events.

### Simulcasting
Support multiple configured destinations via the provider registry and `simulcast_targets` if confirmed in the current schema. Show per-destination state and distinguish DeGame metrics from external platform metrics. Respect each destination's OAuth scopes, API terms, content policy and technical limitations.

## 11. Live room and community

### Screening room
Desktop: video/player as primary area with a right-side panel switching among Chat, Polls, Gifts and Info. Mobile: full-screen player with accessible swipe-up panel and persistent essential controls.

Pre-show lobby supports countdown, early chat where allowed, sponsor placement and event information. After the broadcast, show replay availability until its actual expiry, follow creator and next-event recommendations.

### Chat and moderation
- Realtime live chat, messages, replies/mentions, reactions, emotes, badges, pinned messages and announcements.
- Moderators and scoped permissions.
- Delete, timeout, ban, slow mode, followers-only and members-only modes.
- Blocked terms, spam/rate controls, reporting, appeals and audit.
- Chat replay where rights, privacy and retention policy allow.
- Bots/commands only through sandboxed, permissioned integrations.
- AI-assisted moderation with transparent policy, escalation and human review; no unaccountable automatic severe enforcement.
- Age, safety and regional compliance controls.

Support-centre chat is a separate business domain. Reuse common realtime infrastructure only where appropriate; do not merge support conversations with public broadcast chat data or permissions.

### Engagement
Polls, predictions, questions, voting, challenges, reactions, stream rewards, stream markers, raids and shoutouts are capabilities to phase and permission individually. Gambling-like mechanics require legal review and may not be enabled by default.

Gifts and tips appear as tasteful, configurable overlays—not disruptive slot-machine effects. User controls should include reduced motion and optional visual/audio suppression.

## 12. Pages, discovery and social graph

### Page storefront
**Page** is the sole product and domain terminology. Do not expose Channel as a new product-facing label, API contract or product documentation term, and do not introduce a parallel Channel data model. Legacy DB/API identifiers may remain temporarily for compatibility until reviewed; do not blindly rename schema. A Page is a separate public/organisation identity from a person's account. A Page owner may request the grey LinkedIn-style Page authenticity indicator; it is granted only after KYB/company review and approved company payout-account checks. It communicates that the represented organisation/Page has been verified. Verified Page employees/team members may display a workplace affiliation indicator only while their membership is active and the Page remains verified.

Creator/business Page includes banner, avatar, applicable Trust/Paid/Merit badges, follow and supported membership actions, live indicator, and tabs:
- Home.
- Upcoming.
- Replays.
- Films / Series.
- Clips.
- About.
- Community / Membership where enabled.

A Page is both public identity/storefront and community destination.

### Discovery
- Live directory and categories.
- Premiere and event calendar.
- Films, series, sports, concerts, replays and free content.
- Following feed and creator updates.
- Trending and editorially curated lists.
- Search across titles, people, Pages and events.
- Recommendations based on permitted signals, user controls and transparent sponsored placement.
- Viewer counts and trending claims only when backed by real metrics.
- Clips/highlights and creator leaderboards subject to safety and manipulation controls.
- Notifications for followed creator going live, upcoming events, ticket reminders and replay expiry, with frequency/preferences.

## 13. Monetisation and financial integrity

Supported business models may include:
- Free and paid live events.
- Film/series tickets, rentals and paid VOD.
- Paid replay windows.
- Recurring Page memberships and tiers.
- Gifted memberships and creator perks.
- Tips and gifts.
- Purchased virtual coins and promotional/earned rewards.
- Page community points/rewards.
- Advertising, sponsorships and Fan Blast placements.
- Creator/business packages and other approved commerce.

### Financial invariants
- One canonical wallet per applicable owner/account context.
- One immutable, append-only financial ledger as the accounting source of truth.
- One settlement, commission, escrow and payout engine.
- No duplicate financial journals, balances or parallel wallet implementations.
- Tickets, gifts, tips, memberships, ads and other commercial products remain distinct transaction/entitlement types while reconciling through canonical payment and ledger contracts.
- Distinguish purchased currency from promotional/earned rewards; do not treat promotional rewards as withdrawable cash.
- Server-side pricing, fees, taxes, commissions, FX and entitlement decisions.
- Idempotent payment webhooks, refunds, reversals, chargebacks, settlements and payout operations.
- Reconciliation reports per event/creator/business, including gross, fees, refunds, chargebacks, taxes where applicable, net payable and settlement state.
- No payout without required verification, risk controls and available cleared balance.
- Real-money payment and payout tests must use approved sandbox/test accounts until explicit live-operation approval.

### Advertising and sponsorship
Support labelled promoted slots, sponsorship packages, pre/mid/post-roll and live ad breaks only where the rights, provider capability, user experience and applicable law permit. Advertisements must be distinguishable from organic recommendations and controllable through Admin policies.

## 14. External platform integrations

Twitch, Kick, YouTube and future platforms are optional integrations, not DeGame dependencies.

Required architecture:
- OAuth connection and secure token lifecycle.
- Minimal scopes and clear consent.
- Provider capability discovery.
- Normalised internal event model where permitted: stream started/ended, chat message, follow, subscription, gift, reward and moderation event.
- Destination state, retry and error visibility.
- Distinguish external followers/subscriptions/revenue/viewers from DeGame-native metrics.
- Respect external API quotas, terms, branding and data restrictions.
- Revoke/refresh credentials safely.
- Never promise parity where external APIs do not provide the capability.

DeGame's own broadcast, ticketing, viewer entitlement, chat, wallet and analytics experience must remain useful when an external integration is disconnected.

## 15. AI capabilities and governance

Potential AI-assisted capabilities:
- Guided Create and synopsis/metadata drafting.
- Pricing and promotional suggestions.
- Accessibility/caption review assistance.
- Chat spam and safety triage.
- Clip/highlight suggestions.
- Discovery ranking and personalised recommendations.
- Verification document completeness and reviewer summaries.
- Creator analytics explanations and operational support.

AI is assistive, not an authority for identity approval, financial movement, legal/rights claims, account suspension or publication without explicit policy and permission. Maintain human review, audit, privacy boundaries, model/provider governance, cost controls and fallback behavior.

## 16. God Mode / Mission Control

Admin is the control plane for:
- Platform pulse: active streams, verified concurrent viewers, revenue and transaction health, provider health and alerts.
- Users, identities, creators, businesses, teams and permissions.
- Unified verification queue for KYC/KYB, content rights and payout reviews.
- Content catalogue, event lifecycle, publication and takedowns.
- Video ingest, transcoding, recording, CDN and playback health.
- Checkout, tickets, refunds, wallet, ledger, settlement and payouts.
- Chat, safety, reports, moderation and appeals.
- Providers, capabilities, test/live configuration and secret references.
- Domains, custom microsites, SSL and release routing.
- Branding, themes, modules and feature gates.
- Fees, commissions, policies, territory, age, access and refund settings.
- Homepage hero, rails, calendar curation and promoted placements.
- Notifications, AI, analytics, incident response and audit.

Sensitive actions require appropriate permissions, reason capture, confirmation/step-up where appropriate, immutable audit and recovery controls. Impersonation is view-only by default, clearly indicated, time-limited and audited; privileged mutation while impersonating is prohibited unless a separately approved secure workflow explicitly permits it.

## 17. Provider and infrastructure architecture

Use capability-based provider adapters for video ingest, transcoding, storage, CDN, email, payments, KYC/KYB, OAuth integrations, push, analytics, anti-abuse and other external capabilities.

- Keep credentials server-side in the configured Vault/secret manager.
- No hardcoded provider names, keys or secrets in application logic.
- Provider selection, priorities, fallback and health are runtime configuration.
- Define capability contracts and provider conformance tests.
- Keep domain logic independent from provider payloads.
- Normalise provider events at the boundary.
- Support primary/secondary/fallback where commercially and technically viable.
- Preserve customer data portability and export.
- Document vendor lock-in, quotas, cost, regions, data residency and failure modes.
- Never activate a provider merely because code exists; require credentials, account setup, terms/legal clearance and end-to-end proof.

## 18. Security, privacy, compliance and reliability

Required controls include:
- Server-side authorization and least privilege.
- RLS and tenant isolation wherever applicable.
- Secure authentication, account recovery and guest claim.
- Secure signed/expiring playback tokens and access links.
- Rate limiting, abuse detection, bot resistance and anti-enumeration.
- Signed webhook validation, replay protection, deduplication and reconciliation.
- Payment idempotency and ledger integrity.
- Secret isolation, rotation and no secret exposure in logs/client bundles.
- Encryption in transit and at rest according to platform/provider capabilities.
- Sensitive KYC/KYB document handling, consent, access logs, retention and deletion policies.
- Content rights, takedown, moderation, reporting and appeals.
- Age and territory restrictions as legally applicable.
- Backup, restore, disaster recovery, incident response and operational runbooks.
- Accessibility, privacy and security testing.
- Clear service degradation when a provider fails; never silently grant access.

## 19. Notifications and support

Use one notification orchestration service with channel adapters for email, in-app and push where configured. Templates and preferences must support purchase confirmation, ticket/pass delivery, event reminders, creator application status, verification requests, live notifications, replay availability/expiry, payment/refund/settlement and security events.

A notification failure must not corrupt the underlying transaction. Retry safely, record delivery state and provide user-initiated recovery where possible.

Support remains an integrated platform service with tickets, help centre, attachments, SLA/escalation and support-agent access controls. Keep support records separate from public community/chat and financial ledger records.

## 20. Mobile and cross-device

Mobile-first public viewing:
- Bottom navigation where suitable.
- Full-screen player.
- Swipe-up interaction panels.
- Touch-friendly ticket cards and checkout.
- PWA installability and deep links.
- Native mobile app continuity where already present or planned.
- Secure ticket wallet and playback access.
- Push notifications only with consent and configured provider.

Desktop-first Studio/Admin:
- Dense but legible dashboards.
- Responsive fallbacks for essential operations.
- Browser camera and encoder setup flows.
- Secure stream-key management.
- No desktop-only action that strands a mobile user in a critical account or ticket flow.

Web, PWA and Flutter/native clients must use shared backend contracts and entitlement decisions; clients must not invent their own financial or access logic.

## 21. Competitor benchmark framework

Benchmark capabilities against:
- Netflix and major VOD services: discovery, catalogue, playback quality, profiles, watch continuity and recommendations.
- Twitch: live creator workflows, chat, moderation, channel communities, clips, memberships and live discovery.
- Kick: creator-led live experience, channel monetisation and low-friction streaming workflows.
- Spixie: ticketed digital events, creator/event microsites, guest access, purchase-to-watch and replay-window commerce.
- YouTube Live: creator broadcasting, discovery, moderation, replay, clips and external distribution patterns.

The objective is **capability parity where relevant**, not imitation of proprietary UI, branding, algorithms, business terms or unavailable APIs. DeGame's differentiators—Premiere Night, guest-first ticketing, unified live-to-cinema lifecycle, creator/business commerce, local payments and provider portability—must remain intact. See `COMPETITOR_BENCHMARK.md`.

## 22. Non-functional requirements

- Responsive, accessible and performant across supported devices and network conditions.
- Graceful degradation under weak or interrupted connectivity.
- Observable services with actionable logs, metrics, traces and alerting.
- Idempotent background jobs and durable lifecycle transitions.
- Scalable media delivery and independently scalable application services.
- Cost-aware video, storage, email, AI and payment operations.
- Testable provider adapters and documented fallback behavior.
- Data export and migration portability.
- Privacy, retention and security controls appropriate to jurisdiction and content type.
- No performance, uptime or latency promise until measured and operationally supported.

## 23. End-to-end acceptance journeys

At minimum, test:
1. Guest discovers a premiere, checks viewing terms, pays, receives canonical ticket email and enters the entitled event.
2. Guest purchases upcoming event, receives ticket, adds to calendar and enters when live.
3. Guest claims an existing ticket into a verified account without duplication.
4. Registered viewer purchases and sees pass in My Seats.
5. Email delivery fails after successful payment; ticket remains retrievable and resend works.
6. Payment is pending, fails, succeeds late, duplicates, reverses or refunds; no false entitlement or ledger drift.
7. Viewer hits expired, refunded, revoked, wrong-territory, wrong-age or device-limit condition; access is denied correctly with clear UX.
8. Creator applies, completes required verification, receives status updates and gets Studio access only after approval.
9. Business applies with KYB and representative verification; role and payout boundaries are enforced.
10. Creator creates film/series/event/clip using guided Create, sees live preview, passes readiness checks and publishes.
11. Creator schedules a live event, broadcasts through browser and professional encoder, handles reconnect and ends successfully.
12. Recording becomes replay/VOD, appears within its sale/access window, and is delisted after expiry.
13. Viewer participates in chat, poll and gifts; moderation and financial controls work.
14. Moderator uses permissions; user report, appeal and audit trail are preserved.
15. Viewer follows a Page, receives opted-in notifications and discovers next content.
16. Membership renewal, gifted membership, cancellation and payment failure reconcile correctly.
17. Gift/tip/coin flows reconcile to the single ledger and settlement engine.
18. Twitch/Kick/YouTube connection is consented, scoped, revocable and capability-aware; external metrics remain distinct.
19. Admin configures brand, providers, fees, policies, homepage and modules with permissions and audit.
20. Mobile/PWA/native user sees the same tickets, entitlements and lifecycle as web.
21. Provider outage, webhook delay, job retry, storage failure, CDN degradation and email failure recover without duplicate charges or access leaks.
22. Support workflow handles a customer issue without exposing private data or modifying financial truth.

## 24. Completion and release rules

Each capability must be classified as:
- DOCUMENTED.
- IMPLEMENTED (source evidence).
- PARTIALLY IMPLEMENTED.
- BLOCKED (named dependency).
- UNVERIFIED.
- VERIFIED (exact-commit T1 and T2 evidence).
- PRODUCTION-CERTIFIED (release gates, operations, legal/commercial dependencies and real-system evidence all satisfied).

A route, component, schema object, mocked test or passing build alone is not proof of a complete feature. Never report competitor parity or production readiness without explicit acceptance evidence.

## 25. Change control

This is the authoritative founder-approved target specification as of 2026-12-15. Existing implementation and domain-specific documents must be reconciled against it before changes. If a current canonical data model, migration, policy or security boundary conflicts with this target, stop the affected slice, document the conflict and resolve it through an ADR. Do not create duplicate systems to make the target appear implemented.

## 26. Founder-approved Creator Pages, reputation and growth extension (2026-12-16)

### 26.1 Creator and Page account model
- Viewer-to-Creator onboarding is one canonical application flow; legacy URLs redirect to the canonical route.
- Creator identity verification is personal and reusable. A Page is a separate commercial/public entity owned by a verified person and may require KYB, a legal payout account and separate settlement identity.
- Page types are configurable by Admin (for example company/studio, event organiser, church/NGO, school); these are Page classifications, not separate paid creator tiers.
- Page creation, claiming, handle changes, redirects, ownership transfer and removal preserve history and ticket entitlements.
- Page profile/storefront includes name, handle, logo, followers, content/events, passes, replays, badges and eligible achievements.
- Page sales and receipts identify the verified legal seller. Page commercial activity remains disabled until KYB and payout approval.
- Personal/Page context switching changes the active Studio, sales, analytics and payout scope; it must not merge the identities or financial books.

### 26.2 Page team and permissions
- Reuse existing studio membership, invitation, seat and audit infrastructure where compatible.
- Page roles: Owner (all Page controls and payout administration), Producer (content/events/live production), Live Operator (broadcast and moderation), Accountant (sales, statements and withdrawals within policy), Analyst (read-only).
- Team members act through their own verified personal accounts. Every privileged action is attributable and audited.
- Request-to-join and claim-existing-Page flows prevent duplicate organisations and preserve ownership evidence.

### 26.3 Three independent badge classes
- Trust: personal identity, Page and team verification.
- Paid: viewer subscription and Creator/Page subscription.
- Merit: partner, top creator, top organiser, rising star and configured milestones.
- Payment never implies trust verification. Expiry/revocation removes the corresponding active badge. Admin manages catalog, eligibility, grant/revoke and audit.
- A compact badge appears in shared social surfaces; full active set and a privacy-safe evidence detail view appear on profile/Page.

### 26.4 Milestones, plaques and creator progression
- Configurable creator, studio and organiser milestone tracks cover applicable audience, ticket sales/check-ins, live and watch activity. Tracks are not forced onto entities for which they are irrelevant.
- Bronze/Silver/Gold/Diamond tiers, thresholds, names and designs are admin-configurable. Achievement calculation is server-authoritative and fraud-aware.
- Virtual plaques are granted when verified milestones are reached. Physical plaques require review, delivery details, provider fulfilment, tracking and auditable reprints.
- Creator progression has Creator, Affiliate and Partner levels. Qualification may use suitable follower, ticket, check-in, live/watch metrics and review; not streaming alone.
- Referral affiliates are separate from creator levels: personal referral links/codes, event-configured shares within admin limits, verified-payment earning, refund reversal, anti-self-referral/fraud controls and an earnings dashboard.

### 26.5 Financial and provider invariants
- All commissions, referral shares, subscriptions, ticket proceeds, payouts, refunds and reversals use the existing canonical order/payment/wallet/creator revenue ledger. Do not create a second financial journal.
- Fees, commission rates, thresholds, page types, badge rules, milestone rules and fulfilment providers are configuration, not hardcoded constants.
- Payments, identity, KYC/KYB, email, media, streaming, storage and physical fulfilment remain capability-based adapters with replaceable providers and Vault-managed credentials.
- AI may assist discovery, moderation, prechecks and creator workflows; it cannot grant verification, bypass rights, publish around approval, or alter financial truth.


## 27. Founder Requirements Register and native application completion

The accepted founder requirements supplement is maintained in [FOUNDER_REQUIREMENTS_REGISTER_2026-12-18.md](./FOUNDER_REQUIREMENTS_REGISTER_2026-12-18.md). It is part of the mandatory product specification set and captures conversation-derived product constraints without allowing chat prompts to become competing specifications.

### 27.1 Native iOS and Android client
- DeGame's Expo/React Native client is a first-class native application, not a webview and not a second backend. It must use the canonical identity, API contracts, event/catalogue, ticket/pass, payment, entitlement, creator/partner and ledger domains.
- Native acceptance includes guest-first ticket purchase through the canonical payment contracts; secure live/VOD/replay playback; complete account/session lifecycle; Creator and Partner journeys; remote push registration and delivery; deep links; and tested Android/iOS release configuration.
- The current web-checkout handoff is an interim compatibility bridge, not the final native ticket purchase experience. It must preserve canonical order/payment/ticket/entitlement identifiers and return users safely to the app.
- Push acceptance requires device registration, permission and preference management, remote server dispatch, retries/idempotency, token revocation, notification actions and deep-link routing. Local scheduled notifications alone do not satisfy push.

### 27.2 DeGame-controlled updates
- OTA/update delivery is a DeGame-owned product capability and must not depend on Lovable or a single hosting/distribution vendor.
- Before implementation, accept an ADR defining signed manifests and bundles, integrity, compatibility floor, channels, staged cohorts, kill switch, rollback, auditability, offline behavior and native-binary/store boundaries.
- Distribution providers remain adapters selected through capability contracts and runtime configuration. No provider-specific SDK or URL may leak into domain logic.

### 27.3 Creator, partner and screen acceptance
- Creator and Partner experiences reuse canonical Studio, Page, verification, role, referral and ledger contracts. Badge classes (Trust/Paid/Merit), Audience/Tickets/Live/Watch milestone tracks, Bronze/Silver/Gold/Diamond plaques and referral earnings remain distinct governed systems.
- The 17-screen reference benchmark is a screen-by-screen acceptance target. Each screen requires verified route, data contract, permission, persistence, state handling and E2E coverage before parity is claimed.

### 27.4 Implementation independence and quality
- Lovable is not an accepted runtime, API host, generator, build, OTA or release dependency. Inherited scaffolding must be mapped and replaced with DeGame-owned neutral transport/configuration without blindly deleting useful code.
- Continue strict provider/host/domain neutrality, server-side authorization, one identity authority, one wallet/ledger and no fake integrations.
- Apply ADR-017 T1–T5 + PG, exact-commit read-back and true end-to-end acceptance. CI cost is a release-engineering constraint: documentation-only changes must not launch expensive database replay; no duplicate runs or unnecessary paid infrastructure.



## 28. Unified live-entertainment and virtual-venue product contract

The canonical target and acceptance matrix are defined in [Unified Live Entertainment, Ticketing, Simulcast and Paid VOD Contract](UNIFIED_LIVE_ENTERTAINMENT_CONTRACT.md). It extends the existing cinema, screening, live, event, ticket, playback and Studio requirements; it does not create parallel domains.

The target unifies Creator/Organizer, Paid Viewer/Ticket Buyer and Free/Social Discovery Viewer journeys through four zones: public discovery/event microsite, one adaptive watch room, Creator Studio/broadcast deck and Viewer Wallet/Library. It supports Free/Public, Ticketed/PPV and Hybrid/Gated modes; lobby, canonical ticket tiers, guest-first access, protected live and replay/VOD, simulcast, engagement, recording/QC, clips, analytics and ledger-backed settlement.

All event, price, inventory, entitlement, access, rights, geo/age, session, refund and replay decisions are server-authoritative. Social destinations, payment rails, DRM, media protocols, high resolutions, custom domains and analytics are optional adapter capabilities, not guarantees or hardcoded dependencies. The sample SQL/Redis design is not approved schema/DDL. Map to existing canonical entities first; no production DB mutation is authorized.


## 29. Obi — canonical cross-product creator acceptance case study

The founder-approved Obi scenario is the primary progressive viewer-to-creator-to-organisation acceptance spine. Read [Obi — Canonical DeGame End-to-End Creator Case Study](./OBI_END_TO_END_CREATOR_CASE_STUDY.md). Obi begins as an ordinary viewer under one canonical identity, then gains creator and organisation capabilities only through existing onboarding, verification and server-side grants. The scenario composes the existing viewer, ticketing, playback, live, catalogue, community, monetisation, Studio, Page, financial, notification and native contracts; it creates no parallel account, wallet, ledger, ticketing, subscription, gift or provider system.

The case study explicitly includes short-form, vlogging, paid VOD, films/series, IRL and scheduled live formats, artist performances/concerts/tours, rights-managed creator music-library use, challenges/shows, recurring faith broadcasts, tickets, screenings, memberships, gifts, tips, Pages, teams and cross-device continuity. Music publishing and live shopping/physical product sales remain out of scope. Obi is a broad integration test, not a substitute for independent persona, security, accessibility, scale, legal and release suites. Implementation status is determined only by QUEUE and ADR-017 evidence.



### Trust, Paid and Merit badges

Keep three independent badge families; never conflate them:
- **Trust:** Identity Verified, Page Verified (the grey LinkedIn-style authenticity indicator requested by the Page after KYB/company review and company payout-account approval), and Team Member Verified (workplace affiliation shown only for an active member of a verified Page).
- **Paid:** DeGame Plus and Studio Pro. Payment or subscription status never implies identity, Page or team verification.
- **Merit:** Partner, Top Creator, Top Organizer and configured Rising Star/achievement recognition. Merit is earned from authoritative platform evidence and never substitutes for Trust.

Show one contextually selected badge beside a person's name in chat/comments; show the full applicable badge set on the person's profile or Page. Admin owns badge catalogue, eligibility, grant/revoke, expiry and audit. Badges are not self-awarded. Milestones are independent tracks: Audience, Tickets, Live and Watch, each with Bronze, Silver, Gold and Diamond levels. Display virtual plaques first; physical plaques follow eligibility review and fulfilment approval. Affiliate participation applies both to creator progression and fan/promoter ticket referrals; referral credit settles only after verified ticket payment and is reversed for refunds/chargebacks under the canonical ledger.

## Founder-approved Page destination architecture — 2026-12-29

DeGame's public creator/organisation destination is Page, not Channel. It combines the strongest YouTube public-media destination capabilities (video catalogue, Shorts, collections, community) with Twitch/Kick live capabilities (live player, chat, schedule, VODs, clips, follows and memberships), extended by films/series, podcasts, events and ticketing. Capability-aware Page sections are Home, Videos, Live, Events and About. Shorts, clips, podcasts, films/series, episodes, replays, collections, premieres and screenings are contextual content types, filters or collections; show them when relevant, not as compulsory fixed Page tabs. Page header includes identity/artwork, name/handle, description, relevant Trust indicator, Follow, eligible Membership and Share actions. Studio is the management environment.

Account is the canonical personal identity. Creator is a progressive capability attached to that same identity. Page is a separate public destination and organisation/permission boundary. Creator progression: Creator → Affiliate → Partner. Page creation is not creator approval, KYB, seller approval or payout clearance. Organisation Pages can exist without an individual Creator account.

Grey Page authenticity indicator is requested by the Page owner and requires KYB/company review plus approved company payout account. Verified workplace affiliation is available only to active members of a currently verified Page. Trust badges: Identity Verified, Page Verified, Team Member Verified. Paid: DeGame Plus, Studio Pro. Merit: Partner, Top Creator, Top Organizer, Rising Star/earned recognition. Paid never implies Trust. Chat/comments show one contextually selected badge; profile/Page shows the full applicable set. Audience, Tickets, Live and Watch milestones use Bronze/Silver/Gold/Diamond; virtual plaques first, physical plaques after review. Affiliate referral includes creators and fan/promoters; credit settles only after verified ticket payment and reverses on refund/chargeback.

DeGame is platform and ticketing infrastructure, not seller of goods/services. The creator/organiser/Page is seller of record, disclosed as “Sold by [verified legal name]”. Page ticket sales and withdrawals require KYB/company review and company payout-account approval. No general goods/services marketplace. Paid-VOD checkout conflicts with the ticketing-only boundary and remains unresolved; do not implement until explicitly reconciled.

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


## FOUNDER BRAND DIRECTION — DeGame Brand System v1.0 (2026-12-29)

The founder supplied DeGame Brand Guidelines v1.0, logo pack, social-square pack and four landscape/portrait logo-intro videos, and explicitly approved platform-wide adoption on 2026-12-29. The source PDF retains its original Draft for Approval label. The canonical brand line is **Entertainment Without Boundaries.** DeGame is a Content & Entertainment Platform, not a filmmakers' platform. The promise is **Create. Share. Discover. Experience. Earn.**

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
- The supplied PDF retains its original Draft for Approval label as source provenance; the founder explicitly approved adoption of v1.0 as DeGame's platform identity on 2026-12-29. Treat it as the current platform standard; subsequent changes require explicit founder approval.


## Founder-approved DeGame brand system — 2026-12-29

Adopt `docs/brand/DEGAME_BRAND_GUIDELINES_v1.0.md` as the platform-wide identity standard. DeGame is “Entertainment Without Boundaries.” The platform promise is “Create. Share. Discover. Experience. Earn.” Use the supplied wordmark/mark assets without redraw or distortion. Brand tokens: Midnight Black `#080808`, Charcoal `#171717`, Pure White `#FFFFFF`, Soft Grey `#A1A1AA`, Marquee Gold `#FFB400`, Live Red `#ED1C18`. Gold is the primary brand accent; red is reserved for LIVE states and the logo-dot outline. Poppins is the recommended typeface. Preserve the specified clear space, minimum sizes, contrast and logo pairing rules.

Branding must be driven by the central versioned Brand System and Admin Brand Profiles, not hardcoded per component. Supported brand configuration changes must propagate at runtime without rebuilding the frontend. The system is hosting/provider agnostic and must preserve tenant/white-label inheritance. Use approved same-origin asset paths or HTTPS URLs; do not invent or redraw logos. Brand changes require authenticated capability checks, version checks and audit reasons.


## Whole-platform production quality and operational acceptance — 2026-12-31

The [DeGame Full Production Readiness Programme](../governance/PRODUCTION_READINESS_PROGRAM_2026-12-31.md) is incorporated as the platform-wide nonfunctional, operational and release acceptance overlay for this specification. It extends rather than replaces all existing feature contracts and user journeys. Binding product requirements include: real persisted functionality without production mocks/placeholders; runtime-configurable vendor/provider-agnostic adapters and central secret governance; Admin as a complete permissioned control plane; upload-first universal asset handling with optional secure URL ingestion; DeGame-native asset identity and playback; responsive and accessible public/auth/viewer/creator/Studio/Admin experiences; client/server Zod validation and minimal context-aware forms; concise non-jargon copy; role-aware safe PWA updates; and verified PWA/web/Android/iOS/desktop capability parity. The programme's PRP-00–PRP-13 phases and Definition of Done are mandatory before production GO. Existing business rules, canonical domain models, Native-first media ADR, guest-first discovery/checkout, creator capability progression, event/live/ticket lifecycle, wallet/ledger and provider contracts remain unchanged unless separately reconciled through accepted controls.

## Founder expansion — live capability parity, premium bento UX and WordPress-class Admin (2026-12-31)
This is additive. Preserve all existing DeGame product scope and canonical domain contracts.

### A. Live ecosystem capability parity
Deliver relevant capability parity with Twitch, Kick, YouTube Live and TikTok LIVE across creator live studio/ingest, discovery, channels, follows, scheduling/countdowns, chat, moderation, polls, guests/co-hosts, clips, replay/VOD, subscriptions/memberships, gifts/tips, analytics, notifications, mobile/IRL creation, safety and external distribution. Match user outcomes, not proprietary code, branding, ranking algorithms, commercial terms or restricted APIs. Maintain a capability-by-capability, platform-by-platform evidence matrix. DeGame's existing events, screenings, premieres, one canonical ticket/pass, guest-first checkout, ticketed access, same-session free-to-paid gating, replay commerce, creator/business Pages, teams, wallet/ledger, settlements, first-party media and Ads remain additive and mandatory.

### B. Unified premium product experience
Evolve The Premiere Night into Monzo-inspired clarity + bento design: strong typography, whitespace, approachable interactions, rich editorial/media cards, purposeful iconography, modular grids, clear status/metric/action hierarchy and reusable responsive components. Retain DeGame's Afro-modern cinematic identity and event/time/access principles. Do not copy competitor brand assets/layouts. Remove jargon, repetitive helper text, developer language and unnecessary paragraphs platform-wide while preserving legal, rights, safety, financial and consent disclosures.

### C. Admin as WordPress-class platform CMS and control plane
Admin must manage at least 90% of routine platform operations without code edits or rebuilds through first-party typed and audited workflows. Include page/site builder with reusable sections/blocks/templates; navigation/menu manager; rich-text/media editor; asset library; taxonomy/catalogue; creator/Page merchandising; banners/campaigns/announcements; scheduled programming; SEO metadata/redirects; localization where supported; drafts, preview, approval, schedule, publish, revisions, rollback and content archive. Provide configuration for feature flags, brand/theme tokens, permissions, provider capability bindings, runtime settings, domains, policies and operational workflows. Existing domain services remain the source of truth for payments, tickets, entitlements, wallet/ledger, identity, media lifecycle and live state; CMS calls their APIs and cannot forge business outcomes.

### D. Full resource lifecycle and God Mode
Admin CRUD supports create/read/update/rename/archive/restore/safe-delete/clone/recreate/import/export, bulk operations with preview/rollback, dependency-aware removal and searchable UUID resource identity. Preserve canonical keys and map stable UUIDs rather than destructively rewriting primary keys. God Mode grants explicit elevated capabilities with step-up authentication, reason capture, short-lived elevation, server-side RBAC/ABAC, tenant/object boundaries, immutable audit, sensitive-action confirmation and dual approval for high-risk operations. It never bypasses security, payment invariants, legal retention, ownership, provider safety gates or release controls.

### E. Configuration-first architecture
Pages, modules, providers, integrations, themes, workflows, notification templates, asset destinations and supported features resolve from typed runtime configuration and stable capability contracts. Providers can be added, tested, prioritised, switched, disabled, replaced and removed through Admin without rebuilds wherever possible. Validate schemas, stage changes, preview impact, health-check, activate atomically, retain versions and rollback. No scattered hardcoded vendors, URLs, credentials, IDs, labels, feature lists or provider conditionals.

### F. Acceptance
A permitted Admin user can create/edit/preview/publish/revert a page and blocks, change navigation, update campaign/metadata, configure a feature/provider binding, manage resource lifecycle and inspect audit history without source changes or rebuilds. Privileged operations pass positive/negative authorization, tenant isolation, audit and rollback tests. Public changes render from persisted content; no mock CMS or demo data in production.

## Admin CMS operating model — complete platform management surface
The 90% target is measured against an inventoried catalogue of routine operational/content/configuration tasks, not an unbounded promise to replace software engineering. Create that catalogue, define the denominator and report coverage by task family. Code-level changes, new domain algorithms, security-critical migrations and infrastructure operations that require engineering approval remain governed release operations.

The CMS/control plane must include:
- **Site/page composition:** page types, reusable blocks/sections, templates, global headers/footers, navigation/menu trees, landing pages, creator/Page storefronts and campaign microsites; preview at real breakpoints before publishing.
- **Content operations:** rich text, media library, taxonomy/categories/tags, metadata/SEO, structured content, scheduled publishing, drafts, review/approval, revisions, compare, rollback, archive and localization where supported.
- **Forms and workflows:** schema-driven form builder, conditional fields, validation, submission routing, approval queues, notification templates, workflow states, assignment and escalation. Sensitive identity/payment forms remain owned by secure domain services.
- **Platform configuration:** feature/module registry, capability bindings, runtime settings, theme/design tokens, navigation visibility, role/permission assignments, domain/redirect settings, email/notification templates, policy-managed configuration and release/maintenance notices.
- **Module lifecycle:** discover registered modules/extensions; inspect manifest, version, dependencies, permissions and health; configure, enable, disable, stage, activate, upgrade, rollback and remove through controlled lifecycle actions. Only signed/approved manifests and prebuilt trusted extensions may execute; Admin must not become an arbitrary code execution console.
- **Operational management:** user/creator/Page/content queues, moderation, support cases, scheduled programming, campaigns, announcements, operational dashboards, incident runbooks and audit search.
- **Data/resource operations:** global search, UUID lookup, filters, saved views, bulk actions, schema-aware import/export, dependency graph, soft-delete/restore where allowed, retention-aware deletion and export logs. No arbitrary SQL editor or unscoped database table editor in ordinary God Mode.
- **Governance:** draft/preview/approval/publish, change impact preview, version history, audit trail, permission review, two-person approval for high-risk changes, maintenance windows and rollback.

Every managed resource exposes a typed contract, stable identity, owner/domain, lifecycle state, permission policy, dependency map, audit policy and recovery strategy. Admin operations call the owning DeGame domain service; they do not bypass it. Provider configuration is resolved through the central Provider Fabric and Vault. A setting is not considered runtime-configurable if changing it secretly requires a rebuild or manual database edit.

**90% acceptance measurement:** inventory all routine Admin task families; mark each task as fully self-service, approval-gated, engineering-only or unsupported; prove at least 90% of routine tasks are completable in Admin with real persisted outcomes and audit evidence. Publish the measured numerator/denominator and exceptions. Do not inflate the score by counting trivial settings while excluding major routine workflows.


## Founder scope extension — Twitch × Kick complete live-entertainment ecosystem (2026-12-31)

The detailed binding capability and E2E requirements for live discovery, creator channels/Studio, Live Control Room, same-session access conversion, community/chat/moderation, collaboration/multiview, creator monetisation, VOD/clips, analytics, notifications and Admin operations are specified in [Twitch × Kick Complete Product Blueprint](./TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md). Reconcile and implement these capabilities through existing canonical DeGame domains and contracts; do not create parallel identity, Page, live session, chat, media, ticket, entitlement, wallet, ledger, settlement, notification or provider systems. The 30 DG-TK journeys supplement all previously accepted DeGame and Obi journeys. Implementation status is governed by PRP-17 and current QUEUE/STATE; this scope extension is not completion evidence.


## Founder scope expansion — Twitch × Kick second-pass completeness (2026-12-31)

The binding detail is in [Twitch × Kick Complete Product Blueprint §9](./TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md#9-research-recheck--detailed-parity-items-and-previously-easy-to-miss-requirements-2026-12-31), governed by [Implementation Control Overlay](../governance/TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md) and [PRP-17 Queue Addendum](../governance/PRP-17_TWITCH_KICK_QUEUE_ADDENDUM.md). The second pass explicitly covers discovery shelves and viewer controls; channel editor and player resilience; complete live preflight/Live Control Room and mobile creator operations; chat, automated moderation, non-cash points/rewards, polls, predictions, collective milestones, raids and recognition; guest/shared-chat/multiview collaboration; virtual gifts, gift memberships, ads, campaigns, bounties and creator programmes; canonical ledger/earnings/payout; recording, VOD, clips, portrait edits, highlights, recaps and stories; metric provenance/media kits; preference-aware notifications; and role-denial/failure/recovery cases.

All capabilities must reuse the canonical DeGame domains and preserve existing identity, Page/org/team, event/countdown, broadcast/session, ticket/pass/entitlement, Native-first media, Ads, provider fabric, Central Vault, wallet/ledger, Admin and moderation contracts. Points and predictions are non-cash by default; competitor commercial rates and eligibility are not DeGame policy. PRP-17 is additive to all previous programme scope and remains unverified until real E2E evidence closes.


## Twitch × Kick final cross-document scope closure — 2026-12-31

The final completeness findings FRC-01–FRC-07 are controlled by [Twitch × Kick Final Completeness Recheck](../governance/TWITCH_KICK_FINAL_RECHECK_2026-12-31.md). PRP-17 is the single integrated implementation programme; legacy DG-LIVE-EXT-01–11 remain cumulative acceptance IDs mapped into PRP-17A–N. PRP-17L owns optional external platform integrations, PRP-17M public marketing/help/creator education, and PRP-17N cross-cutting assurance. DeGame's user-facing creator/organisation destination is Page, not Channel. The earlier Kick/Twitch Capability Reconciliation remains binding for OAuth, API, webhook/EventSub, scope, relay and metrics-security specifics. All existing DeGame contracts and journeys remain cumulative; this does not certify implementation.
