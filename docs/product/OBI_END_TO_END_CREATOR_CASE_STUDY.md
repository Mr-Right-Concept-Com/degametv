# Obi — Canonical DeGame End-to-End Creator Case Study

**Status:** Founder-approved product acceptance scenario; implementation status is NOT implied.  
**Product:** DeGame · **Repository:** Mr-Right-Concept-Com/degametv · **Branch:** main

## 1. Product thesis

Obi is a fictional composite creator archetype, not an imitation or endorsement of any real person. His career spans personality-led live entertainment, IRL broadcasts, vlogging, short-form discovery, film/series production, music performance and concerts, large-scale challenges and shows, recurring faith/community broadcasts, ticketed premieres, paid VOD, memberships, audience support and eventually a creator-led organisation.

This is DeGame's primary cross-product integration spine. It should exercise a very large share of connected capabilities, but completing Obi does not by itself prove launch readiness. Independent coverage remains mandatory for other personas, accessibility, safety, abuse, security, scale, legal/rights, operational recovery and edge cases.

## 2. Inspirations translated into capability patterns

These are capability references only; DeGame does not copy personalities, brands, proprietary formats or platform implementations.

| Reference | DeGame capability pattern |
|---|---|
| Jay-Z / Roc Nation | Creator as entrepreneur; ownership, partnerships, teams, long-term catalogue and organisation operations |
| Kai Cenat | Personality-led live shows, community, collaborations, guests and recurring formats |
| Funke Akindele | Acting, directing, filmmaking, production, story-led content, films, series and franchises |
| Burna Boy | Artist identity, live performance, concerts, tours, festivals and global distribution |
| Rema | Contemporary artist identity, youth culture, evolving performance formats and collaboration |
| MrBeast | High-production challenges, competitions, repeatable show formats, spectacle and social-impact programming |
| IShowSpeed | High-energy IRL streaming, travel, real-world interaction and mobile broadcasts |
| Peller | Nigerian/African livestream culture, spontaneous conversation, humour, reactions and local community |
| Pastor Jerry Eze | Recurring scheduled faith broadcasts, prayer gatherings, ministry programming and global digital community |
| TikTok LIVE (product benchmark) | Mobile-first live discovery, vertical video, recommendations, comments, multi-guest interaction, gifts, subscriptions and reactivation |

Twitch, YouTube Live, Kick, BIGO LIVE, Spixie, Netflix and creator-led event models are product benchmarks, not selected providers or hard-coded integrations.

## 3. Foundational lifecycle: everyone starts as a viewer

DeGame has one canonical user identity and progressively enabled capabilities. Obi registers as an ordinary viewer/user. He does not create a separate creator account. Becoming a creator must not duplicate identity, followers, purchases, watch history, wallet, tickets, entitlements or notifications.

Progression is capability- and policy-driven, not merely a profile label:

1. **Viewer / User:** profile, discovery, follows, watch history, free and entitled playback, community participation, tickets, receipts, notifications and eligible purchases/support.
2. **Community participant:** audience interactions, supporter recognition and eligible guest participation.
3. **Emerging creator:** guided creator application/onboarding, review and verification gates, creator profile, uploads, short-form and VOD publishing, live/IRL tools, analytics and eligible monetisation.
4. **Professional creator:** scheduled and recurring shows, Studio, paid VOD, memberships, subscriptions, ticketed events, screenings, production workflows, moderation, financial reporting and payout eligibility.
5. **Creator organisation:** optional Page/company/production entity, team invitations, scoped roles, projects, collaborations, productions, events, permissions and business operations.

Grants, verification, KYC/KYB, seller identity, payout eligibility and restricted actions reuse existing identity, onboarding, verification, Studio/RBAC, Page and financial contracts. Server-side policy is authoritative. Never grant privileged capability from a client-side role string or badge.

## 4. Viewer foundation

Obi's first experience must be complete before creator activation:

- Register or use permitted guest experience; verify and recover through canonical Auth lifecycle.
- Create/edit viewer profile; set privacy, notification and accessibility preferences.
- Discover live, upcoming, replay, short-form, film, series, creator and event content through truthful catalogue/search surfaces.
- Follow creators and Pages; manage follows and notification preferences.
- Watch free, teaser, live, replay and VOD according to server-authoritative rights and entitlements.
- Participate in chat, reactions, polls, reports and permitted multi-guest sessions under moderation policy.
- Buy/claim tickets and passes, receive receipts, recover/claim guest purchases and see access in canonical wallet/library/My Seats.
- Subscribe to eligible creator/Page memberships and live subscriptions; understand benefits, renewal, cancellation and access status.
- Send gifts and tips where enabled; see clear pricing and confirmation, never confuse supporter recognition with identity verification.
- Move between web/PWA and native clients using the same account, purchase, ticket and entitlement state.

