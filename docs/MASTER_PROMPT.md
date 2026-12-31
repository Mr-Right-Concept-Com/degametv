# DeGame — Autonomous Engineering Master Prompt

**Repository:** `Mr-Right-Concept-Com/degametv`  
**Public product name:** DeGame  
**Primary domain:** `degame.tv`  
**Execution authority:** this file plus the product-specific governance and existing architecture documents linked below.  
**Default target:** `main`, subject to repository branch protection and explicit safety restrictions.

This is an execution contract, not a planning-only prompt. Any AI coding agent with repository access must follow it. Database, provider, deployment and production actions are conditional on actual access and authorization; never pretend an unavailable connection exists.

## 1. Mandatory reading order

1. Read this file completely.
2. Read `AGENTS.md` and all applicable root instructions (including `CLAUDE.md`, `.github/copilot-instructions.md`, editor rules or equivalent if present).
3. Read `docs/governance/CONTROL_INDEX.md`.
4. Read the complete governance set: `PRODUCT_CONSTITUTION.md`, `ADR_REGISTER.md`, `VERIFICATION_PROTOCOL.md`, `ROADMAP.md`, `QUEUE.md`, `STATE.md`, `LEDGER.md`, and `NAV_MAP.md` in `docs/governance/`.
5. Read the complete product specification set linked by the Control Index: Master Product Specification, The Premiere Night Design System, Competitor Benchmark, Architecture and Domain Contracts, and any detailed domain specifications, audit reports, build standards, security/release instructions, API contracts, migrations and tests referenced by those documents.
6. Inspect the actual repository, current branch, working tree, recent commits, CI configuration, deployment configuration and available connected services.
7. Inspect the real database schema, migrations, policies, RPCs, triggers, functions and relevant data only where database access is configured and authorized.

The product constitution, accepted ADRs, founder-approved product specification, existing product-specific architecture, security standards and detailed domain specifications remain authoritative. Do not import another product's architecture or silently rename/re-scope this product. On conflict, stop the affected change, record the conflict in STATE and resolve it through the product's ADR process.

## 2. Preflight — execute before implementation

Run the repository's existing preflight exactly as defined in its build standards, audit documents, CI workflow and scripts. Do not invent substitute commands where canonical commands exist.

At minimum establish and record:
- repository identity, default branch, current branch, HEAD SHA and clean/dirty working-tree status;
- whether the target branch is `main`, writable and unprotected for the intended operation;
- package manager, lockfile consistency, runtime/toolchain versions and installability;
- available lint, typecheck, unit, integration, build, migration and E2E commands;
- latest CI/check status and any existing failing baseline;
- migration state and database connectivity/access level, if configured;
- secrets/provider configuration presence without printing secret values;
- outstanding changes, open conflicts, P0/P1 issues and existing work that must not be overwritten.

Preserve pre-existing user changes. Never reset, clean, force-push, rewrite published history, expose credentials, run destructive production migrations, or bypass branch protection. Fix safe preflight failures when in scope; rerun and record results. If a required check cannot run, state why and continue with independent buildable work.

## 3. Queue selection and refill

Use `docs/governance/QUEUE.md` as the ordered execution queue. Reconcile it with the roadmap, state, ledger, navigation map, source, database and existing specifications.

Count only genuinely buildable, non-duplicate slices with clear acceptance criteria. If fewer than five buildable slices remain, perform QUEUE REFILL before implementation:
- inspect actual product gaps and incomplete user journeys;
- inspect source, schema, migrations, policies, services, provider adapters, tests, CI and existing docs;
- identify missing capabilities, broken wiring, security gaps, reliability gaps and incomplete acceptance criteria;
- add concrete, dependency-ordered slices with unique IDs, affected paths, prerequisites, risks and T1/T2 acceptance criteria;
- do not invent work merely to reach a count or duplicate already implemented capabilities.

Preserve queue history and existing order. Do not skip a dependency. A blocked slice may be bypassed only for demonstrably independent work, with the reason recorded.

## 4. Build execution

Implement up to 12 eligible product slices per run, in queue order. Do not stop at inspection or recommendations when code can safely be implemented.

