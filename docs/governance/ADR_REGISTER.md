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


## ADR-017 — Risk-proportionate independent verification; CI is non-authoritative

**Status:** Amended and accepted by founder instruction — 2026-12-31. This amendment supersedes the original per-slice T1–T5 + PG stop-the-line requirement. The original rationale against false verification and unsafe releases remains in force.
**Scope:** All implementation, database, integration, operational and release work across DeGame.
**Duration:** Active until superseded by a later accepted ADR or founder decision.

**Context:** The original rule made every implementation slice wait for the complete T1–T5 + PostgreSQL evidence set, even when a change was isolated to documentation, presentation, frontend behavior or a test. This coupled unrelated work to unavailable runtime/database access and unnecessarily blocked product development. DeGame must retain evidence-based claims, server-side security, database integrity and production safety.

**Decision:**
1. Verification is risk-proportionate and scoped to the surfaces a slice can affect. T1 source/diff read-back and an explicit verification record apply to every code slice. T2 static checks apply as relevant to every code slice. T3/PG is mandatory only when a slice changes or relies on database schema, migrations, SQL, RLS, grants, database functions, persistence semantics or data contracts. T4 functional and authorization tests apply to affected behavior and risk. T5 runtime/E2E applies when runtime behavior, integration, navigation, deployment or user journeys are changed and an authorized runtime is available.
2. A slice may proceed to the next independent or dependent development slice with status `IMPLEMENTED`, `PARTIALLY VERIFIED`, `BLOCKED` or `UNVERIFIED`, provided known risks, missing evidence, affected surfaces and dependencies are recorded. A blocked slice does not block unrelated work. A dependent slice may proceed only if assumptions/contracts are explicit and it does not represent unverified behavior as working.
3. `VERIFIED` means every applicable check for that slice passed. `PRODUCTION-CERTIFIED` is a separate, higher release disposition requiring all applicable security, database, authorization, runtime, operational and release gates. Missing evidence is never a pass.
4. T1–T5 remain a verification vocabulary, not a mandatory five-layer ceremony for every change. The protocol defines applicability and minimum checks by risk tier: documentation/non-executable; isolated UI/client; application/API; identity/authorization/tenant boundary; database/migration; financial/provider/production operations.
5. PostgreSQL verification is required for database-affecting work. Use the canonical database or an expressly authorized environment consistent with current database governance. Never use production customer, identity, wallet, payment, ticket, entitlement, creator or financial records as fixtures. No production DDL, migration-history repair, destructive operation or data mutation without explicit founder approval. If safe evidence cannot be obtained, mark the DB portion BLOCKED and continue only independent work that does not assume it.
6. Security-critical changes (authentication, authorization, tenant isolation, secrets, payments, payouts, moderation enforcement) require positive and negative server-side tests before they are marked VERIFIED. UI visibility is not authorization.
7. GitHub Actions, OIDC, Vercel and other external CI/deployment signals are supplementary evidence; neither green nor red remote status alone establishes correctness. Execute relevant checks independently where feasible and record external signals as context.
8. Stop-the-line applies to unsafe changes, failed critical checks, unresolved contract conflicts and production promotion—not unrelated development. A failed check blocks only the affected slice and its dependents unless it reveals a systemic release/security risk.
9. Every slice records exact commit, paths, applicable checks, commands/results, evidence references, limitations, status and next action. One-file-per-commit and governance ledger/state updates remain in force where required.
10. This amendment does not authorize production deployment, production DDL, payment/payout activation, provider activation, DNS/secrets changes, destructive operations or separately approval-gated actions.

**Consequences:** Product development can continue across independent surfaces. Database and security work retain stronger evidence gates. Work can be implemented without being misrepresented as verified or production-ready. The detailed matrix and templates live in `docs/governance/VERIFICATION_PROTOCOL.md`.

## ADR-018 — Production-derived baseline for local disposable replay

**Status:** Accepted — founder/repository owner explicitly authorized 2026-12-17.
**Scope:** Establish a reproducible local Supabase/PostgreSQL starting schema for DeGame feature development.
**Context:** The repository contains 278 historical migration files, and their lexical replay order does not reliably reproduce the current canonical schema. The existing reconciliation gate blocks local database rebuilds. The founder authorized a new baseline sourced from the canonical project's current schema, with no production reset or DDL.