Guest access remains scoped and recoverable. Claim links must be secure, rate-limited and resistant to enumeration/replay. Do not require account creation where existing guest-first contracts permit access.

## 5. Creator content and catalogue

Obi creates and distributes multiple content forms through the canonical catalogue and publishing lifecycle:

- Short-form vertical clips and social discovery assets.
- Vlogs and episodic creator video.
- Free, teaser, subscriber-only and paid VOD.
- Films, series, episodes, trailers, replays and special releases.
- Live recordings converted to replay/VOD after processing and rights/QC checks.
- Challenge, competition, documentary, comedy, talk, podcast and faith-program formats.
- Event pages, virtual premieres and exclusive screenings.

All formats use shared media ingestion, metadata, rights, QC, moderation, publication, takedown, storage, playback and analytics contracts. Publishing enforces ownership/tenant isolation, review state, content policy, rights, territory, age, captions/accessibility and media processing as applicable. An upload form or player alone is not completion.

**Paid VOD is in scope.** A vlogger or filmmaker may sell access to a video, film, episode, replay or collection through canonical commerce/entitlement. This is not a separate storefront or payment system.

## 6. Live entertainment and broadcast formats

The same broadcast domain should support, where configured capabilities and policies permit:

- Instant and scheduled live shows; horizontal and vertical broadcasts.
- Mobile/IRL streams, travel and field reporting.
- Studio/encoder-based productions and multi-guest collaborations.
- Interviews, comedy, podcasts, reactions, challenges and competitions.
- Artist performances, concert streams, festivals and tour events.
- Recurring faith/ministry broadcasts and scheduled community gatherings.
- Ticketed, free, subscriber-only, PPV and hybrid/gated broadcasts.
- Simulcast to approved external destinations through explicit capability-declared adapters.

One canonical stream/event lifecycle, ingest abstraction, broadcast control room, moderation model, recording pipeline and playback authorization path serves these formats. Browser, mobile and encoder ingest are capabilities, not separate products. External metrics are labelled by source and never silently merged with DeGame-native analytics. Destination failure must not corrupt the DeGame-native event. Never silently fail over an in-flight payment or payout.

## 7. Music and artist performance — explicit boundary

Music performance, concerts, tours, festivals, artist pages and music-related live/VOD programming are in scope. **Music publishing is out of scope.** DeGame is not a music publishing company, label administration system or rights-ownership registry.

A DeGame music library may let eligible creators/streamers select tracks for a show or livestream. This is a rights-managed platform capability, not a blanket licence. Each track/use is governed by recorded rights, permitted use, territory, platform/surface, live/VOD/replay/simulcast scope, term, attribution and takedown rules. If rights cannot be verified for the intended use, the track is not offered for that use. Live clearance does not imply replay, VOD, clips, downloads or external simulcast clearance.

No music provider, catalogue owner, label, publisher, PRO/CMO or rights holder is hardcoded into product/domain logic. Future integrations use the provider fabric and approved rights contracts.

## 8. Monetisation products and accounting separation

Distinct commercial products with distinct terms, entitlements, pricing, accounting and lifecycle:

1. Event tickets and digital passes.
2. Exclusive screenings and virtual premieres.
3. Paid VOD, films, episodes, replays and premium content.
4. Recurring memberships and creator/Page subscriptions.
5. Live subscriptions and subscriber benefits.
6. Virtual gifts purchased and sent during eligible interactions.
7. Direct tips/support contributions.
8. Approved sponsorship/advertising products.

Gifts, tips and subscriptions are explicit requirements. Gift catalogues may include prices, animations, live alerts, eligible leaderboards and supporter recognition. Direct tips remain distinct from gifts. Live subscriptions may provide subscriber badges, subscriber-only chat/content/live access, emotes, events or recognition where configured.