For every slice:
1. Confirm the current acceptance criteria and inspect the existing implementation before editing.
2. Implement real functionality, not a mock or documentation-only substitute.
3. Wire the full applicable path: UI/client → API/action → service/domain logic → persistence/database → event/worker/provider → user-visible result.
4. Add or update migrations, constraints, indexes, RLS/RBAC, validation, idempotency, retries, audit records and tests where required.
5. Handle loading, empty, success, failure, timeout, retry and authorization-denied states.
6. Reuse canonical product services and data models; do not create duplicate domain systems.
7. Update `NAV_MAP.md`, `QUEUE.md`, `LEDGER.md` and `STATE.md` with exact paths, contracts and evidence.
8. Verify the slice before marking it complete.

No fake product behavior: no fabricated customer or business data, fake success responses, placeholder buttons, unconnected forms, simulated payment/booking/approval, hardcoded provider credentials, pretend integrations, or TODOs represented as completed work. Test doubles are allowed only in isolated automated tests and must not leak into production paths.

## 5. Database, providers and infrastructure

Use version-controlled, repeatable migrations. Preserve existing data; use safe expand/backfill/contract patterns for risky changes. Enforce tenant isolation, server-side authorization, RLS/RBAC, constraints, transactional invariants and auditability as applicable.

If the database is accessible, inspect the actual target before migration, apply only authorized changes, and verify the resulting schema and behavior. If it is inaccessible, write and test the migration locally where possible, mark remote application BLOCKED, and never claim it ran.

Use configured provider adapters and secret stores. Keep credentials server-side. Preserve provider portability and existing redundancy/failover policy. A provider is not operational merely because its adapter compiles. Record missing credentials, legal approvals, quotas, account setup and external dependencies precisely.

Do not perform irreversible production actions, charge real money, send real customer communications, alter live inventory, or delete production data without explicit authorization.

## 6. Commit discipline

Work directly on `main` when repository policy permits. Do not create unnecessary branches or PRs. Never bypass branch protection.

For each product slice, commit implementation changes as **single-file commits**: one changed file per commit. Every commit message must begin with that slice's ID (for example, `DEG-SLICE-001:`). Keep the slice's file commits contiguous where practical. Tracking-file updates must also be committed individually and clearly prefixed with the relevant slice ID.

Before each commit inspect the diff, ensure the file belongs to the slice, preserve unrelated changes, and check for secrets. Record every SHA. If the platform's Git integration cannot create single-file commits or `main` is protected, report the exact limitation; do not claim compliance.

## 7. Verification — T1 and T2 are both required

Follow `docs/governance/VERIFICATION_PROTOCOL.md` and the product's build/release standards. This section establishes the minimum shared meaning; stricter product gates take precedence.

**T1 — implementation/local verification**
- focused tests for the changed slice, including negative and authorization cases;
- lint, typecheck, unit/integration tests and production build as applicable;
- migration validation, schema/type consistency and policy checks;
- static/security/architecture checks required by this repository;
- record exact commands, exit codes and skipped checks.

**T2 — exact-commit real-system verification**
- fetch/read back the committed files at their exact SHA;
- verify CI and migration state against that commit;
- run applicable browser/app E2E and real database/API/provider integration tests;
- exercise the end-to-end user journey, including failure/denied paths;
- verify runtime/deployment behavior when access exists.

T2 is not satisfied by compilation, a mocked response, a queued job, an HTTP 200 alone, or a screenshot alone. If live credentials, database access, test accounts or external systems are unavailable, run the strongest safe substitute and mark the corresponding T2 gate BLOCKED/UNVERIFIED. Never label a slice VERIFIED unless all required T1 and T2 acceptance checks pass.

## 8. Completion and evidence states

Use only honest states: `TODO`, `IN_PROGRESS`, `PARTIALLY_COMPLETED`, `BLOCKED`, `VERIFIED`, or `DONE_WITH_EXTERNAL_DEPENDENCY_UNVERIFIED`.

For each slice record ID, outcome, files, database/migration changes, tests/commands, T1 result, T2 result, exact commit SHAs, CI references, remaining limitations and next action. A code change is not automatically a verified capability. A passing build is not production readiness.

## 9. Zero-slice failure and mandatory queue refill

A run with zero implemented product slices is a FAILURE, never a successful audit. If fewer than five buildable slices remain, QUEUE REFILL must be attempted first. If zero slices are still implemented, state the exact cause and evidence (permissions, protected branch, broken environment, no eligible queue item after refill, unavailable dependency, or another specific blocker). Do not disguise the result as progress.