**Decision:**
1. Move, do not delete, all existing SQL files from `supabase/migrations/` into `supabase/migrations_legacy_archive/`. Preserve their bytes and names; do not rewrite their contents.
2. Authenticate and link the existing canonical project only to pull its current schema read-only. With the installed Supabase CLI 2.75.0, use `supabase db pull --linked` (the CLI does not support `--remote`).
3. Keep exactly one generated baseline migration in `supabase/migrations/`. This baseline is the local disposable replay starting point and a snapshot of the pulled schema; it does not replace the archived historical record.
4. Verify the baseline with `supabase db reset` against the local disposable Docker database only, then query that local PostgreSQL database for `public.create_creator_submission(jsonb)` and the required metadata fields.
5. This decision supersedes the historical reconciliation gate only for local development rebuilds. It does not reconcile or rewrite remote migration history, authorize `db push`, migration repair, production DDL, or use of the baseline to deploy to production. Future production changes still require a separately reviewed, forward-only migration strategy.

**Alternatives considered:** (a) continue replaying all historical files lexically — rejected because the clean replay is blocked by ordering/guard mismatches; (b) delete old files — rejected because it destroys audit history; (c) change production schema or migration history — rejected as unauthorized and unnecessary.

**Consequences:** Local fresh database rebuilds use the current schema baseline. Historical migrations remain available for audit in the archive but are not run by the local CLI's default migration scan. Source changes and the baseline must be committed on `main`; existing user changes must remain untouched. Single-file commit discipline and verification evidence requirements remain in force.

**Security/data implications:** The remote operation is schema read-only and uses the existing canonical Supabase project/Auth; no credentials are committed or placed in source. `db reset` and verification are confined to the local disposable database. Do not run `supabase db push` from this baseline.

**Migration/rollback plan:** Git history and the archived files preserve the original migration sources. If local reset fails, stop and retain the archive; do not weaken guards or modify production. A future rollback must restore a reviewed migration directory through new commits and rerun local verification; never restore by mutating remote history.

**Verification evidence:** `supabase db pull --linked` was blocked by the remote/local migration-history mismatch and generated no baseline; no migration repair was run. The read-only `supabase db dump --linked --schema public` fallback generated the schema snapshot used by [20261217135129_production_schema_baseline.sql](../../supabase/migrations/20261217135129_production_schema_baseline.sql). Commit `cdc90b8c42f7545d59bb4f9fb1847032da7da117` replays locally with `supabase db reset --local` (exit 0), and `supabase db diff --local --schema public` reports no schema changes. Direct local PostgreSQL read-back confirms `public.create_creator_submission(jsonb)` and all four requested metadata fields. PostgreSQL lint and the existing SQL security suite fail on existing schema/fixture assertions; therefore the slice is PARTIALLY_COMPLETED, not VERIFIED. No production DDL, data change, migration repair or `db push` was performed. Detailed evidence is in [LEDGER.md](./LEDGER.md).


## ADR-018 — TanStack Start and Router as the DeGame frontend runtime
**Status:** Accepted target architecture; implementation in progress — 2026-12-17.  
TanStack Start/Nitro owns the server runtime and TanStack Router owns all incoming URL/file-route matching. The migration preserves existing product domains and uses a temporary React Router memory adapter only for page-component compatibility. Protected routes are never statically prerendered. Full decision, evidence and remaining work: [ADR-018](../architecture/ADR-018-TANSTACK-START-MIGRATION.md).

## ADR-020 — DeGame-controlled Expo update governance (OTA)
**Status:** Accepted architectural constraint; implementation design OPEN. **Date:** 2026-12-18.

**Context:** DeGame OTA must be controlled by DeGame and independent of Lovable or a mandatory single update-hosting vendor. Required capabilities: signed manifests/assets, integrity validation, app/runtime compatibility floor, channels/cohorts, staged rollout, kill switch, rollback and audit. OTA cannot replace native binary distribution for native code, permissions or dependency changes.

