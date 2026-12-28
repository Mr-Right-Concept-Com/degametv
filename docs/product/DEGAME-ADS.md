# DeGame Ads — First-Party Advertising Product Boundary

- **Status:** Official product boundary accepted 2026-12-28.
- **Ownership:** DeGame Ads is a first-party DeGame product and revenue system.
- **Architecture:** Provider-independent; no mandatory dependency on Google Ad Manager, Meta Ads, TikTok Ads or another external ad network.

## Product surfaces

1. **Live Ads** — pre-roll, mid-roll, picture-in-picture where supported, overlays, sponsored segments and event sponsorship placements.
2. **Video Ads** — pre-roll, mid-roll, post-roll and sponsored video placements.
3. **Feed Ads** — clearly labelled sponsored content, promoted creators and promoted live/event cards.
4. **Display Ads** — banners, cards and contextual placements across approved product surfaces.
5. **Creator Sponsorships** — direct brand/creator campaign matching, agreements, deliverables and attribution.
6. **Marketplace Ads** — paid promotion of eligible businesses, products, services and events.

## First-party modules

- **Advertiser Studio:** advertiser onboarding, business verification, campaign authoring, creative upload, targeting, placements, budgets, pacing, pause/resume, invoices and analytics.
- **Campaign & Inventory Service:** campaign state, inventory catalogue, placement eligibility, reservation, pricing and frequency caps.
- **Ad Decision Engine:** selects eligible DeGame campaigns using context, consent, age/safety policy, placement, pacing, budget and frequency constraints. It must return a reasoned no-fill result when no eligible ad exists; never fabricate an ad or impression.
- **Ad Delivery:** signed creative delivery, insertion/orchestration for live/video/feed/display, client/server measurement hooks and deduplicated events.
- **Measurement & Attribution:** impression, viewability, completion, click, conversion, invalid traffic and campaign outcomes with auditable event identity.
- **Creator Monetisation:** contractual revenue share, sponsorship payments, eligible inventory attribution, creator statements and settlement inputs.
- **Ad Operations/Admin:** advertiser approval, creative review, policy enforcement, campaign suspension, fraud investigation, pricing configuration, refund/dispute review and audit.

## Domain boundaries

- DeGame Ads owns advertisers, campaigns, creatives, ad groups, placements, targeting policy, delivery decisions, measurement events, attribution and campaign reporting.
- Existing DeGame identity, business verification, payment, wallet, ledger, settlement, notification, storage and provider-fabric capabilities are reused. No parallel wallet/payment/settlement ledger is introduced.
- Live Ads integrate with DeGame Live through a stable placement/ad-break contract; Video Ads integrate with the media playback pipeline; Feed/Display Ads integrate through product-owned placement slots. The Ad Decision Engine must not be embedded separately into each surface.
- Creator earnings are derived from validated and deduplicated attribution events and campaign terms. Do not pay on unverified client-reported impressions or clicks.
- Targeting is privacy-conscious, consent-aware, age-appropriate and frequency-capped. Sensitive traits are not inferred or used as targeting segments. Sponsored content is clearly labelled.

## Provider independence

DeGame Ads must be able to create, approve, select, deliver and measure its own inventory without Google Ad Manager, Meta Ads or TikTok Ads. Those services may later be optional integrations for explicitly requested external campaign import/export or demand connectivity, behind separate adapters. They are not required at runtime and never become the source of truth for DeGame campaigns, ad decisions, impression records, attribution or creator revenue.

## Delivery roadmap

1. Advertising foundation: advertiser identity, campaign/inventory schema design, pricing, policy and Ad Decision Engine.
2. Advertiser Studio: campaign creation, creative review, budget management and reporting.
3. Creator Monetisation: contracts, revenue attribution, statements and settlement integration.
4. Native placement delivery: feed/display/video and then live ad-break integration.
5. Measurement and intelligence: fraud controls, attribution, pacing and optimization.

No production schema, ad delivery or billing integration is authorized by this product-boundary document alone.