## 10. End-of-run records

Update and commit, as applicable:
- `docs/governance/QUEUE.md` — statuses, cursor and next eligible items;
- `docs/governance/NAV_MAP.md` — changed routes, components, APIs, services, DB objects, providers, tests and deployment surfaces;
- `docs/governance/LEDGER.md` — append-only evidence with commit SHAs and T1/T2;
- `docs/governance/STATE.md` — latest run entry, exact outcome, blockers and next actions.

Do not erase history. Do not mark unverified work complete. Ensure all affected tracking files are committed.

## 11. Final report

Report preflight, queue refill, slices attempted/implemented/verified/partial/blocked, database changes, T1/T2 evidence, commit SHAs, CI results, blockers and next queue items. If zero slices were implemented, explicitly state the exact failure cause.

The final response must end with this exact line:

Live site check: founder to confirm the site loads.


## 12. Founder-mandated independent verification constitution — ADR-017 (overrides conflicting execution shortcuts)

**ADR-017 is mandatory for every implementation slice and every agent until the founder explicitly declares DeGame launched and supersedes it through a new accepted ADR.** Read `docs/governance/ADR_REGISTER.md` (ADR-017) and the complete `docs/governance/VERIFICATION_PROTOCOL.md` before work.

The T1/T2 wording elsewhere in this prompt is a minimum, not a ceiling. ADR-017 requires the complete independent **T1–T5 + PG** verification model for every slice, scaled to the slice's actual risk and affected surfaces:

- T1 source/repository and exact-commit verification.
- T2 static/release verification: lint, typecheck, tests, build, security, dependency and architecture guards as applicable.
- T3 direct PostgreSQL/database verification: schema, migration history, grants, roles, RLS/FORCE RLS, policies, constraints, triggers, functions and behavioural isolation tests when DB is touched; explicitly mark not applicable only when no DB contract is affected.
- T4 functional verification: unit/integration/API/authenticated workflows, denied and failure paths, cross-tenant and role boundaries.
- T5 runtime verification: execute the app/service locally or in an authorized real runtime and exercise the actual journey. A compile or screenshot is not runtime proof.
- PG means direct PostgreSQL evidence, not merely a migration file, generated type, dashboard status or mocked repository.

**Independent evidence rule:** GitHub Actions, GitHub OIDC, Vercel checks/builds/deployments, and any third-party CI are supplementary signals only. They are never the acceptance authority and cannot replace independent source read-backs, locally executed checks, direct PostgreSQL verification or actual runtime tests. Do not use their green/red status to declare a slice accepted/rejected. Report them as context only.

**Slice gate:** Do not begin the next slice until the current slice has a recorded, evidence-backed disposition. A slice is VERIFIED only when every applicable T1–T5/PG gate passes. If a check cannot be performed, mark it BLOCKED, UNVERIFIED or NOT TESTED with the precise reason; do not convert absence of evidence into success. No false claims, inferred passes, or silent omissions.

For each slice, preserve exact commit SHA and read back changed files from that exact SHA; record commands, exit codes, test IDs, logs, database queries/read-backs, runtime observations, skipped checks, environment/toolchain and remaining risks in `LEDGER.md` and `STATE.md`. Keep database changes read-only unless separately approved. Never weaken RLS, migration guards, grants or safety checks to get a green result.


## Founder mandate — canonical Supabase runtime, replaceable provider adapter