Financial invariants:
- Reuse one canonical wallet and immutable ledger; no second coin wallet, gift ledger, ticket ledger or creator balance system.
- Gift purchase/delivery is server-authoritative and idempotent. Animation/client event is never proof of payment.
- Subscription entitlements follow verified billing state, grace/cancellation/refund policy and webhook reconciliation.
- Tips, gifts, tickets, paid VOD and subscriptions remain separately identifiable for reporting, fees, tax, refunds, chargebacks and settlement.
- Virtual credits/rewards are not cash or withdrawable unless expressly approved by product/legal policy.
- Supporter badges/leaderboards are not identity verification and do not imply Trust status.
- Earnings, available/reserved balances, payout history and settlement reports derive from canonical ledger postings, not UI arithmetic.
- Reserves, refunds, chargebacks, payout eligibility, FX, custody and provider dispatch obey the Unified Live Entertainment Contract and accepted financial controls. No use of customer/creator funds as operating float or lending capital without separate legal authority and explicit approval.

## 9. Community, safety and moderation

Audience lifecycle includes follows, comments, chat, reactions, polls, multi-guest participation, memberships, supporter recognition, reports, blocks, moderation, appeals and replay moderation where applicable.

Provide creator/team moderator roles with least privilege, auditable actions, rate limits, spam/abuse controls, safety escalation, user reporting, appeal handling and age/territory/content restrictions. Gifts/tips do not buy immunity from moderation. AI may assist triage or recommendations only within accepted privacy, safety, human-review and cost controls; no autonomous regulated/high-impact decisions.

## 10. Pages, teams and organisation

As Obi grows, he may create or claim an official Page/business/production entity under the existing canonical Page contract. He may invite managers, producers, editors, moderators, finance staff and collaborators using individual identities and scoped, revocable permissions. Shared credentials are prohibited.

Reuse identity, verification, seller identity, Studio, project, Page, audit and ledger systems. Trust (identity/Page/team verification), Paid (subscription/plan status) and Merit (achievement/partner status) badges remain separate. Milestones and plaques are calculated from authoritative server-side events and cannot be self-awarded. Physical plaque fulfilment is a separate operational process.

### Creator verification is not Page creation or business verification

These are related but separate gates and must remain separate in the user journey and backend:

- **Creator verification (individual):** verifies the person applying to operate creator capabilities. The applicant remains the same canonical viewer identity. Creator approval grants only the capabilities authorised by policy; it is not automatic business/seller approval or payout clearance.
- **Page creation:** creates or claims the canonical Page entity that audiences discover as the creator's public identity and storefront. Page creation establishes ownership and public presentation; it does not itself verify the creator, legal business, seller or payout beneficiary.
- **Business/Page verification (KYB):** applies when the Page represents a legal business/organisation or needs regulated seller/business capabilities. It verifies the relevant entity and authorised representatives; it is distinct from the individual's creator verification.
- **Payout/seller verification:** is evaluated for the actual seller/beneficiary and jurisdiction when monetisation or payout requires it. Approval in one category must not silently satisfy another.

**Page** is the only product terminology. Do not use Channel in user-facing or internal product terminology.

## 11. Cross-device, notification and account lifecycle

Web, PWA and native clients are surfaces over shared DeGame contracts, not separate accounts or business systems. Cover session restoration, refresh, sign-out, revocation, recovery, verification; secure deep links for events/content/tickets/Pages/invitations/recovery; push consent, device registration/revocation, server outbox delivery, retries and preferences; ticket recovery and consistent entitlement status; live/VOD player lifecycle, reconnect, background/foreground, expiry and denial.

DeGame-controlled OTA is governed by the accepted signed-manifest, compatibility, staged-rollout and rollback contract; no vendor OTA dependency in product logic. Local notification scheduling is not proof of remote push delivery. Web checkout handoff is not proof of native checkout. Source/route presence is not device acceptance.

## 12. Integrated Obi end-to-end scenario

