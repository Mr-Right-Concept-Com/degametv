# DeGame Governance Control Index

**Product:** DeGame  
**Operational public origin (current runtime):** `https://degametv.com` (HTTPS reachable; `/api/*` is routed on the same host). Older product documents name `https://degame.tv` as the intended canonical origin; reconcile this discrepancy before release certification. <br>
**Repository:** `Mr-Right-Concept-Com/degametv` (technical slug only)  
**Execution branch:** `main` only  
**Control authority:** This index + accepted governance/product contracts + the current reconciliation overlay linked below.

## Latest current-state supplement — 2027-01-01

- Code baseline `0c6042e6818840ddca3e5dac5d2920af56c5f10a` is pushed to `main`; exact-SHA GitHub Actions run `53194621688` passed build, typecheck, viewer contracts, Nitro/PWA smoke and TanStack navigation E2E.
- Current Supabase Admin Edge Functions: `admin-provider-control` v554, `admin-studio-management` v10 and `admin-analytics-overview` v107, all JWT-verified and source-matched to the pushed code. Cloudflare API Worker health is 200; protected Vault route denies unauthenticated requests.
- [Current migration drift audit — 2027-01-01](./MIGRATION_DRIFT_AUDIT_2027-01-01.md) records 348 live ledger rows, 283 prior manifest rows and the body-level disposition of the 65 additional rows (43 exact, 2 normalized, 17 candidate/body mismatches, 3 no-source candidates). No production DDL or migration-history mutation was made.
- Payment provider bindings (Resend, Flutterwave, mobile money, Paystack and Stripe) remain disabled; Public LIVE remains NO-GO.
- [Current development state](./STATE.md), [finalization queue](./QUEUE.md), [implementation ledger](./LEDGER.md), [navigation map](./NAV_MAP.md) and [Full Production Readiness Programme](./PRODUCTION_READINESS_PROGRAM_2026-12-31.md) contain the latest evidence and open gates.

## Historical supplement — 2026-12-26

- [Migration drift audit — 2026-12-26](./MIGRATION_DRIFT_AUDIT_2026-12-26.md) records the then-current 32 local-only and 30 live-only migration versions. The 2027-01-01 live ledger/manifest comparison above supersedes that snapshot for current execution decisions; preserve the historical audit unchanged.

## Mandatory current-status authority

**Read first:** [Authoritative Source-of-Truth Reconciliation — 2026-12-31](./SOURCE_OF_TRUTH_RECONCILIATION_2026-12-31.md).

That overlay supersedes the 2026-12-26 overlay for current execution status. It records the screenshot-led application audit baseline, confirmed runtime defects requiring revalidation, full production-readiness NO-GO verdict and the current PRP-00–PRP-17 execution authority. Historical evidence in older overlays remains unchanged. The [Full Production Readiness Programme](./PRODUCTION_READINESS_PROGRAM_2026-12-31.md) defines scope and acceptance; STATE, QUEUE, ROADMAP, LEDGER and NAV_MAP remain their respective status/execution authorities.

## Mandatory reading order before implementation

1. `../MASTER_PROMPT.md` — execution procedure; subordinate to accepted controls.
2. Root `AGENTS.md` and applicable repository instructions.
3. This Control Index and the current Source-of-Truth Reconciliation overlay.
4. `PRODUCT_CONSTITUTION.md` — identity, mission, scope and invariants.
5. `ADR_REGISTER.md` and accepted standalone ADRs — durable architecture.
6. `../product/MASTER_PRODUCT_SPEC.md` — complete product outcomes and acceptance journeys.
7. `../product/DESIGN_SYSTEM_PREMIERE_NIGHT.md` — official UX/interaction baseline.
8. `../product/COMPETITOR_BENCHMARK.md` — parity targets and DeGame differentiation.
9. `../product/ARCHITECTURE_DOMAIN_CONTRACTS.md` — canonical domain boundaries.
10. `../product/PROVIDER_FABRIC_CONTRACT.md` — provider-neutral typed capability architecture.
11. `../product/FRONTEND_BACKEND_BRIDGE.md` — independently deployable surfaces and API contracts.
12. Detailed domain contracts under `docs/product/`, including Page, onboarding, scheduled events and 17-screen references.
13. `VERIFICATION_PROTOCOL.md` and `ADR-017-INDEPENDENT-VERIFICATION.md` — mandatory evidence gates.
14. `ROADMAP.md` — strategic phases.
15. `QUEUE.md` plus the current reconciliation overlay — ordered implementation cursor.
16. `STATE.md` — current blockers and evidence pointers.
17. `LEDGER.md` — append-only historical evidence.
18. `NAV_MAP.md` — verified routes, APIs, data objects, providers, tests and runtime topology.
19. Relevant audits, migration evidence, build standards, workflows and tests. Historical audits are point-in-time evidence, not current status.