- DeGame already has its canonical Supabase project and authentication. Reuse the existing project and existing Supabase Auth; do not create a second cloud Supabase project, paid branch, duplicate identity store, or replacement auth system as a prerequisite for development or ordinary authenticated verification.
- Current canonical runtime project is `dxijsbbdtwtbwdaajiyn` (Supabase project `degametv`, ACTIVE_HEALTHY, PostgreSQL 17). Treat this identifier as deployment/configuration metadata only; never hardcode project IDs, URLs, keys, vendor names or credentials in product/domain logic.
- Supabase is the current configured implementation behind the database/auth provider boundary. Keep provider-specific SDKs and configuration confined to the adapter/integration layer; domain features consume stable application ports/contracts. Preserve the existing Supabase Auth user/session lifecycle and existing database/RLS contracts. A future self-hosted PostgreSQL or another provider must be swappable by replacing adapter/configuration, not rewriting product modules.
- Runtime app configuration must be injected through environment/configuration and secret adapters. Public publishable keys may be client-side; service-role/database credentials remain server-side only. Never commit secrets or place privileged credentials in browser bundles.
- Verification policy: use the existing canonical Supabase project for read-only schema/auth/config inspection and explicitly non-destructive integration smoke tests. Run migration replay, SQL security suites and destructive/lifecycle fixtures against the repository's ephemeral local Supabase/PostgreSQL stack (the same Supabase engine and migration contracts), not against production and not against a newly provisioned paid cloud project. Authenticated browser fixtures should use Supabase Auth in that isolated local stack unless a separately approved non-production fixture on the canonical project is available. Do not mutate real user, wallet, payment, ticket, identity or creator data to satisfy tests.
- The GitHub OIDC remote-test-environment control plane and `DEGAME_CI_CONTROL_*` variables are not prerequisites for the normal local-Supabase verification path. Do not configure them to point tests at the canonical production project: the existing `ci-test-environment` function explicitly rejects using its own project as the disposable test target. Reconcile/remove that unnecessary remote-target dependency only after local migration replay and equivalent verification are working; do not weaken safety checks.
- No new Supabase project/branch, database migration, production setting change, or auth mutation is authorized by this mandate. This is an architecture and verification direction, not permission to alter production data.


## 13. Founder-approved live-database-first execution — ADR-021 (supersedes conflicting workflow clauses)

Read `docs/governance/ADR-021-LIVE-DATABASE-FIRST-DEVELOPMENT.md`. This accepted founder decision supersedes every conflicting instruction in this prompt, older governance snapshots and historical queue notes that make isolated/disposable databases the normal workflow, defer migrations, or block independent screen/Obi work.

- Use the canonical GitHub `main` repository and existing live DeGame database as the continuously reconciled development pair. Do not create/use isolated, disposable, throwaway, ephemeral or branch databases for normal development, migration replay or verification.
- For each DB-affecting feature slice, review live schema/history, commit the forward-only migration with its code, apply it to the canonical live database in the same slice, then immediately verify schema, migration ledger, grants, RLS, constraints and behavior. Do not defer the migration.
- Use direct read-only PostgreSQL inspection and safe non-destructive live probes. Never mutate real customer, identity, wallet, payment, ticket, entitlement, creator or financial records for test fixtures. Destructive/irreversible operations still require specific approval and a recovery plan.
- If a DB-dependent operation is unsafe or blocked, stop only that operation; continue independent UI/API/product work using existing contracts. No blanket baseline/A2/mobile blocker.
- Start the 17-screen + Obi programme now, in dependency order. Keep M06/M07 one live-room implementation. No fake behavior, guessed contracts, hardcoded providers, or false verification claims.
- ADR-017 T1–T5 + PG remains binding. PG evidence is read-only/non-destructive against the canonical live database. Destructive fixture checks are NOT TESTED/BLOCKED, not silently moved to a disposable DB.
- Preserve single-file commits, exact-SHA read-back and per-slice STATE/QUEUE/LEDGER/NAV_MAP evidence.


## 14. Founder-mandated build, isolation, promotion and live verification — ADR-022 (latest workflow authority)

Read and obey [ADR-022 — Build Real, Test Isolated, Promote and Verify Real](./governance/ADR-022-BUILD-TEST-PROMOTE-VERIFY.md). ADR-022 supersedes conflicting ADR-021 wording that prohibits isolated testing or makes isolation the final destination. ADR-021's safety protections remain binding.

**BUILD REAL. TEST ISOLATED. PROMOTE THE EXACT FIX. VERIFY REAL.**