1. Discover DeGame and register as a viewer.
2. Complete profile, contact verification and privacy/notification preferences.
3. Discover creators, follow Pages and watch free/live/VOD content.
4. Participate in community interactions and moderation-safe multi-guest sessions.
5. Purchase/claim an event pass and retrieve it in My Seats/wallet on web and native.
6. Watch ticketed live content and replay under entitlement, rights, territory and expiry policy.
7. Send a gift and a direct tip; verify distinct receipts, supporter state and ledger treatment.
8. Start a live subscription/membership; check renewal, cancellation and entitlement transitions.
9. **Apply for creator capability:** from the existing viewer identity, open the single **Become a Creator** journey; choose Creator (not Business), review eligibility and required evidence, provide identity details and supported identity evidence, complete liveness/selfie checks only where legally and technically supported, provide required payout/beneficial-owner details only when the relevant capability requires them, review consent and submit. The application creates a verification case linked to the existing identity; it does not create a second account.
10. **Complete creator verification and activation:** track Submitted → Checking → Needs Information → Approved / Rejected / Appeal / Suspended; respond to evidence requests or appeal; authorised reviewers record reasons and immutable audit history. Only an approved, policy-eligible case may produce server-authorised creator capabilities and Studio access. A profile badge, supporter status, client-side flag or Page creation never substitutes for this approval.
11. Publish a short-form clip and a vlog/VOD through media ingestion, rights/QC and catalogue.
12. Schedule/run a vertical/mobile IRL stream; handle chat, reports, guests and moderation.
13. Publish paid VOD/film/episode and sell access through canonical checkout/entitlement.
14. Produce a recurring show or faith/community broadcast with schedule, notifications and replay.
15. Create a ticketed virtual premiere/exclusive screening with sale windows, tiers, guest claim and protected playback.
16. Organise a challenge/competition or large-scale show with production collaborators and event controls.
17. Publish an artist/performance event or concert; use only music cleared for the exact intended use.
18. **Create the creator's public Page:** from the creator workspace, create or claim the official Page that audiences see as the creator's public Page. Configure its name/handle, identity/presentation, description, artwork, content and event surfaces, follow/membership actions and public visibility under the canonical Page contract. A Page is the public-facing identity and canonical ownership/permission boundary. The creator may operate an individual creator Page or an eligible organisation/business Page; do not create a parallel "channel" data model. Where the Page represents a registered business/seller or needs business-only capabilities, complete the separate KYB/business verification and seller review for that entity. Invite team members with scoped roles, then test acceptance, role changes, revocation and owner protections.
19. Review analytics, gifts/tips/subscriptions/VOD/ticket revenue, reserves, refunds and payout state.
20. Execute payout only when eligibility, cleared funds, compliance and provider capability are verified; reconcile provider and ledger.
21. Operate the creator organisation with recurring content, events, collaborators and audience continuity.
22. Repeat core viewer/creator journeys across web/PWA/native, including failure, recovery and denied-access cases.

## 13. Product boundaries and exclusions

**In scope:** viewer-first identity, creator progression, short-form, vlogging, livestreaming, IRL, multi-guest, VOD/paid VOD, films/series, artist performances/concerts/tours, rights-managed creator music library, challenges/shows, recurring faith programming, community, tickets, screenings, memberships, subscriptions, gifts, tips, Pages, teams, organisation, analytics, settlement and native/web continuity.

**Out of current scope:** music publishing, label administration and music-rights ownership business; live shopping and physical product sales during livestreams; physical product commerce/storefront inventory as an Obi requirement. Reconsider only through explicit founder-approved scope change.

## 14. Architecture reconciliation rules

Obi tests existing DeGame; it does not authorize parallel systems:
- One canonical user/Auth identity and progressive capability grants.
- One canonical Creator onboarding/review and verification process.
- One canonical Page/organisation and RBAC model.
- One canonical catalogue, media pipeline, rights/QC and publishing lifecycle.
- One canonical live/event/recording/replay lifecycle.
- One canonical ticket, checkout, payment, entitlement and refund path.
- One canonical wallet and immutable ledger.
- One canonical notification/outbox and delivery preference model.
- One provider registry/Vault and typed capability adapters.
- One shared web/native API contract and account lifecycle.
- No provider/vendor/project/credential/host/URL hardcoding in product/domain logic.
- No parallel Auth, wallet, ledger, ticketing, subscription, gift, media catalogue or creator account.
- Preserve the existing Supabase project/Auth as current implementation adapter. This case study authorizes no new project, production DDL, migration repair/history mutation or production reset.
- Do not change migration files or apply production schema changes as part of this documentation reconciliation.

Existing contracts remain authoritative for exact semantics. This case study composes them and identifies gaps; it does not override ADRs or adopt conceptual schema proposals.

## 15. Coverage and verification

Obi is the primary cross-product acceptance spine, not the only acceptance suite. Every scenario step maps to user capability/authorization, route/screen and API, domain service and canonical persistence, provider capability/status, positive/denied/failure/timeout/retry/idempotency/recovery tests, audit/analytics provenance and web/PWA/native coverage.