## Authority and conflict resolution

- Constitution defines identity and invariants.
- Accepted ADRs define durable architecture and explicit supersession.
- Master Product Specification and detailed domain contracts define intended behavior and acceptance.
- Design System defines experience.
- Verification Protocol defines proof.
- Roadmap defines strategic phases.
- The latest dated Source-of-Truth Reconciliation overlay defines current status and supersedes stale status text in older documents.
- QUEUE defines task order and acceptance; STATE records blockers/current state; LEDGER preserves history; NAV_MAP describes verified topology.
- If source, schema, migrations, runtime, provider behavior or documents conflict, stop the affected work, record the discrepancy and resolve it through the ADR/control process. Never silently choose a convenient interpretation.

## One source-of-truth rule

Repository controls are the only implementation authority. Chat messages, founder submissions, screenshots, editor plans, vendor-generated plans, old prompts and unreviewed PRs are input material only. Reconcile each new input into the appropriate product contract, ADR (when architectural), roadmap, queue, state and verification evidence before treating it as build scope.

No coding agent may implement from an old prompt, stale queue paragraph, historical audit or screenshot that conflicts with the latest controls. Do not delete historical evidence; mark it superseded or historical.

## Product naming

Canonical public name: **DeGame**. Canonical public origin: `https://degame.tv`. Do not use “DeGame TV” as the public product name. The repository slug and existing technical identifiers are not public naming authority and must not be renamed without dependency analysis.

## Binding execution constraints

- Main-only commits; no new branches or PRs.
- Provider, database, Auth, storage, hosting, DNS, media, AI and payment vendors must be replaceable behind typed adapters/capability contracts.
- No hardcoded vendor, provider, credential, project ID, deployment URL or environment-specific endpoint in product/domain logic.
- Reuse the existing canonical Supabase project and Supabase Auth. No second identity store/project.
- Preserve one canonical wallet and immutable financial ledger; no duplicate ticket, identity, provider or lifecycle systems.
- No production DDL, `db push`, migration repair/history mutation, production reset or destructive operation without a separately approved, evidence-backed ADR and explicit authorization.
- Preserve historical migration files. Current migration recovery uses isolated evidence/replay; do not choose an old baseline/archive proposal over the later A2 replay mandate without resolving the conflict explicitly.
- Amended ADR-017 risk-proportionate verification applies. PostgreSQL evidence is mandatory for DB-affecting work; unrelated slices may proceed when another slice is blocked. CI/deployment statuses are supplementary, never sole acceptance authority.
- Avoid unnecessary GitHub Actions runs, deployments, paid infrastructure and provider activation.

## Change control and document synchronization

For every accepted implementation or scope change:
1. Update the detailed product/architecture contract.
2. Add/update ADRs for durable architectural decisions.
3. Update ROADMAP only for strategic scope/phase changes.
4. Update QUEUE with stable IDs, dependencies, precise status and exit evidence.
5. Update STATE with current blockers and exact evidence.
6. Append LEDGER with immutable dated history and commit SHA.
7. Update NAV_MAP only from verified source/schema/runtime evidence.
8. Update this index/overlay when authority, reading order or current status changes.
9. Keep execution prompts procedural; link them to controls rather than duplicating mutable status.

## Definition of done

A slice is complete only when its real user journey, canonical domain contract, persistence, server-side authorization, failure/idempotency behavior, observability and tests are proven. Record exact commit SHA, source read-back, commands/results, database evidence, runtime/device observations, skipped checks and residual risks. UI presence, docs, generated types, workflow status, mock tests or commit messages alone do not prove completion.

## AI execution entry points

- [Autonomous Engineering Master Prompt](../MASTER_PROMPT.md)
- [Root Agent Instructions](../../AGENTS.md)
- [Authoritative Source-of-Truth Reconciliation](./SOURCE_OF_TRUTH_RECONCILIATION_2026-12-20.md)
- [Master Product Specification](../product/MASTER_PRODUCT_SPEC.md)
- [Premiere Night Design System](../product/DESIGN_SYSTEM_PREMIERE_NIGHT.md)
- [Architecture and Domain Contracts](../product/ARCHITECTURE_DOMAIN_CONTRACTS.md)
- [Provider Fabric Contract](../product/PROVIDER_FABRIC_CONTRACT.md)
- [Verification Protocol](./VERIFICATION_PROTOCOL.md)
- [Product Navigation Map](./NAV_MAP.md)