- Implement fixes in canonical DeGame source. Never leave a fix only in a test fixture, mock, temporary environment or staging deployment.
- Use realistic isolated staging/temporary environments for seeded demos, destructive/experimental tests, lifecycle testing, payment sandbox, wallets, tickets, creator earnings, live events, subscriptions and mobile journeys. Keep their data, identities, storage, queues, credentials and financial activity separate from production.
- Mirror production architecture, schema, RLS/RBAC, provider capability contracts, runtime configuration and client journeys. Clearly label fixtures and any mocked external boundary.
- Reconcile and unify every tested fix into current main. If first prototyped in isolation, port it into canonical source and rerun the relevant checks against that exact canonical commit before promotion.
- Once ADR-017 T1–T5 + PG and release/safety gates pass, promote that exact tested artifact through the next eligible controlled release. Do not strand verified fixes in staging. Do not bypass required approvals, migration safety, legal/rights, provider-readiness, backup/recovery or financial controls.
- After promotion, independently read back the deployed build/source, live configuration, database schema/migration state, permissions and relevant real user journey. Staging and CI passes are not production proof.
- Destroy short-lived test isolation after evidence capture and promotion disposition; remove demo data and temporary accounts, revoke temporary credentials and verify cleanup. Retain audit evidence. Never destroy the permanent staging environment.
- Establish permanent production-architecture-mirroring DeGame staging as a required roadmap capability. Do not claim it exists until all required isolated services and promotion/cleanup controls are implemented and verified.
- Production completion requires LIVE-VERIFIED evidence. If promotion or live verification is blocked, keep the slice open and record the blocker; never claim production-fixed.
- This policy does not authorize destructive production tests, real-money transactions, customer-data fixtures, irreversible DDL, provider activation or production deletion without their separate approval.

For every slice, record the lifecycle states ISOLATED-TESTED → CANONICAL-SOURCE-RECONCILED → PROMOTED → LIVE-VERIFIED → CLEANED-UP (temporary isolation only), or BLOCKED with the exact reason. Permanent staging is retained and separately governed.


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


## 15. Founder-mandated continuous full-stack engineering DNA — ADR-024 (until launch)

Read and obey [ADR-024 — DeGame Continuous Full-Stack Engineering DNA Until Launch](./governance/ADR-024-CONTINUOUS-FULL-STACK-ENGINEERING-DNA.md) for every slice. Do not split feature delivery into frontend-only/backend-only/database-only handoffs: build each user outcome as one coordinated vertical slice across all applicable routes/components, typed APIs, backend/domain services, persistence and migration, authorization/RLS, events/workers, provider adapters, notifications, responsive experience, mobile clients and observability. Reconcile contracts continuously; inspect and reuse canonical systems; fix root causes with bounded attempts; prove the real journey, including failure and denied paths. No dead controls, missing navigation, schema/API drift, guessed contracts, fake success, duplicated domain systems or visual-only completion.

Follow DeGame's accepted Premiere Night design system with clear Monzo-inspired interaction and Bento-style modular layouts; verify adaptive phone/tablet/desktop behavior and accessibility as part of each relevant slice. Keep provider integrations vendor-neutral behind the existing Provider Fabric/Vault. Implement adapter contracts and conformance tests before credentials arrive where feasible; request operator selection when a real provider choice is needed; never invent credentials or activate a provider without approval. Prepare reviewed forward-only migrations alongside feature code, but production application remains governed by exact migration reconciliation, ADR-017/021/022/023, backup/recovery and release approvals. Do not bypass unresolved migration blockers.

Use bounded diagnosis, avoid speculative retry loops and unnecessary GitHub Actions/deployment fan-out, preserve one-file-per-commit discipline, and stop at each evidence checkpoint under ADR-017 T1–T5 + PG. Record exact source SHA, checks, database/runtime evidence and limitations. Canonical DeGame `main` is the implementation authority; isolation is test-only and never a production dependency. This ADR applies only to DeGame's own repository and systems. The connected Lovable project must remain completely untouched and must not be opened, edited, built, deployed, configured, queried or used as a dependency. Binding until the founder declares DeGame launched or supersedes the ADR.


## Founder scope overlay — 2026-12-29 (mandatory)
Before selecting implementation slices, read [Founder Scope Reconciliation](./product/FOUNDER_SCOPE_RECONCILIATION_2026-12-29.md) and reconcile it against the current source, schema, ADRs, detailed contracts and current dated state overlay. It adds the complete DeGame brand/product/UX scope, universal creation/content identity, Twitch/Kick-class live requirements, hybrid live access, monetisation/ads/Premium, and platform-wide Trust & Safety (reports, manual review, appeals, AI-assisted moderation, configurable word rules and age assurance). It also requires the canonical Obi 22-step case study and a separately specified Elorae clean-room workstream.