**Decision:** DeGame owns update trust policy, release authorization, signing-key custody, compatibility decision, rollout state and audit. Expo client may implement a compatible update protocol; hosting/storage/edge distribution are replaceable adapters. Signing private keys remain server-side in approved secret management; clients receive public verification material. Apply only after signature/integrity, app/runtime compatibility and rollout eligibility checks. DeGame must halt rollout and roll back to a compatible known-good release. Native runtime incompatibility requires a new store/binary release.

**Open:** Fully DeGame-operated Expo Updates Protocol server versus compatible distribution adapter; manifest/version details; cryptographic algorithm/key rotation; storage/CDN; deployment automation; cohort percentages and rollback thresholds. Require threat model, protocol review, cost analysis and implementation design before code/provider selection.

**Consequences:** No Lovable update service, fixed third-party update host or hardcoded provider URL. No unsigned custom updater or compatibility bypass. OTA and app-store binaries are coordinated but separate release tracks. Test tamper/invalid signature, downgrade, wrong runtime, interrupted/offline download, staged rollout, kill switch and rollback on physical iOS/Android.

**Verification:** Architecture constraint only; no OTA code, keys, service, deployment or device tests implemented.


## ADR-021 — Live-database-first development and concurrent migration reconciliation

**Status:** Accepted — explicit founder direction, 2026-12-19.  
**Full decision:** [ADR-021 — Live-Database-First Development and Concurrent Migration Reconciliation](./ADR-021-LIVE-DATABASE-FIRST-DEVELOPMENT.md).

**Decision summary:** GitHub `main` and the existing canonical live DeGame database are the continuously reconciled development pair. Isolated/disposable/ephemeral/branch databases are not the normal development, migration replay or verification workflow. Each DB-affecting feature slice carries its forward-only migration alongside code, applies it to the canonical live database in that same slice, and immediately verifies the live schema, migration ledger, grants, RLS and behavior. Use read-only/non-destructive live verification; never mutate real customer, identity, wallet, payment, ticket, entitlement, creator or financial records for fixtures. Destructive/irreversible actions remain separately approval-gated. Independent 17-screen and Obi slices proceed without waiting for unrelated baseline/mobile/A2 blockers. ADR-017 T1–T5 + PG remains mandatory; destructive fixture checks are marked NOT TESTED/BLOCKED rather than redirected to a disposable database.


## ADR-022 — Build real, test isolated, promote and verify real
**Status:** Accepted — explicit founder direction, 2026-12-20.  
**Full decision:** [ADR-022 — Build Real, Test Isolated, Promote and Verify Real](./ADR-022-BUILD-TEST-PROMOTE-VERIFY.md).

**Decision summary:** Every fix must be implemented in canonical DeGame source, tested in realistic isolated staging/temporary environments, reconciled back into current main, retested against that exact canonical source, promoted promptly through the controlled release process, and verified by live application/database read-back. Temporary isolation is destroyed and its credentials/data cleaned up after evidence capture; permanent staging is retained. No fix may remain only in a fixture, mock or staging environment and be called complete. This supersedes ADR-021's prohibition on isolated testing, but preserves its protections against destructive production testing, unauthorized production mutations and real customer/financial fixture data. Permanent production-architecture-mirroring staging is a required capability, not yet claimed to exist.


## ADR-023 — Live DeGame is the sole operational source of truth; isolation is never a deployment dependency
**Status:** Accepted — explicit founder clarification, 2026-12-20.  
**Full decision:** Recorded in [ADR-022 — Build Real, Test Isolated, Promote and Verify Real](./ADR-022-BUILD-TEST-PROMOTE-VERIFY.md), founder clarification section.

**Decision summary:** Canonical DeGame `main` source and the approved live production runtime/database are authoritative. Isolation, staging, mocks, local databases and PGlite are test-only and must never be required to build, deploy, boot or operate production. Production must never request a connection to an isolated environment. PGlite must never be a production/runtime database dependency. Staging is an independent optional pre-production verifier; it is not a source of truth or deployment prerequisite. Promote the exact canonical source/build, apply approved forward-only production changes through the production path, and verify live read-back. This supersedes any conflicting staging-as-deployment-dependency wording while retaining safe isolation and production mutation controls.


## ADR-024 — Continuous full-stack engineering DNA until launch
**Status:** Accepted — explicit founder direction, 2026-12-21.  
**Full decision:** [ADR-024 — DeGame Continuous Full-Stack Engineering DNA Until Launch](./ADR-024-CONTINUOUS-FULL-STACK-ENGINEERING-DNA.md).

