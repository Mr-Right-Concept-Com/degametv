# DeGame Architecture Decision Register

**Purpose:** Record durable product-specific architecture decisions. Preserve superseded decisions; never silently rewrite history.  
**Product:** DeGame | **Domain:** `degame.tv`

## ADR-001 — Canonical domain systems must be reused; no duplicates
**Status:** Accepted baseline principle; implementation conformance not yet audited.  
Canonical catalogue, event, ticket, payment, entitlement, wallet, ledger, settlement, notification and provider systems must be reused.

## ADR-002 — Creator/Business Studio access is approval-gated
**Status:** Accepted baseline principle; implementation conformance not yet audited.  
A creator or business receives Studio access only after applicable registration, application, verification and approval.

## ADR-003 — Payment-confirmed access and provider-confirmed live lifecycle
**Status:** Accepted baseline principle; implementation conformance not yet audited.  
Payment-confirmed entitlements only; provider-confirmed live lifecycle; signed webhook/status reconciliation; protected playback; no fake integrations or fabricated revenue/views.

## ADR-004 — Providers, domains, branding and credentials are configuration
**Status:** Accepted baseline principle; implementation conformance not yet audited.  
No hardcoded provider credentials, brand accent, provider selection or domain policy.

## ADR-005 — Portability and evidence-based production claims
**Status:** Accepted baseline principle; implementation conformance not yet audited.  
Preserve portability of customer content/data and do not claim production readiness without end-to-end evidence.

## ADR-006 — Canonical product name is DeGame; primary domain is degame.tv
**Status:** Accepted — founder confirmed 2026-12-15.  
**Context:** Product was previously referred to as DeGameTV in conversation and technical repo naming. Founder clarified that the product is DeGame and the primary domain is `degame.tv`, analogous to a product name and its web domain.  
**Decision:** Public brand, product documentation, UI copy and marketing use **DeGame**. `degame.tv` is the primary domain. Existing repository slug `degametv`, database identifiers and legacy routes may remain technical identifiers until a safe migration is justified.  
**Consequences:** Update product-facing control documents and new design/specification work. Do not mass-rename technical identifiers without dependency analysis.  
**Verification:** Documentation change only; runtime brand/domain configuration remains unverified.

## ADR-007 — Official experience direction is “The Premiere Night”
**Status:** Accepted — founder confirmed 2026-12-15.  
**Decision:** DeGame's product experience is event-led: time and lifecycle state are primary; one canonical ticket appears everywhere; guest-first checkout; creator-led title/event microsites inside a consistent DeGame frame; dark cinema base with warm accents.  
**Visual direction:** Afro-modern cinematic premium: cinematic first, Afro-modern identity second, restrained electric-live energy third. Brand accents are runtime-configurable; semantic LIVE/premium/safety states remain accessible and consistent.  
**Consequences:** Design and UX work must follow `docs/product/DESIGN_SYSTEM_PREMIERE_NIGHT.md`. Current UI conformance is not certified.

## ADR-008 — Homepage is an automatically adaptive mix
**Status:** Accepted — founder confirmed 2026-12-15.  
**Decision:** Homepage priority adapts to real events and curation: Live Now during major live moments, premiere countdown when a major premiere approaches, balanced mix when multiple moments matter, and catalogue/upcoming/replay discovery during quieter periods. Signed-in personalisation is permission- and preference-aware.  
**Consequences:** No permanently Live-first or Premiere-first homepage; no fabricated activity metrics.

## ADR-009 — One authenticated application shell with three entitled modes
**Status:** Accepted — founder confirmed 2026-12-15.  
**Decision:** Watching, Studio and Admin are modes within one application shell. Only entitled modes appear. Shared identity, navigation, design tokens and notification contracts remain unified. Desktop sidebar and mobile navigation adapt by device.  
**Consequences:** Consolidate journeys and route aliases only after source/schema dependency mapping; do not create three disconnected apps.

## ADR-010 — Guest-first checkout and canonical ticket everywhere
**Status:** Accepted — founder confirmed 2026-12-15.  
**Decision:** Eligible guest purchase must not require registration before payment. One canonical ticket/pass is represented in email, event page, My Seats and supported mobile clients. Account claim requires verified identity and must not duplicate or silently merge accounts.  
**Consequences:** Secure links, payment reconciliation, entitlement enforcement, expiry, device/territory limits and email recovery are required. Current implementation requires audit.

## ADR-011 — One financial truth: wallet, immutable ledger, settlement and gifting
**Status:** Accepted baseline and reaffirmed 2026-12-15.  
**Decision:** One canonical wallet, immutable ledger and settlement/payout engine; one universal gifting/tipping engine. Purchased coins remain distinguishable from promotional/earned rewards. All commercial flows reconcile to canonical financial contracts.  
**Consequences:** No parallel wallet, balance table or financial journal. Existing systems must be inspected before migrations.

## ADR-012 — Capability-based provider independence
**Status:** Accepted baseline and reaffirmed 2026-12-15.  
**Decision:** Video, payments, KYC/KYB, email, storage, CDN, DNS, AI and external social/live platforms are replaceable providers behind capability-based server-side adapters and Vault/secret references. External integrations are optional, not product dependencies.  
**Consequences:** Capability support, credentials, quotas, legal/contract status, health and end-to-end proof must be recorded per provider.