Do not treat founder-proposed table names, columns, enums, RPC names/signatures, query keys or Edge Function names as existing contracts. Inspect actual source and canonical Supabase schema first; reconcile with existing entities and RPCs; preserve history and authorization; prepare reviewed forward-only migrations. This scope entry authorises documentation reconciliation only, not production schema mutation, payment/provider activation, public LIVE or deployment. Keep Paystack disabled and public live email routing disabled. Preserve ADR-026: DeGame Native is the primary media engine.


## Historical scope preservation overlay — 2026-12-29 (mandatory)
Read `docs/product/HISTORICAL_SCOPE_GAP_REGISTER_2026-12-29.md` together with the Founder Scope Reconciliation and all canonical linked specs. The new scope summary is not a replacement for the established Premiere Night ticketing/guest checkout, 17-screen baseline, Obi viewer-first journey, KYC/KYB, Pages/teams, badges/milestones/plaques, Creator→Affiliate→Partner, referrals, seat holds/reservations, private screenings/preorders, protected playback leases/DRM, simulcast/destination OAuth, multi-currency double-entry ledger, reserves/payout reconciliation, first-party Advertiser Studio, Expo/native clients, independent frontend/backend hosting, provider fabric, notification/support, privacy, and operational recovery requirements. Preserve explicit exclusions: music publishing and live shopping/physical product sales remain out of scope unless the founder changes them; artist performances require rights cleared for the exact use.

**P0 scope integrity:** `docs/obi22-tracker.md` labels J22 undefined but contains scope for shared auth/pass/playback/creator APIs, native OTA lifecycle and cross-device failure/recovery; inventory item 22 is cross-device repetition of core journeys. Reconcile this existing scope to the canonical Obi case study and inventory item 22; do not invent, erase or renumber it. Recover Elorae's exact clean-room definition from authoritative artefacts before implementing its product scope. Extend Premiere Night rather than replacing it with a competing bento design system. Reconcile the proposed mobile Home/Discover/Create/Inbox/You navigation with My Seats, Studio and Admin modes so no canonical destination disappears.

## Founder-approved Page / Creator / ticketing architecture — 2026-12-29

Page is DeGame's sole user-facing term for the public creator/organisation destination, equivalent in role to YouTube/Twitch/Kick channels but broader. Do not use Channel in UI, navigation, onboarding, marketing, routes or product documentation. Legacy technical database/API identifiers may remain only for compatibility until reviewed; do not blindly rename schema or create a parallel Channel model.

A Page combines video catalogue, Shorts, collections, community, livestream player/chat/schedule/VOD/clips, follows and memberships, plus films/series, podcasts, events and ticketing. Capability-aware public sections: Home, Videos, Shorts, Live, Films & Series, Podcasts, Events, About. The Page header carries avatar/logo, cover, name, handle, description, applicable Trust indicator, Follow, eligible Membership and Share actions. Studio manages Page operations; Page is not a second personal account.

Keep three concepts distinct: Account is the person's canonical identity; Creator is a progressive capability attached to that same identity; Page is a distinct public destination and organisation/permission boundary. Creator progression is Creator → Affiliate → Partner. Page creation does not approve creator capability, KYB, seller status or payout eligibility. Organisation Pages can exist independently of an individual creator account.

Page authenticity: owner-requested grey LinkedIn-style indicator, gated by KYB/company review and approval of the Page's company payout account. It indicates reviewed organisational authenticity; it is not paid and is not inherited from an individual's creator approval. Team-member workplace affiliation is available only while the person actively belongs to a currently verified Page. Trust badges: Identity Verified, Page Verified, Team Member Verified. Paid: DeGame Plus, Studio Pro. Merit: Partner, Top Creator, Top Organizer, Rising Star/earned recognition. Paid never implies Trust. Show one contextually selected badge beside a name in chat/comments; show the full applicable set on profile/Page.

Milestones: Audience, Tickets, Live and Watch; each Bronze/Silver/Gold/Diamond. Award virtual plaques first; physical plaques follow eligibility review and fulfilment. Affiliate/referral capability applies to creators and fan/promoter ticket referrals. Attribution is server-authoritative; credit settles only after verified payment and reverses on refund/chargeback.