## Historical evidence pointers

- [Baseline audit](../audits/2026-12-15-degame-baseline-audit.md)
- [Migration content-hash reconciliation](../audits/2026-12-15-migration-content-hash-reconciliation.md)
- [Provider/migration reconciliation](../audits/2026-12-15-provider-migration-reconciliation.md)
- [A2 migration reconciliation](../audits/2026-12-17-phase-a2-migration-reconciliation.md)
- [Migration replay and CI audit](../audits/2026-12-17-migration-replay-and-ci-audit.md)
- [PR #2 reconciliation](../audits/2026-12-15-pr-2-reconciliation.md)
- [17-screen route audit](../product/DEGAME_17_SCREEN_ROUTE_AUDIT.md)

These are dated evidence snapshots. Consult the newest evidence and current source before making a decision; never treat a historical count, branch state, workflow result or deployment status as current without re-verification.


## Founder requirements register

Read [Founder Requirements Register — 2026-12-18](../product/FOUNDER_REQUIREMENTS_REGISTER_2026-12-18.md) as the durable reconciliation of the founder's recent DeGame conversation inputs. It supplements, but does not replace, the Constitution, accepted ADRs, Master Product Specification and detailed domain contracts. New requirements must be reconciled here and in their canonical detailed contracts before implementation.

## Unified live-platform and OTA control

Before implementation, read [Unified Live Entertainment Contract](../product/UNIFIED_LIVE_ENTERTAINMENT_CONTRACT.md) and ADR-020 below. The founder's example SQL/Redis design is not approved schema/DDL. Current mobile review SHA is a historical source snapshot; runtime/device completion requires ADR-017 evidence.


## Current complete inventory and E2E programme

Read [DeGame Complete Product Inventory & E2E Execution Programme — 2026-12-20](../product/DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md) for the current 82-route inventory, six public API routes, 17-screen status matrix, Obi's 22-step journey, live database/Edge Function/provider read-back, Expo/Flutter status and staged execution plan.

## Obi cross-product acceptance spine

Read [Obi — Canonical DeGame End-to-End Creator Case Study](../product/OBI_END_TO_END_CREATOR_CASE_STUDY.md) alongside the Master Product Specification and detailed domain contracts. Obi starts as a viewer and progressively gains creator/organisation capabilities under the existing canonical identity and authorization model. The case study is an acceptance composition across existing DeGame systems, not a parallel architecture or a claim of implementation. The current Source-of-Truth Reconciliation and ordered QUEUE remain the execution authority; Obi does not bypass baseline, mobile audit, migration-recovery or ADR-017 gates.

## Founder confirmation — 17-screen + Obi E2E programme (2026-12-19)

All 17 supplied reference screens are required implementation scope and must be tackled end to end with Obi's 22-step cross-product case study. Read the [17-screen route audit](../product/DEGAME_17_SCREEN_ROUTE_AUDIT.md), [Obi case study](../product/OBI_END_TO_END_CREATOR_CASE_STUDY.md) and [Premiere Night design system](../product/DESIGN_SYSTEM_PREMIERE_NIGHT.md). M06/M07 are one canonical live-room implementation. This is an integrated target over existing DeGame contracts, not parallel architecture. QUEUE and current source-of-truth reconciliation retain authority: `DEG-BASE-002`, then ordered mobile/A2 safety dependencies, then eligible programme slices. Amended ADR-017 risk-proportionate verification applies. Scope confirmation is not completion evidence.


## Founder-approved live-database-first development — ADR-021

[ADR-021 — Live-Database-First Development and Concurrent Migration Reconciliation](./ADR-021-LIVE-DATABASE-FIRST-DEVELOPMENT.md) is the current operating rule for database workflow and independent feature execution. It supersedes conflicting historical instructions requiring isolated/disposable databases, delayed migrations or blanket feature blockers. Use the existing canonical live database with GitHub `main`; apply each reviewed forward-only migration in the same slice as its code and immediately verify it. No disposable database is the normal workflow. Use only read-only/non-destructive live verification; destructive/irreversible changes still require specific approval. Begin eligible 17-screen and Obi slices without waiting for unrelated baseline/mobile/A2 blockers. ADR-017 verification remains binding.

## Founder-approved build, isolation, promotion and live verification — ADR-022

[ADR-022 — Build Real, Test Isolated, Promote and Verify Real](./ADR-022-BUILD-TEST-PROMOTE-VERIFY.md) is the latest workflow authority. It supersedes conflicting ADR-021 instructions that prohibit isolated testing or leave verification isolated. Implement every fix in canonical DeGame source; test safely in realistic isolated staging/temporary environments; reconcile and retest the exact fix on main; promote it through controlled release gates; independently verify the live application/database; then destroy temporary isolation and revoke/clean its test resources. Permanent production-architecture-mirroring staging is retained and is a required capability, not yet presumed to exist. ADR-021 protections against destructive production testing and unauthorized production data mutation remain binding. Production completion requires LIVE-VERIFIED evidence; mocks, fixtures, CI or staging alone never establish it.


## Founder clarification — live DeGame is the sole operational source of truth; isolation is never a deployment dependency

**LIVE DeGame is canonical.** The real DeGame source repository on `main`, its approved production configuration and the existing canonical live DeGame database are the sole authoritative product/runtime source of truth. Test fixtures, PGlite, local databases, ephemeral databases, staging databases, mocks and isolated environments are never authoritative and must never become required dependencies of the live application or production deployment.

- Production build, deployment, startup, runtime, migrations and normal user journeys must not ask users/operators to connect an isolated test environment, require an isolation database, or depend on PGlite. No production runtime config, secret, connection string, schema, auth identity, storage, queue, payment or API dependency may point to an isolated test environment.
- **PGlite is not an application/runtime/production database and must never be a required deployment dependency.** It may be used only as an explicitly optional, test-only utility if its limitations are understood; it cannot replace PostgreSQL verification, canonical live DB truth or real runtime checks. Prefer the same PostgreSQL engine/contracts in isolated verification when database behavior matters.
- Isolation exists only to safely exercise tests and experiments. It is a consumer of the canonical source/contracts, not a provider or source of truth for production. It must not become a runtime service that DeGame needs to boot, deploy, authenticate, transact or serve customers.
- The production deployment artifact must be self-contained with respect to test isolation: it receives only approved production runtime configuration and connects only to the canonical production services/adapters. No staging/test URL, test key, fixture switch or isolation connection may leak into production configuration or bundles.
- A promotion moves the exact verified canonical source/build and reviewed forward-only changes through the deployment process. It does **not** promote an isolated database as the production database, import demo records into production, or make production depend on staging. Production data and live state remain canonical; schema changes are applied through the separately approved production migration path and immediately read back.
- Permanent staging, when established, is an independent optional pre-production verification environment. It may help prove a candidate, but its availability or connection must not be required to build, deploy, start or operate production. If staging is unavailable, production remains operational; release policy may hold a risky release pending evidence, but must never request a production connection to staging.
- Any deploy workflow that prompts to connect PGlite, local DB, staging DB or another isolation environment as a production dependency is a defect: stop, remove that dependency from the production path, and verify the real production configuration before continuing.
- Never use isolation to make an unimplemented production contract appear complete. Implement the real code in canonical source, test the same code/contracts in isolation, then verify the deployed live behavior. No fake production adapters or fixture-only fixes.

This clarification takes precedence over any wording in ADR-022, ADR-021, the master prompt, verification protocol, queue or deployment instructions that could imply that staging/isolation is the production source of truth or a required runtime/deployment connection. Existing protections against destructive production tests and unauthorized production mutations remain binding.


## Founder-mandated continuous full-stack engineering DNA — ADR-024

[ADR-024 — DeGame Continuous Full-Stack Engineering DNA Until Launch](./ADR-024-CONTINUOUS-FULL-STACK-ENGINEERING-DNA.md) is accepted and binding until the founder declares DeGame launched or supersedes it. Every feature must be built as a coordinated vertical full-stack slice, continuously reconciling UI/routes, typed APIs, backend/domain services, schema/migrations, RLS/RBAC, events/providers, notifications, mobile clients and real user journeys. It mandates bounded root-cause repair, responsive accessible Premiere Night UX, provider-neutral adapters with credentials/activation separately gated, and amended ADR-017 risk-proportionate evidence. It applies to DeGame's repository only; the connected Lovable project must remain untouched and is not a dependency. This ADR follows amended ADR-017 and does not bypass ADR-021/022/023, migration-history blockers, production approvals or one-file-per-commit discipline.

## Current connected database advisor evidence

- [Supabase Advisor Review — 2026-12-24](../audits/2026-12-24-supabase-advisor-review.md): read-only security, performance and health snapshot, with sampled SECURITY DEFINER review and remaining remediation gates.


## Founder finalization mandate — 2026-12-25

The active closeout scope, ordered execution sequence, main-only/no-clone constraints, T1–T5 + PG evidence rules, GitHub Actions budget rule and chapter-closure checklist are consolidated in [DeGame Finalization Mandate — 2026-12-25](./FINALIZATION_MANDATE_2026-12-25.md). This mandate supplements the Constitution, accepted ADRs and ADR-017; it does not waive production safety controls. Read it before advancing the closeout queue. The source-verification workflow is manual-dispatch only and is reserved for the final production-certification checkpoint.


## Kick and Twitch capability reconciliation — 2026-12-25

The accepted capability research and build requirements are recorded in [KICK_TWITCH_CAPABILITY_RECONCILIATION.md](../product/KICK_TWITCH_CAPABILITY_RECONCILIATION.md). Read it after the Master Product Specification, competitor benchmark, domain contracts and provider-fabric contract, and before executing the related queue items. It is a product/architecture input, not proof of implementation, provider approval or runtime readiness. The ordered work is tracked under DG-LIVE-EXT-01 through DG-LIVE-EXT-11 in QUEUE.md. Kick/Twitch remain optional external destinations; DeGame Auth, Pages, media, entitlements, wallet/ledger and provider fabric remain canonical.

## Current architecture decisions — 2026-12-26

- Domain portability and sender identity: [DOMAIN_PORTABILITY_AND_SENDER_IDENTITY.md](DOMAIN_PORTABILITY_AND_SENDER_IDENTITY.md). This is the single runtime-domain contract for web, auth, email, assets, DNS/TLS, aliases, provider replacement and domain retirement.

## First-Party Media Sovereignty + DeGame Ads — 2026-12-28
- Read ADR-026: ../architecture/ADR-026-FIRST-PARTY-MEDIA-SOVEREIGNTY.md. This is the permanent decision: DeGame Native is primary; all third-party media providers are optional secondary adapters.
- Read Stage 3A contract reconciliation: ../architecture/DEGAME-LIVE-3A-CONTRACT-RECONCILIATION.md for canonical session/stream state, legacy enum projection, RPC ownership, current port contracts, takedown/failover and Phase 3A–3I roadmap.
- Read DeGame Ads boundary: ../product/DEGAME-ADS.md for the first-party advertising product and its provider independence.
- The Phase 3 queue in QUEUE.md marks 3A documentation complete and 3B Native Signaling & SFU as next. No production DDL/deployment is authorized by these documents.

## Stage 3B — DeGame Native Signaling & SFU
- Read docs/architecture/DEGAME-LIVE-3B-NATIVE-SFU.md before changing the native media service or control-plane adapters.
- The service runs from services/degame-native-media; root commands are npm run start:native-media, npm run test:native-media and npm run typecheck:native-media.
- The control-plane composition factory is src/server/live/native-live-ports.ts. Its Supabase client must be user-scoped; never pass a service-role client.
- WebSocket compatibility is defined by src/lib/live/signaling.ts. Preserve degame.live.v1, bearer JWT subprotocol and the version-1 message envelope.
- Do not treat Stage 3B as production-ready: durable shared state, adaptive simulcast, coturn, provider-registry wiring, device/OBS matrix and Stage 3I certification remain open.


## Founder Scope Reconciliation — 2026-12-29
- Read [Founder Scope Reconciliation](../product/FOUNDER_SCOPE_RECONCILIATION_2026-12-29.md) as the consolidated new product/brand/UX/Trust & Safety scope.
- It extends, and does not supersede, the Master Product Specification, accepted ADRs, Premiere Night design system, canonical domain contracts, ADR-026 first-party media sovereignty or the canonical Obi case study.
- The platform-wide reporting, AI moderation, word rules and age assurance proposals require schema/RPC/RLS/audit reconciliation against the actual canonical database before implementation. This document does not authorise production DDL, provider activation, payment movement, public LIVE or deployment.
- The canonical Obi 22-step case study remains unchanged. Elorae clean-room scope must be recovered from authoritative project artefacts before its product definition is finalised.


## Historical scope gap register — 2026-12-29
- Read `../product/HISTORICAL_SCOPE_GAP_REGISTER_2026-12-29.md` alongside `../product/FOUNDER_SCOPE_RECONCILIATION_2026-12-29.md` and the canonical product/architecture specifications it indexes.
- It preserves older accepted requirements omitted from the latest founder summary and identifies unresolved cross-document decisions. It is additive traceability, not a replacement for detailed specs or ADRs.
- Critical open integrity issue: Obi tracker J22 heading is undefined although its body contains cross-device/auth/pass/playback/OTA failure-recovery scope; inventory item 22 is cross-device journey repetition. Reconcile mapping against canonical case study before implementation.

## Founder-approved Page / Creator / ticketing architecture — 2026-12-29

Page is DeGame's sole user-facing term for the public creator/organisation destination, equivalent in role to YouTube/Twitch/Kick channels but broader. Do not use Channel in UI, navigation, onboarding, marketing, routes or product documentation. Legacy technical database/API identifiers may remain only for compatibility until reviewed; do not blindly rename schema or create a parallel Channel model.

A Page combines video catalogue, Shorts, collections, community, livestream player/chat/schedule/VOD/clips, follows and memberships, plus films/series, podcasts, events and ticketing. Capability-aware public sections: Home, Videos, Shorts, Live, Films & Series, Podcasts, Events, About. The Page header carries avatar/logo, cover, name, handle, description, applicable Trust indicator, Follow, eligible Membership and Share actions. Studio manages Page operations; Page is not a second personal account.

Keep three concepts distinct: Account is the person's canonical identity; Creator is a progressive capability attached to that same identity; Page is a distinct public destination and organisation/permission boundary. Creator progression is Creator → Affiliate → Partner. Page creation does not approve creator capability, KYB, seller status or payout eligibility. Organisation Pages can exist independently of an individual creator account.

Page authenticity: owner-requested grey LinkedIn-style indicator, gated by KYB/company review and approval of the Page's company payout account. It indicates reviewed organisational authenticity; it is not paid and is not inherited from an individual's creator approval. Team-member workplace affiliation is available only while the person actively belongs to a currently verified Page. Trust badges: Identity Verified, Page Verified, Team Member Verified. Paid: DeGame Plus, Studio Pro. Merit: Partner, Top Creator, Top Organizer, Rising Star/earned recognition. Paid never implies Trust. Show one contextually selected badge beside a name in chat/comments; show the full applicable set on profile/Page.

Milestones: Audience, Tickets, Live and Watch; each Bronze/Silver/Gold/Diamond. Award virtual plaques first; physical plaques follow eligibility review and fulfilment. Affiliate/referral capability applies to creators and fan/promoter ticket referrals. Attribution is server-authoritative; credit settles only after verified payment and reverses on refund/chargeback.

Commercial boundary: DeGame is platform and ticketing infrastructure, not seller of goods/services. Do not create a general goods/services marketplace or make DeGame merchant of record. The creator/organiser/Page is seller of record; ticket detail, checkout and receipt identify “Sold by [verified legal name]”. A Page cannot sell tickets or withdraw until KYB/company review and its company payout account are approved. Legacy paid-VOD purchase language conflicts with the ticketing-only commercial boundary: keep unresolved and do not implement paid digital-content checkout until founder explicitly reconciles it.

## FOUNDER CORRECTION — Unified Page, content classification and paid screenings (2026-12-29)

This founder correction supersedes conflicting earlier wording in this file, including any earlier statement that paid-VOD was unresolved or excluded. The approved model is one Page system differentiated by category. A viewer uses the existing personal account, applies for Creator capability, and after individual Creator approval and KYC may create a Creator Page. The same viewer account manages Creator capability and Page through the profile/Page switcher and Studio; no second login or creator identity. Page categories include Public Figure, Individual Creator, Company/Studio, Event Organizer, Church/NGO, School and other approved categories. Category determines presentation, fields and eligibility, not separate Page products. Personal Creator KYC/payout and organisation Page KYB/company payout are distinct seller profiles.

Content is unified and classified, not boxed into fixed Film/Series silos. Film, series, episode, short, clip, livestream, replay, podcast, premiere/screening and other formats are content types/metadata. A unified Studio Create flow captures format, category, genre/topic, audience, language, rights, metadata, availability, access and monetisation. Content is surfaced contextually in Page Home, Videos, Live, Discover, search, collections or event/premiere contexts. Films & Series may be a contextual collection/filter, never a restrictive product silo or mandatory top-level Page tab. Creators can upload videos for scheduled ticketed screenings/premieres, publish free or paid VOD, and convert eligible completed livestream recordings into replay/VOD with separate access/ticket configuration.

An approved, individually KYC-cleared Creator can create/manage their Page with the same viewer account and sell tickets for eligible screenings, premieres and events once the relevant seller/payout onboarding is approved. For an individual creator, KYC and personal payout verification are required; for a business/organisation Page, KYB, ownership/authority review and Page company payout account are required. Eligibility is enforced per seller/payee and transaction, not inferred from Page creation or a badge. Paid VOD/replay and paid premiere/screening access are first-class capabilities using the canonical ticketing/entitlement system. DeGame provides platform infrastructure; creator/organiser is seller of record and checkout/receipts disclose “Sold by [verified legal name]”. No general physical goods/services marketplace. Server-verified settlement creates entitlements; refunds/chargebacks/revocations use canonical ledger.

Page authenticity remains owner-requested and gated by relevant KYB/company review and approved company payout account. Team affiliation requires active membership of a verified Page. Trust/Paid/Merit badges stay distinct; paid status never grants Trust. Chat/comments show one contextual badge; profile/Page shows full applicable set. Audience/Tickets/Live/Watch milestones use Bronze/Silver/Gold/Diamond; virtual plaque first, physical after review. Affiliate and fan/promoter referrals apply to eligible paid ticket/screening sales; settle after verified payment and reverse on refund/chargeback.

Use one category-aware public Page shell. Core destinations may include Home, Videos, Live, Events and About; Shorts, podcasts, films/series, replays, collections and premieres are contextual to content and capability, not fixed silo tabs. Preserve Home, Discover, Create, Inbox, You; My Seats, Studio and Admin. Unified Create supports upload/publish, short/clip, format metadata, live/schedule, replay/VOD, podcast and event/screening/premiere.

Reconcile Obi and controls to cover Creator approval → same-account Page creation → content classification → free/paid upload → scheduled paid screening → live broadcast → recording/replay → paid VOD → ticket purchase/entitlement/refund → seller-of-record disclosure → payout eligibility. This scope decision does not authorize production DB/payment/credential changes or deployment.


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

Brand controls: `docs/brand/DEGAME_BRAND_GUIDELINES_v1.0.md` is the design reference; `docs/brand/BRAND_SYSTEM_IMPLEMENTATION.md` is the runtime/admin contract. Admin changes must be capability-authorised, audited and version-checked. Red is LIVE-only; gold is primary action/highlight. Production DB and deployment gates remain separate.


## BRAND-PLATFORM-001 — Platform identity and runtime brand governance

Source of truth: `docs/brand/DEGAME_BRAND_GUIDELINES_v1.0.md`; implementation contract: `docs/brand/BRAND_SYSTEM_IMPLEMENTATION.md`; product design: `docs/product/DESIGN_SYSTEM_PREMIERE_NIGHT.md`. The founder approved adoption on 2026-12-29. Enforce exact supplied logos, approved palette and typography, all-surface coverage, central versioned Admin configuration, runtime propagation without rebuild, authenticated capability checks, optimistic versioning and audit reasons. Acceptance includes desktop/mobile, contrast, clear-space/minimum logo sizes, PWA metadata, auth, Creator/Page/Studio, Live/Event/ticketing, checkout/wallet, messaging/community, Admin and email. Production profile activation is OPEN until the authorised Admin save and read-back are verified.


## Current platform-wide production programme — 2026-12-31

The founder-approved [Full Production Readiness Programme](./PRODUCTION_READINESS_PROGRAM_2026-12-31.md) is now the canonical execution scope for the screenshot-led, whole-platform readiness work. It extends all prior controls; it does not replace the Constitution, accepted ADRs, Master Product Specification, domain contracts, migration controls, provider fabric, media sovereignty or verification protocol. Read it after this index and the current dated source-of-truth reconciliation. It establishes PRP-00 through PRP-13, the provider-agnostic/no-hardcoding mandate, real-functionality-only rule, Admin control plane, universal upload/optional URL ingestion, responsive/accessibility, Zod/forms/copy, PWA update behavior, cross-platform parity and release gates. Current baseline verdict: NO-GO. Revalidate the recorded defects against live services before implementation.

**Document synchronization:** QUEUE owns actionable slices; ROADMAP owns phase sequencing; STATE owns current facts/blockers; LEDGER is append-only; NAV_MAP contains verified topology only. Do not mark scope implemented from documentation alone.

## Founder-approved product expansion — 2026-12-31
Binding additions to the existing controls:
- ADR-027: live capability parity, unified premium experience, WordPress-class Admin CMS, UUID CRUD and governed God Mode.
- Competitor benchmark: Twitch, Kick, YouTube Live and TikTok LIVE capability parity without imitation or blanket claims.
- Design system: Monzo-inspired clarity + bento composition, preserving DeGame's Premiere Night identity.
- Master Product Specification: first-party CMS/control plane and ≥90% routine management target.
- Production Readiness Programme: PRP-14–16 and queue items DEG-PRP-14A–16C.

These additions do not replace existing requirements. Latest dated reconciliation remains current status authority; QUEUE remains implementation cursor. God Mode never bypasses security. Vendors remain runtime-swappable through the canonical provider fabric.


## Founder scope reconciliation — Twitch × Kick (2026-12-31)

The founder-approved Twitch × Kick requirements are now controlled by:
- [Twitch × Kick Implementation Control Overlay](./TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md) — scope mapping, invariants, PRP-17 authority and evidence rules.
- [PRP-17 Queue Addendum](./PRP-17_TWITCH_KICK_QUEUE_ADDENDUM.md) — ordered work packages and closure criteria.
- [Twitch × Kick Complete Product Blueprint](../product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md) — full capability inventory, screen map, 30 DG-TK journeys and Definition of Done.

Read these after the Master Product Specification, Competitor Benchmark, Unified Live Entertainment Contract, Provider Fabric and applicable domain contracts. This is additive to PRP-00–PRP-16, Obi's 22-step journey, the 17-screen audit and the 82-route inventory. It does not add Bigo Live or YouTube research scope, create parallel systems, supersede accepted ADRs or certify implementation. PRP-17 is OPEN until exact-commit ADR-017 evidence closes each capability.


## Twitch × Kick completeness recheck — 2026-12-31

The full founder research was rechecked a second time. Before executing PRP-17, read Blueprint §9.1–§9.11 for detailed sub-capability and supplemental E2E requirements, the updated implementation overlay, and the updated PRP-17 queue addendum. The original DG-TK-01–30, existing Obi 22-step, 17-screen/82-route inventory and all PRP-00–PRP-16 controls remain cumulative. PRP-17 remains OPEN until real evidence closes every applicable capability; no route map changes are permitted without verified topology.


## Twitch × Kick final completeness reconciliation — 2026-12-31

Read [Twitch × Kick Final Completeness Recheck](./TWITCH_KICK_FINAL_RECHECK_2026-12-31.md) as the final cross-document scope audit. It resolves FRC-01–FRC-07: PRP-17 is the single integrated programme; DG-LIVE-EXT-01–11 map into PRP-17A–N; PRP-17L owns external OAuth/API/EventSub/relay, PRP-17M owns public marketing/help/creator education, and PRP-17N owns cross-cutting assurance. DeGame Page is the sole user-facing destination term. This is documentation control only; PRP-17 remains OPEN and implementation is not certified.

## Deployment portability and API-first execution — ADR-028

Read [ADR-028 — Provider-Agnostic Deployment and API-First Development Tooling](../architecture/ADR-028-DEPLOYMENT-PLATFORM-PORTABILITY.md) before changing deployment, release orchestration or development-tooling workflows. Cloudflare is the current temporary deployment target only; deployment must remain centralized, provider-neutral, swappable and removable. Prefer direct authorized APIs for work they can safely perform. Resume the existing Vercel sandbox associated with ogbuefiigotuk@gmail.com only when checkout/local runtime/browser/isolated testing is genuinely needed. Vercel is never a production deployment target. This ADR does not waive ADR-017 verification or production release gates.

## DEG-VAULT-DP-001 — Central Vault workload authentication and creator-secret isolation

Binding implementation control: internal Edge Function-to-DeGame API Vault calls use short-lived, body-bound HMAC assertions (`x-degame-vault-assertion`). Never transmit `DEGAME_VAULT_SERVICE_TOKEN` as a bearer/header credential. `DEGAME_VAULT_RESOLVE_HMAC_KEY` is preferred; the legacy environment name may be used only as an HMAC signing-key alias during transition. Creator-scoped `live_destination_oauth`, `live_destination_relay` and `live_destination_session` secrets require a valid actor UUID in the assertion and storage key; global provider resolution cannot address creator namespaces. Source and evidence are recorded in [QUEUE](./QUEUE.md), [STATE](./STATE.md), [LEDGER](./LEDGER.md) and [NAV_MAP](./NAV_MAP.md). The live-destination-oauth Supabase Vault migration remains approval-gated; this control does not authorize migration or deployment.
