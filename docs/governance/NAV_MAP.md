# DeGame — Product Navigation and Implementation Map

**Product:** DeGame  
**Primary domain:** `degame.tv`  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Status:** Initial governance map. The target experience is specified; current source locations, routes, schema and provider wiring must be populated and verified from the current repository. This document does not assert that target routes or services already exist.

## Authoritative target documents

- [Autonomous Engineering Master Prompt](../MASTER_PROMPT.md)
- [Product Governance Control Index](CONTROL_INDEX.md)
- [Product Constitution](PRODUCT_CONSTITUTION.md)
- [Architecture Decision Register](ADR_REGISTER.md)
- [Master Product Specification](../product/MASTER_PRODUCT_SPEC.md)
- [The Premiere Night Design System](../product/DESIGN_SYSTEM_PREMIERE_NIGHT.md)
- [Competitor Benchmark](../product/COMPETITOR_BENCHMARK.md)
- [Architecture and Domain Contracts](../product/ARCHITECTURE_DOMAIN_CONTRACTS.md)
- [Verification Protocol](VERIFICATION_PROTOCOL.md)
- [Strategic Roadmap](ROADMAP.md)
- [Ordered Execution Queue](QUEUE.md)
- [Current Development State](STATE.md)
- [Implementation and Evidence Ledger](LEDGER.md)

Read root `AGENTS.md`, README, product-specific build standards, audit reports and detailed specifications as well. Existing product documents remain authoritative in their domain unless superseded by an accepted ADR.

## Target application experience (not verified current routes)

The product target has one application shell with three entitled modes:
- Watching — public discovery, My Seats, playback, tickets and channels.
- Studio — creator/business Control Room.
- Admin — Mission Control.

Public route concepts include Home, Explore, Cinema, Live, Channels, Following, Clips, Search, title/event microsites and secure watch rooms. Authenticated concepts include My Seats, Studio and Admin. These are target concepts only. Map existing routes and preserve aliases before changing routing.

## Product surfaces and routes — current implementation inventory

| Surface / journey | Current route or entry point | Main UI/components | Backend/API | Data contracts | Tests | Status / evidence |
|---|---|---|---|---|---|---|
| To be inventoried from source | TODO | TODO | TODO | TODO | TODO | Not yet audited |

## Frontend and application architecture

| Capability | Source paths | Entry points | Shared contracts | Status / evidence |
|---|---|---|---|---|
| Application shell and routing | TODO | TODO | TODO | Not yet audited |
| Watching / My Seats | TODO | TODO | TODO | Not yet audited |
| Authentication and guest claim | TODO | TODO | TODO | Not yet audited |
| Creator/Business onboarding | TODO | TODO | TODO | Not yet audited |
| Studio / guided Create | TODO | TODO | TODO | Not yet audited |
| Live room / player | TODO | TODO | TODO | Not yet audited |
| Community / moderation | TODO | TODO | TODO | Not yet audited |
| Admin / Mission Control | TODO | TODO | TODO | Not yet audited |

## Backend, services and execution

| Domain capability | API / function / worker | Service / adapter | Trigger or event | Tests | Status / evidence |
|---|---|---|---|---|---|
| To be inventoried from source | TODO | TODO | TODO | TODO | Not yet audited |

## Database and data ownership

| Database object / schema | Migration source | RLS / authorization | RPC / trigger / function | Consumers | Status |
|---|---|---|---|---|---|
| To be inventoried from connected schema and migrations | TODO | TODO | TODO | TODO | Not yet audited |

## Providers and external dependencies

| Capability | Provider adapter / registry | Secret/config source | Primary / fallback | Health / webhook tests | Status |
|---|---|---|---|---|---|
| Video ingest/transcoding/CDN/storage | TODO | TODO | TODO | TODO | Not yet audited |
| Payments/payouts | TODO | TODO | TODO | TODO | Not yet audited |
| KYC/KYB | TODO | TODO | TODO | TODO | Not yet audited |
| Email/SMS/push | TODO | TODO | TODO | TODO | Not yet audited |
| Twitch/Kick/YouTube | TODO | TODO | TODO | TODO | Not yet audited |
| DNS/custom domains | TODO | TODO | TODO | TODO | Not yet audited |
| AI/analytics/anti-abuse | TODO | TODO | TODO | TODO | Not yet audited |

## Tests, CI and deployment

| Layer | Location / command | Coverage | Last verified SHA | Result |
|---|---|---|---|---|
| Unit / integration | TODO | TODO | Not yet verified | TODO |
| Browser / application E2E | TODO | TODO | Not yet verified | TODO |
| Accessibility / security | TODO | TODO | Not yet verified | TODO |
| CI workflows | TODO | TODO | Not yet verified | TODO |
| Deployment / runtime | TODO | Not yet verified | Not yet verified | TODO |

## Maintenance rules

1. Populate this map during mandatory baseline preflight using actual source, database and CI evidence.
2. Link every queue slice to the paths and contracts it touches.
3. Update this map in the same run as any route, API, service, database object, provider, worker, test or deployment change.
4. Do not invent paths, routes, provider bindings or database objects. Use `NOT_FOUND`, `NOT_CONFIGURED`, or `NOT_VERIFIED` accurately.
5. Link each material row to relevant queue IDs, ADRs, migration IDs, tests and ledger entries.
6. This map describes current verified topology, not intended functionality. Target experience lives in the product specifications.