Commercial boundary: DeGame is platform and ticketing infrastructure, not seller of goods/services. Do not create a general goods/services marketplace or make DeGame merchant of record. The creator/organiser/Page is seller of record; ticket detail, checkout and receipt identify “Sold by [verified legal name]”. A Page cannot sell tickets or withdraw until KYB/company review and its company payout account are approved. Legacy paid-VOD purchase language conflicts with the ticketing-only commercial boundary: keep unresolved and do not implement paid digital-content checkout until founder explicitly reconciles it.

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


## Founder-approved DeGame brand implementation rules — 2026-12-29

Use `docs/brand/DEGAME_BRAND_GUIDELINES_v1.0.md` as the source of truth for the entire platform. Brand essence: “Entertainment Without Boundaries.” Brand promise: “Create. Share. Discover. Experience. Earn.” Use supplied logo files exactly; never redraw, stretch, recolour, rotate or pair the wordmark and mark together. Tokens: `#080808` Midnight Black, `#171717` Charcoal, `#FFFFFF` Pure White, `#A1A1AA` Soft Grey, `#FFB400` Marquee Gold, `#ED1C18` Live Red. Gold is the accent/highlight; Live Red is reserved for LIVE state and approved dot outline. Poppins is the recommended typeface. Follow the guideline's clear-space, minimum-size and contrast rules.

Brand every user-facing and operational surface, including public site, authentication, onboarding, viewer and Creator experiences, Page, Studio, Live, Discover, Create, Inbox, You, Events, ticketing/checkout, wallet, notifications, messaging, community, Admin, email, errors, loading/empty states and PWA. One central versioned Brand System controls logos, tokens, typography, metadata, email and PWA. Admin changes must be authenticated, capability-gated, version-checked and audited, and supported changes must propagate without rebuild. Keep tenant/white-label inheritance and provider/hosting independence. Do not hardcode the brand separately in components.

Page is the sole product-facing term for the public destination; never use Channel in UI, navigation, onboarding, marketing, routes or product docs. Keep content formats unified and Page sections capability-aware. Universal countdown applies to any scheduled item; ticketed Events transition to live only when an authorised organiser starts the broadcast, and live entry is granted through server-verified ticket entitlement.

Current brand rollout status: partial. Runtime source normalization and Admin preview are committed, but the production `platform.default` registry row remains legacy version 2 until an authorised Admin saves the approved identity. Do not claim platform-wide production activation or deploy before verification.


## 2026-12-31 mandatory production-readiness scope overlay

Before selecting work, read [docs/governance/PRODUCTION_READINESS_PROGRAM_2026-12-31.md](./governance/PRODUCTION_READINESS_PROGRAM_2026-12-31.md) and reconcile it with the existing QUEUE, ROADMAP, STATE, LEDGER, NAV_MAP, Product Constitution, accepted ADRs and detailed domain contracts. This programme is additive and must not erase previous requirements. Execute PRP-00–PRP-13 in dependency order; begin with baseline revalidation, Vault/API and Creator Management P0s. Maintain provider/vendor agnosticism, runtime swappability/removability, no hardcoding, DeGame-owned Central Vault, Native-first media, canonical domain services, no production mocks/placeholders, real end-to-end evidence, existing live DB/migration safety, Cloudflare-only production deployment and main-only discipline. Do not claim full production readiness until every relevant real user journey and independent release gate in the programme passes. Documentation is not implementation evidence.

## Additional binding founder requirements — parity, bento UX and Admin CMS
Before implementing live, design or Admin slices, read ADR-027, the expanded competitor benchmark, design system, Master Product Specification and PRP-14–16.

- Benchmark Twitch, Kick, YouTube Live and TikTok LIVE capability-by-capability. Preserve all established DeGame features and event/ticketing/commerce differentiation. Never claim blanket parity; record native/provider-assisted/policy-blocked/intentional-difference status with evidence.
- Use one evolved DeGame design system: Monzo-inspired clarity, typography, whitespace and frictionless interaction combined with responsive bento cards, rich content, meaningful icons and DeGame's Afro-modern cinematic Premiere Night identity. Do not copy another brand's UI. Remove jargon and unnecessary copy across the platform without deleting legally required disclosures.
- Admin is a first-party WordPress-class CMS/control plane. Target ≥90% of routine content/platform configuration through persisted no-code workflows without code edits/rebuilds. Include blocks/templates, pages, menus, rich text/media, taxonomy, campaigns, metadata, preview, approval, scheduling, revisions, rollback and runtime configuration.
- CRUD/God Mode: stable UUID resource identity while preserving canonical keys. Support create/read/update/rename/archive/restore/safe-delete/clone/recreate/import/export and dependency-aware bulk actions. God Mode is least-privilege, time-bound and audited—not a security bypass. Enforce step-up auth, tenant/object authorization, reason capture, dual approval for high-risk actions and rollback.
- No fragmentation: one route/permission registry, one typed configuration registry, one provider fabric, one canonical data model per domain and reusable UI primitives. Never create duplicate CMS, media library, provider registry, wallet, ticket or identity engines.