Use statuses NOT_AUDITED, SOURCE_ONLY, PARTIAL, BLOCKED and VERIFIED. Never mark the journey complete from UI/source presence, mocks, build or CI alone. External rights, payment, email, media, push, DNS and distribution dependencies must be explicit.

Independent suites additionally cover guest viewers, ordinary viewers, creators without organisations, organisation owners/members, moderators, partners, administrators, age-restricted content where lawful, accessibility, security abuse, concurrency, provider outages, financial disputes/refunds, privacy/deletion and disaster recovery.

## 16. Execution strategy

The current Source-of-Truth Reconciliation remains the execution authority. Obi does not bypass current baseline, mobile-source audit or A2 migration-recovery gates. Keep the current queue cursor until prerequisites are honestly dispositioned.

After baseline gates, implement and verify one vertical slice at a time in dependency order, reusing existing queue items:
1. Viewer identity/profile/session and progressive capability model.
2. Viewer discovery/follow/watch/library.
3. Checkout, tickets, receipts, claim/recovery and entitlements.
4. Protected playback, live/replay and media lifecycle.
5. Community/chat/moderation and supporter interactions.
6. Gifts, tips, subscriptions and ledger-backed monetisation.
7. Creator onboarding, Studio, catalogue, short-form and VOD.
8. Live/IRL, guests, scheduled shows and recording/replay.
9. Paid VOD, premieres, screenings and event monetisation.
10. Music rights/library and performance-event gates.
11. Pages, teams, organisation, badges and milestones.
12. Analytics, payout/reconciliation and operations.
13. Native parity, deep links, push, OTA and release/device acceptance.

A slice may run earlier only if the authoritative queue marks it independent and prerequisites are satisfied. Record links/evidence in QUEUE, STATE, LEDGER and NAV_MAP. Never call DeGame ready until the complete release gate passes.

## 17. Definition of Obi completion

Obi is complete only when every in-scope scenario has an implemented real journey connected to canonical domain/persistence; correct server authorization, tenant isolation, rights and entitlements; verified positive and negative/failure/recovery behavior; financial conservation and ledger reconciliation; rights/QC/moderation/operational safeguards; cross-device behavior proven on supported runtimes; exact-commit T1–T5 + PG evidence and read-back; and no unresolved P0/P1 defect or unowned external dependency.

**Obi complete is not synonymous with DeGame production-ready.** DeGame additionally requires independent persona coverage, full security/accessibility/performance/resilience, legal and operational readiness, restore/recovery, domain/runtime verification and formal release GO/NO-GO.

## 2026-12-19 — 17-screen + Obi end-to-end execution mandate

The founder confirms all 17 reference screens are in scope and must be tackled end to end alongside Obi's 22-step journey. Canonical screen inventory: (1) Home/discovery; (2) Event/premiere details; (3) Checkout/seat selection; (4) Live viewing room (M06/M07 one implementation); (5) Personal Creator storefront; (6) Organisation Page storefront; (7) Creator/Page membership and upgrade; (8) Film/series creation; (9) Event creation; (10) Live broadcasting setup; (11) Studio control room; (12) Creator dashboard; (13) Organisation dashboard; (14) Team/permissions; (15) Earnings/wallet/financial management; (16) Admin Mission Control; (17) Verification/moderation/platform management. The route audit remains authoritative for exact source routes and gaps.

These are connected compositions over canonical identity, catalogue, event, media, rights/QC, commerce, ticket/pass, entitlement, playback, community, creator onboarding, Page/team, verification, notifications, providers and financial contracts—not disconnected mockups. Map all 22 Obi steps to relevant screens and backend contracts. Each screen requires reference fidelity at desktop/mobile, real data/actions, server authorization, persistence/read-back, truthful loading/empty/pending/failure/timeout/retry/denied/revoked/expired states, accessibility and applicable ADR-017 T1–T5 + PG evidence. Obi is the integration spine, not a substitute for independent persona, safety, security, abuse, scale, legal/rights and release coverage.

Use Premiere Night tokens: dark-charcoal foundation, Admin-configurable `brand.primary`, red LIVE/critical semantics and restrained gold premium accents. No fabricated metrics, static QR/pass, mock transactions, unconnected controls, duplicate domain systems or vendor hardcoding. This programme remains behind current baseline/mobile/A2 gates; no screen or Obi step is certified by this scope entry.