## ADR-013 — Competitor capability parity without product imitation
**Status:** Accepted — founder confirmed comprehensive competitor benchmarking 2026-12-15.  
**Decision:** Benchmark relevant capabilities against Netflix/VOD leaders, Twitch, Kick, Spixie and YouTube Live. Build capability parity where relevant while preserving DeGame's own USP. Do not copy proprietary branding, UI, algorithms, commercial terms or unavailable APIs. Report parity by capability with evidence, not blanket claims.  
**Consequences:** Maintain `docs/product/COMPETITOR_BENCHMARK.md` and periodically refresh capability/policy/API comparisons.

## ADR workflow

Each new ADR must include: ID, title, status (proposed/accepted/rejected/superseded), date, context, decision, alternatives, consequences, security/data implications, migration/rollback plan, owner approval where required and verification evidence.

## Decision rules

- A baseline principle or accepted product decision is not proof that code conforms.
- Do not approve irreversible migrations without recovery and reconciliation plans.
- External provider activation requires credentials, account setup, legal/rights clearance where applicable, health proof and end-to-end evidence.
- Resolve conflicts before implementation; link the resulting ADR from affected specifications and queue items.


## ADR-014 — Main-only execution; no new branches or pull requests
**Status:** Accepted — founder confirmed 2026-12-15.  
**Context:** Founder requires all implementation to be performed directly on the canonical `main` branch, with no new feature branches or pull requests.  
**Decision:** All future source, test, migration and control-document changes are committed directly to `main` in small, verified slices. Existing PRs and branches are legacy reconciliation inputs only. Never bypass branch protection or force-push; if direct main writes are blocked, stop and report the precise restriction rather than silently creating a branch/PR.  
**Consequences:** Existing PR #3 was superseded by a direct main commit and closed. PR #2 must be reconciled feature-by-feature; its draft status and large historical diff do not justify wholesale merge.  

## ADR-015 — Independently deployable frontend, backend and marketing surfaces
**Status:** Accepted — founder confirmed 2026-12-15.  
**Context:** Founder wants marketing pages to be independently hosted and connected to DeGame's backend in the same general way that a hosting storefront can connect to a separate billing/provisioning system.  
**Decision:** Marketing/CMS, viewer web/PWA, Studio and Admin are independently deployable clients of a stable, versioned DeGame API and event bridge. Backend domain services own business truth. The frontend uses runtime public configuration and typed DeGame clients; no business-critical browser database access or vendor-specific SDK coupling. A CMS may render public content and initiate checkout but cannot mark payments successful, issue tickets or own financial/entitlement state. WordPress/WHMCS or any other CMS/billing platform remains an optional replaceable client integration, never a core dependency.  
**Consequences:** Implement the migration defined in `docs/product/FRONTEND_BACKEND_BRIDGE.md`; preserve current auth/realtime/data behavior while moving one journey at a time. Independent deployment is not considered complete until cross-origin, auth, CORS, contract and real E2E tests pass.  


## ADR-016 — Database, persistence and every external vendor remain behind DeGame-owned adapters
**Status:** Accepted — founder reaffirmed 2026-12-15.  
**Context:** Founder requires zero provider-specific hardcoding not only in UI/domain code but also in database functions, triggers, constraints, policies, migration logic and configuration workflows. The database engine, auth, storage, realtime, queue and secrets systems are infrastructure providers too. Current source contains provider-specific payment/email/media/AI branches in Edge Functions; current database contains provider-specific legacy routines and an active guest-checkout provider allowlist.  
**Decision:** All external capabilities, including database/persistence, identity/session, object storage, realtime, queue/workflow, secrets, payment, email, media/video, identity verification, FX, AI, DNS, analytics and distribution, are invoked through DeGame-owned capability ports and isolated adapters. Business workflows and frontend clients must not depend on vendor SDKs, vendor wire formats, vendor URLs, provider-specific SQL rules or vendor-shaped configuration APIs. The canonical Provider Fabric resolves allowlisted adapter implementations from registry configuration; the database stores opaque provider keys, capability bindings and secret references only. Database functions/triggers/constraints must enforce DeGame domain invariants and must not encode a named vendor's API, payload, signature, response or fixed allowlist. The current Supabase/Postgres/Auth/Storage/Realtime implementation remains the active infrastructure adapter during a staged migration; do not perform a blanket rewrite or weaken RLS/transactional guarantees.  
**Consequences:** Extend the Provider Fabric with persistence/database, identity/session, storage, realtime, queue and secrets ports. Move current inline Paystack/Stripe/Flutterwave/Resend/AWS/Gemini handling into isolated adapters; migrate SQL routines only after caller mapping and exact migration-history reconciliation. Existing `service_provider_bindings` and Vault remain the canonical provider control plane; do not create duplicate registries. Legacy provider tables/functions remain read-only compatibility surfaces until safe retirement is proven.  
**Security/data implications:** No secret values in DB business records; no arbitrary adapter import or dynamic SQL from DB values; preserve server-side authorization, RLS/RBAC, tenant isolation, idempotency, immutable financial truth, audit and safe failure behavior. A database provider switch requires tested schema compatibility, transactional semantics, backup/restore and data portability; it is not a runtime failover decision for an in-flight transaction.  
**Migration/rollback:** Inventory every consumer, define ports/contracts and adapter conformance tests, implement one capability family at a time behind compatibility facades, verify two adapters in tests where feasible, retain rollback paths and legacy reads until cutover evidence exists. No production DDL, migration repair, provider activation, secret rotation or deployment without explicit approval.  
**Verification:** Current implementation is not yet compliant; evidence and confirmed gaps are recorded in `docs/audits/2026-12-15-provider-migration-reconciliation.md`. This ADR establishes the target invariant; it does not mark the refactor complete.