## Mandatory Twitch × Kick implementation control (2026-12-31)

Before implementing any live, creator, community, monetisation, media, analytics or discovery capability, read:
- `docs/governance/TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md`
- `docs/governance/PRP-17_TWITCH_KICK_QUEUE_ADDENDUM.md`
- `docs/product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md`

Treat PRP-17 as additive to PRP-00–PRP-16 and all accepted DeGame contracts, not as permission to skip current queue dependencies or safety gates. Reuse canonical domain systems; no duplicate sources of truth. Implement only dependency-ready vertical slices on `main`, one file per commit with exact-main read-back. Do not claim a capability complete without real E2E and ADR-017 T1–T5 + PostgreSQL evidence. This documentation does not authorize production DDL, provider activation, money movement or deployment.


## Final Twitch × Kick completeness reconciliation — 2026-12-31

Before executing any Twitch × Kick work, read `docs/governance/TWITCH_KICK_FINAL_RECHECK_2026-12-31.md`. PRP-17 is the single integrated programme; DG-LIVE-EXT-01–11 map into PRP-17A–N. PRP-17L covers optional external OAuth/API/EventSub/relay integrations, PRP-17M public marketing/help/creator education, and PRP-17N cross-cutting assurance. Preserve the 2026-12-25 Kick/Twitch Capability Reconciliation, all 30 DG-TK journeys, Obi 22-step, 17-screen/82-route and ADR-017 evidence. Use Page as DeGame's user-facing creator destination. This remains documentation scope; PRP-17 is OPEN and implementation is not certified.

## Binding deployment and tooling rule — ADR-028

Before deployment/release/tooling work, follow [ADR-028 — Provider-Agnostic Deployment and API-First Development Tooling](./architecture/ADR-028-DEPLOYMENT-PLATFORM-PORTABILITY.md). Cloudflare is the current temporary deployment target, not a hardcoded architecture dependency. Keep deployment behind a centralized typed provider adapter/registry so it can be switched, replaced or removed without scattered changes. Prefer direct authorized APIs (GitHub, database, Cloudflare and other connected APIs) for work they can safely perform. Use the existing Vercel sandbox associated with ogbuefiigotuk@gmail.com only when a checkout, local toolchain, browser/device runtime or isolated execution is actually required; resume it rather than creating another. Vercel is development/testing only and must never be used for production deployment. Minimize unnecessary calls, checkouts, builds and deployments without skipping ADR-017 verification.

## Central Vault workload authentication and creator-scope isolation — binding

- Internal Supabase Edge Function-to-DeGame API Central Vault calls MUST use short-lived HMAC-SHA256 assertions bound to the exact request-body hash, audience, action, capability, provider key, secret kind, actor UUID where applicable, and issue/expiry time. Raw static service-token or bearer-header authentication is not an accepted workload path.
- Creator-scoped OAuth, relay and session secrets MUST require the authenticated creator UUID in both the signed assertion and the Central Vault storage namespace. Global provider resolution MUST NOT resolve creator-scoped keys. Audit metadata alone is not an isolation boundary.
- Prefer `DEGAME_VAULT_RESOLVE_HMAC_KEY`. During migration only, `DEGAME_VAULT_SERVICE_TOKEN` may be consumed as an HMAC signing-key alias; it MUST never be transmitted as a bearer token. Do not create, rotate or expose secret values through source control or chat.
- The live-destination-oauth migration from Supabase Vault to Central Vault requires metadata-only PostgreSQL operations and an explicitly approved migration/deployment gate. Passing local tests/builds does not authorize production mutation.