## 2026-12-19 — Founder-approved implementation activation under ADR-021

The earlier execution-strategy language requiring Obi to wait for the complete baseline/mobile/A2 gates is superseded by ADR-021 for independent slices. Begin the 22-step journey now, in dependency order, over existing canonical contracts. Baseline, migration-history and mobile audits continue in parallel; they are not blanket blockers. A real missing contract, authorization flaw or unsafe production migration blocks only the affected step/slice. The 17-screen route audit is the screen-to-route map; every slice must map to one or more Obi steps and preserve one canonical identity, catalogue, ticket, entitlement, wallet, ledger, media, Page and provider system.

Initial active mapping:
- Screen 1 Home/discovery → Obi step 1 (discover DeGame), with discovery/follow/watch capabilities supporting steps 2–4.
- First source commit: `a23036f4701ba1164bd2966a168c20c0a51a9f50` removes the hardcoded external hero fallback and uses canonical catalogue artwork or a local gradient. This is PARTIAL/UNVERIFIED, not completion of Obi step 1.
- Next eligible implementation work proceeds through viewer discovery, event detail, viewer identity/profile and follow/watch surfaces using inspected existing APIs/schema. Do not fabricate public Creator/Page identity or access; Page storefront remains dependent on its canonical Page ownership/publication contract.
- ADR-017 T1–T5 + PG applies to every slice. Live DB verification is read-only/non-destructive; DB migrations, when required and safe, are applied in the same slice as code under ADR-021. No disposable database workflow.


### Page authenticity and badge rules

A Page is separate from its owner's personal account. Its owner may request the grey LinkedIn-style authenticity indicator. The review is KYB/company verification and includes approval of the Page's company payout account before the Page can sell tickets or withdraw. The grey indicator means the represented organisation/Page has passed that review; it is not granted merely because an individual creator was approved, a subscription was paid or a Page was created. An employee/team member may show verified workplace affiliation only while actively belonging to a verified Page.

Keep Trust, Paid and Merit distinct. Trust covers Identity Verified, Page Verified and Team Member Verified. Paid covers DeGame Plus and Studio Pro. Merit covers Partner, Top Creator, Top Organizer and Rising Star/earned recognition. One contextually selected badge appears beside a name in chat/comments; the full applicable set appears on the profile/Page. Milestone tracks are Audience, Tickets, Live and Watch, each Bronze/Silver/Gold/Diamond; virtual plaques precede reviewed physical fulfilment. Creator progression is Creator → Affiliate → Partner. Affiliate/referral participation also applies to fans/promoters referring ticket buyers; credit settles only after verified ticket payment and reverses on refund/chargeback.

### DeGame's commercial role

DeGame provides the platform and ticketing infrastructure; it is not the seller of the event or other goods/services. The creator/organiser/Page is the seller of record and the public ticket/receipt surface must identify **Sold by [verified legal name]**. A Page cannot activate ticket sales or withdrawals until KYB/company review and its company payout account are approved. Do not create a general goods/services marketplace or make DeGame the merchant. Reconcile legacy paid-VOD wording against this ticketing-only commercial boundary before implementing any paid digital-content purchase flow.

## Founder-approved Page destination architecture — 2026-12-29

DeGame's public creator/organisation destination is Page, not Channel. It combines the strongest YouTube public-media destination capabilities (video catalogue, Shorts, collections, community) with Twitch/Kick live capabilities (live player, chat, schedule, VODs, clips, follows and memberships), extended by films/series, podcasts, events and ticketing. Capability-aware Page sections are Home, Videos, Live, Events and About. Shorts, clips, podcasts, films/series, episodes, replays, collections, premieres and screenings are contextual content types, filters or collections, not compulsory fixed Page tabs. Page header includes identity/artwork, name/handle, description, relevant Trust indicator, Follow, eligible Membership and Share actions. Studio is the management environment.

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

Obi scenario extension: Obi schedules a creator activity and sees its countdown; for a ticketed Event, Obi buys/receives a live-access ticket, returns on event day, and enters the live broadcast after the organiser starts it. Obi's same ticket is checked against the live session; after the stream, Obi can access the replay only if the ticket's terms include it or Obi acquires the separate replay/VOD entitlement. Include late start, no broadcast, refund and reconnect branches.