**Decision summary:** Every feature is built and accepted as a coordinated vertical full-stack slice: frontend, typed API, backend/domain logic, persistence/migration, authorization, events/providers, notifications, responsive UX and relevant clients are continuously reconciled. Repair root causes with bounded attempts; prevent dead controls, missing routes, schema/API drift, broken permissions and disconnected integrations. Follow DeGame's Premiere Night design system with Monzo-inspired clarity and Bento-style modularity, adaptive across phone/tablet/desktop. Provider integrations remain vendor-neutral through the existing Provider Fabric/Vault; build adapters and tests before credentials arrive, while provider choice, credentials and activation remain separately authorized. Apply ADR-017 T1–T5 + PG, ADR-022/023 isolation/promotion rules, one-file commits and exact evidence. Production migrations and all risky operations remain governed by existing approval and migration-safety controls. Scope is DeGame's own repository only; the connected Lovable project is explicitly untouched and is not a dependency. Binding until the founder declares DeGame launched or supersedes this ADR.

## ADR-025 — Cost-aware full verification gates
**Status:** Accepted for repository execution policy — 2026-12-21.  
**Full decision:** [ADR-025 — Cost-aware full verification gates](./ADR-025-COST-AWARE-VERIFICATION-GATES.md).

**Decision summary:** The full 90-minute repository verification suite is manual-dispatch-only, not push-triggered. This avoids consuming Actions minutes on every small main commit. The verification threshold is unchanged: a release candidate still requires an explicit full run and all applicable checks. Edge Function deployment remains path-scoped to actual Edge Function source/config changes. Bundle related source and documentation edits into one cohesive commit to avoid repeated deployments. A failed/blocked workflow never counts as PASS.

## ADR-026 — FIRST-PARTY MEDIA SOVEREIGNTY
**Status:** Accepted — founder-approved 2026-12-28.
**Decision:** DeGame Native is the primary media engine (Signaling, SFU, Ingest, TURN, Transcoding, Recording, Playback, Delivery and Media Control). LiveKit, mediasoup, Cloudflare Stream, Mux and other media providers are optional secondary capability adapters selected through Admin Vault/capability registry. New sessions may fail over to a healthy eligible secondary; active sessions remain pinned and require session-aware recovery rather than silent cross-provider migration. live_broadcast_sessions is authoritative for media-room lifecycle; live_streams remains the discovery/screening/ticket compatibility record. DeGame Ads is a first-party provider-independent advertising product and has no mandatory Google Ad Manager, Meta Ads or TikTok Ads dependency.
**Reference:** docs/architecture/ADR-026-FIRST-PARTY-MEDIA-SOVEREIGNTY.md; detailed contracts in docs/architecture/DEGAME-LIVE-3A-CONTRACT-RECONCILIATION.md; Ads boundary in docs/product/DEGAME-ADS.md.


## Production-readiness architecture alignment — 2026-12-31

The [Production Readiness Programme](./PRODUCTION_READINESS_PROGRAM_2026-12-31.md) binds implementation to existing accepted decisions rather than creating parallel architecture. Preserve ADR-026 First-Party Media Sovereignty (DeGame Native primary; external providers optional secondary), ADR-017 independent verification, ADR-021 live-database-first development, ADR-022 build-test-promote-verify, ADR-023 mobile/OTA reconciliation, ADR-024 full-stack engineering DNA and ADR-025 cost-aware gates. Existing provider fabric, database adapter boundary, identity, live, payment, wallet, ticket and entitlement contracts remain canonical. No new ADR is implied by this scope update. If implementation requires a genuinely new durable architecture decision or conflicts with an accepted ADR, stop and add a reviewed ADR before coding that decision.

## ADR-027 — DeGame capability parity, unified experience and Admin CMS/God Mode
**Status:** Accepted — founder confirmed 2026-12-31.

**Context:** DeGame must reach relevant capability parity with Twitch, Kick, YouTube Live and TikTok LIVE while retaining and extending its own event, ticketing, VOD, creator-business, commerce and community capabilities. The product must feel coherent, premium and frictionless; administrators must operate most of the platform without code changes.

**Decision — capability parity:** Maintain an evidence-backed matrix for all four reference platforms. Match relevant outcomes across live creation/ingest, studio/control room, scheduling, discovery, channels, follows/subscriptions, chat, moderation, polls, guests/co-streaming, clips/highlights, replay/VOD, analytics, monetisation, memberships, gifting/tips, notifications, mobile/IRL workflows, safety, rights and operations. Preserve DeGame-native events, screenings, premieres, one canonical ticket/pass, guest-first checkout, ticket-gated live access, same-session free-to-paid transition, replay/VOD commerce, creator/business Pages, wallet/ledger, settlement, first-party media and first-party Ads. This is capability parity, not cloning proprietary systems, branding, algorithms, commercial terms or restricted APIs. Each capability is classified as native, provider-assisted, intentionally different, unavailable/blocked or not implemented, with evidence and policy constraints.

**Decision — experience design:** Evolve The Premiere Night into a unified premium system combining Monzo-inspired clarity, typography, whitespace, confident hierarchy and approachable interactions with responsive bento composition. Preserve DeGame's Afro-modern cinematic identity, event-led time/access model, adaptive homepage, semantic LIVE/premium states and one-ticket-everywhere principle. Monzo is a quality reference, not a UI/brand copy target.

**Decision — Admin CMS/control plane:** Admin is a first-party, WordPress-class content and platform management environment integrated with existing DeGame domains, not a separate CMS or duplicate data store. Target at least 90% of routine content, merchandising, page/layout composition, taxonomy, navigation, metadata, announcements, campaigns, scheduled programming, brand/theme tokens, feature configuration, provider bindings and operational settings to be manageable through authorised Admin workflows without source edits or rebuilds. Include typed schemas, versioned content/configuration, draft/preview/publish/schedule, revision history, rollback, localization where supported, media library, reusable blocks/sections, menus, templates, SEO/metadata, redirects, workflows and audit trails. Business-critical rules remain in domain services and cannot be overridden by CMS content.

**Decision — CRUD and God Mode:** Resources use stable UUID identities, or preserve existing canonical primary keys while exposing stable UUID resource identities; never rewrite live identifiers casually. Admin supports create/read/update/rename/archive/restore, safe delete, clone/recreate, import/export and dependency-aware removal. God Mode is explicitly granted, time-bound and audited—not an authorization bypass. Enforce server-side RBAC/ABAC, tenant/object scope, step-up authentication, reason capture, immutable audit events, sensitive-action confirmation, dual control for high-risk operations, break-glass expiry and rollback/recovery. No secrets in CMS, ordinary tables, logs or browser state.

**Rejected:** competitor UI copying; WordPress as a runtime dependency; arbitrary browser SQL/CRUD; God Mode bypass; business rules stored as editable page content; provider logic scattered through screens.

**Consequences:** Extend product spec, benchmark, design system, Admin route/permission registry, Provider Fabric and CMS/domain contracts. Existing identity, ticket, entitlement, wallet/ledger, media, provider and event systems remain canonical. This ADR alone authorizes no production activation or schema mutation.

## ADR-028 — Provider-agnostic deployment and API-first development tooling
**Status:** Accepted — founder confirmed 2026-12-31.  
**Decision:** Deployment is a DeGame-owned, typed, centrally configured, replaceable capability. Cloudflare is the current temporary deployment target/adapter, not a hardcoded platform dependency. Provider-specific deployment behavior must be isolated behind adapters; product/domain code and generic workflows must not scatter Cloudflare/Vercel assumptions, IDs, URLs or credentials. Prefer authorized GitHub/database/Cloudflare/other APIs for tasks they can safely perform. Resume the existing Vercel sandbox associated with ogbuefiigotuk@gmail.com only when a checked-out filesystem, local toolchain, browser/device runtime or isolated execution is genuinely required. Vercel is development/testing only and must never receive production deployments. Batch work and minimize unnecessary checkout, API calls, builds and deployments without weakening verification.  
**Consequences:** Implement the provider-neutral deployment contract and migrate the current Cloudflare path behind its adapter without disrupting current operations. This decision does not certify implementation.  
**Full decision:** [ADR-028 — Deployment Platform Portability](../architecture/ADR-028-DEPLOYMENT-PLATFORM-PORTABILITY.md).
