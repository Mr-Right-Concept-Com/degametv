# DeGame — Authoritative Source-of-Truth Reconciliation

**Status:** ACTIVE CONTROL OVERLAY — authoritative current status as of 2026-12-18  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch:** `main`  
**Last audited application-source HEAD:** `1eef0750f441442b23ac9674a1ac00e72c546b3c`  
**Product:** DeGame  
**Canonical public origin configured in runtime:** `https://degame.tv`  
**Production certification:** NOT GRANTED  
**Implementation posture:** Continue only from the reconciled queue and accepted controls in this document and the Control Index.

> This document is the current-state reconciliation overlay. It supersedes stale status statements, queue cursors, mobile task statuses, deployment assumptions and environment summaries in older documents. Older records remain historical evidence; do not rewrite history to make it appear current. Product scope and durable architecture remain defined by the Constitution, accepted ADRs and Master Product Specification. If source evidence contradicts this overlay, stop and update this overlay through a dated, evidence-backed reconciliation before implementation.

## 1. Authority and single-source-of-truth rule

The repository's control set is the only implementation authority for DeGame. Chat instructions, old prompts, external planning documents, editor-generated plans, screenshots and unreviewed PRs are inputs, not competing specifications. Founder-approved new requirements become authoritative only after they are reconciled into the relevant product contract, ADR (when architectural), roadmap, queue and acceptance tests.

Authority order:
1. Product Constitution — identity, mission, invariants and product boundaries.
2. Accepted ADRs — durable architecture and explicit supersession.
3. Master Product Specification + detailed domain contracts — intended product behavior and acceptance journeys.
4. Design System — experience and interaction standards.
5. Verification Protocol / ADR-017 — proof and release gates.
6. Roadmap — strategic phase map.
7. This reconciliation overlay + QUEUE — current verified status and next execution order. This overlay wins over stale status text elsewhere; QUEUE supplies task detail.
8. STATE — current blockers and evidence pointers; LEDGER — append-only history; NAV_MAP — verified implementation topology.
9. Master Prompt / AGENTS — execution procedure, subordinate to all accepted product controls.

No implementation agent may choose work from an old prompt, a standalone planning document, a stale queue paragraph or a UI screenshot if it conflicts with the current controls. New user materials must be triaged as: requirement, correction, enhancement, design reference, evidence, dependency, or rejected/out-of-scope proposal. Preserve provenance and record disposition.

## 2. Exact repository baseline

- Current `main` HEAD observed: `1eef0750f441442b23ac9674a1ac00e72c546b3c`.
- The source tree includes the TanStack Start/Router web application, Nitro server output configuration, PWA, existing Flutter client under `native/`, and an Expo client under `expo/`.
- Recent main commits after the previous mobile documentation checkpoint include native session restoration, account/pass access, ticket checkout entry and checkout CTA integration, notification capability configuration, password recovery and deep-linked recovery, and connection to existing creator onboarding. The newest observed commit is `1eef0750f441442b23ac9674a1ac00e72c546b3c` ("feat(mobile): connect account to existing creator onboarding").
- These commit messages prove source changes were committed, not that the complete user journeys passed independent functional/runtime verification. Do not mark a capability complete from commit titles.
- The latest recorded mobile state in STATE/LEDGER says DEG-MOBILE-001 is PARTIALLY IMPLEMENTED. A prior verification recorded a public `/api/public/version` 200 response, but `/api/public/whats-on` returned 500 pending auth/API binding work; generated mobile contract compatibility was blocked. The newer commits must be re-tested against the current HEAD.
- The latest recorded build artifact correction says `npm run build` writes to `dist/` and the Node start entry is `node dist/server/index.mjs`; older `.output/server/index.mjs` statements are historical and must not be used as current instructions without rechecking.
- The runtime `platform_settings.public_site_url` was read back as `https://degame.tv`. DNS, TLS, public reachability and production deployment are NOT verified. The GitHub repository metadata homepage still points at an old Vercel URL; this metadata is stale and is not a product architecture dependency.
- The canonical Supabase project remains the existing project `dxijsbbdtwtbwdaajiyn` and its existing Supabase Auth. No second identity system or project is authorized.

## 3. Current verified / partial / blocked disposition

Statuses below deliberately distinguish source presence from working product capability.

| Area | Current disposition | Evidence / limitation | Next proof or action |
|---|---|---|---|
| Product identity and UX target | DEFINED | DeGame; The Premiere Night; `degame.tv`; Constitution and product specifications | Preserve; reconcile future founder inputs |
| TanStack web routing | SOURCE IMPLEMENTED; acceptance OPEN | STATE records 62 native file routes, removal of React Router runtime/catalog, lockfile/install/build/SSR checks and idempotent generator checks | Re-run exact-HEAD static/build/SSR and full T1–T5; authenticated viewer/creator/admin E2E remains unexecuted |
| Portable Node/Nitro runtime | SOURCE IMPLEMENTED; host-neutral runtime check recorded | Latest build record points to `dist/server/index.mjs`; no host is mandatory | Verify clean build/start from exact HEAD; host deployment optional |
| Supabase identity | CANONICAL ARCHITECTURE ACCEPTED | Existing Supabase Auth is the sole identity/session authority; preview broker removed | Verify web and Expo session lifecycle, refresh, revoke, sign-out, recovery and role boundaries |
| Expo native app | PARTIALLY IMPLEMENTED | `expo/` exists; recent commits add account, checkout entry, notification capability config, recovery/deep links and creator onboarding connection | Audit every screen and API against canonical contracts; run Expo typecheck/build/device tests; do not infer feature completion from commit titles |
| Native ticketing | PARTIAL / NOT END-TO-END CERTIFIED | CTA is connected to existing checkout entry; account/pass access is wired in source | Prove quote → checkout → payment return → idempotent pass/ticket → receipt → claim/recovery → refund/reversal; no parallel payment or ticket system |
| Native playback/live access | NOT PROVEN COMPLETE | Existing route and entitlement contracts are referenced in the mobile plan; no full native playback acceptance evidence observed | Prove entitlement checks, signed playback, live/replay, expiry, denial, reconnect and background/foreground behavior |
| Native push | CAPABILITY CONFIGURED; DELIVERY UNPROVEN | Native notification capability configuration commit observed | Prove consent, device registration/revocation, outbox dispatch, provider delivery, deep-link routing and failure/retry on physical devices |
| Native deep links/account lifecycle | PARTIAL | Password recovery and deep-linked recovery commits observed | Verify cold/warm links, unknown-host rejection, web fallback, email verification, recovery, account deletion and session revocation |
| DeGame-controlled OTA | NOT PROVEN / OPEN | No accepted implementation or verification evidence located in the reviewed current-state records | Define signed manifest, channel/rollout, compatibility floor, rollback and provider-neutral distribution contract before implementation |
| Creator / Studio permissions | PARTIAL | Existing Studio team permission hardening and permission matrix are documented; authenticated role E2E is outstanding | Verify owner/admin/member action matrix, server enforcement, approval gates, invitation lifecycle, revocation and tenant isolation |
| Pages / organization storefront | SPECIFIED; IMPLEMENTATION NOT CERTIFIED | First-class Page contract and organization/Page requirements exist; STATE previously says no Page table and channels are not a substitute | Re-audit current schema/source; design only as an additive canonical Page entity reusing Studio, verification, seller identity and existing ledger |
| Badges / milestones / plaques | SPECIFIED; OPEN | Trust/Paid/Merit separation and achievement lifecycle appear in roadmap/blueprint; no complete evidence | Implement registry, eligibility, expiry/revocation, anti-fraud and fulfilment after source/schema audit |
| Creator levels / affiliate / partner earnings | SPECIFIED; OPEN | Founder blueprint defines distinct progression and referral concepts; no complete end-to-end evidence | Reuse existing ledger; prove verified-payment posting and refund reversal |
| Catalogue / rights / publishing | BASELINE AUDIT REQUIRED | Product specifications define canonical catalogue, rights, QC and publication lifecycle; current full lifecycle not certified | Inventory actual tables, APIs, storage, permissions and workflows; prove publish/unpublish lifecycle |
| Live broadcast / recording / replay | BASELINE AUDIT REQUIRED | Product roadmap defines capability-based ingest and media execution; provider-backed E2E not established | Trace adapters, provisioning, signed webhooks, ingest, recording, transcode, replay and failover |
| Commerce / wallet / ledger | EXISTING DOMAIN; FULL ACCEPTANCE OPEN | Existing checkout/payment/payout and financial systems must remain canonical; PR #2 candidate gaps include atomic reservations and settlement/outbox invariants | Prove guest and registered purchase, duplicate/failure/refund/reversal and ledger reconciliation; never create a second wallet/ledger |
| Provider Fabric | PARTIAL / NON-CONFORMANCE TRACKED | Existing registry/bindings and provider adapters exist; portability audit found residual DNS/domain and legacy setting coupling | Inventory every active provider-specific call, SQL routine, credential reference and runtime setting; no provider SDK or vendor wire format in domain logic |
| Domain control | BLOCKED FOR PROVIDER-NEUTRAL ENABLEMENT | Deployed function audit found hardcoded Cloudflare DoH, legacy `degametv.com` roots/labels and no active DNS resolver/domain SSL binding | Define configured DNS resolver/domain adapters and verify domain ownership before changing release roots or enabling domain workflows |
| Email | REGISTRY PATH EXISTS; LEGACY CONFIG CLEANUP OPEN | `dispatch-email` uses provider runtime config for email; legacy `email_provider=resend` setting is not the active selection path per audit | Trace all consumers; remove/retire legacy records only after proving no active consumer |
| Hosting and canonical origin | HOST-NEUTRAL ARCHITECTURE; DOMAIN OPS UNVERIFIED | Vercel config removed; canonical origin read-back; no DNS/TLS/reachability proof | Keep host optional; verify DNS/TLS separately without making any vendor a product dependency |
| Migration recovery | LOCAL BASELINE/REPLAY EVIDENCE PARTIAL; PRODUCTION HISTORY UNRECONCILED | Current records include conflicting historical counts and a local baseline decision; local reset was recorded as exit 0 but lint/security assertions failed. A2/migration replay has also been reported blocked. | Freeze production DDL/history operations. Reconcile current migration directory and all latest A2 evidence before deciding any local baseline/archive/replay approach. Never infer remote history repaired |
| Authenticated E2E | BLOCKED / NOT RUN | Viewer/creator/admin secrets and approved isolated Supabase test fixtures were not configured in earlier CI; latest native commits need current-HEAD re-test | Use disposable local Supabase/Postgres fixtures; do not point destructive tests at canonical production |
| Production release | NOT CERTIFIED | No complete T1–T5 + PG acceptance, no DNS/TLS proof, no production-domain smoke, no complete native device certification | No GO decision until all applicable release gates pass |

## 4. Migration and database safety — binding clarification

Older audit documents contain different local/remote migration counts and competing historical recovery proposals. They are evidence snapshots, not permission to mutate the current migration directory or production.

Until a new, evidence-backed migration ADR explicitly supersedes the existing safety mandate:
- Do not run `db push`, migration repair, production DDL, production reset, destructive SQL or migration-history mutation.
- Do not edit, rename, reorder, archive, move or delete historical files in `supabase/migrations/`.
- Do not assume the baseline/archive proposal in an older ADR is approved for production or that it supersedes the founder's later A2 replay mandate.
- Re-read the current tree, all migration files, current A2 workflow and audit artifacts; establish exact local file count, remote ledger count, raw and normalized hashes, duplicate prefixes, replay ordering and failing statement in an isolated disposable local database.
- Build and prove an isolated ordered replay manifest without changing historical SQL. Any production repair must be additive and forward-only, separately reviewed and explicitly authorized.
- Keep one existing Supabase project, one Auth authority, one wallet and one immutable financial ledger.

If evidence is unavailable, mark the migration item BLOCKED. Do not choose between contradictory historical plans by guesswork.

## 5. Verification standard

ADR-017 remains mandatory until launch and supersedes any weaker T1/T2-only shortcut:
- T1 — exact source/commit read-back and repository integrity.
- T2 — static, dependency, type, lint, unit, build and security checks applicable to the slice.
- T3 — direct PostgreSQL schema, grants, RLS, policies, constraints, triggers, routines and isolation evidence when DB contracts are touched.
- T4 — real functional/API/authenticated positive, denied, failure, retry, idempotency and cross-tenant journeys.
- T5 — actual runtime/device execution of the user journey.
- PG — direct PostgreSQL evidence, not mocks, generated types or migration-file presence.
- GitHub Actions, Vercel and other CI/deployment statuses are supplementary telemetry, not acceptance authority.
- A check not run is NOT TESTED; a failing check is FAILED; an unavailable dependency is BLOCKED; partial evidence is PARTIAL. Never report these as PASS.
- Every accepted slice records exact HEAD, changed paths, commands, exit codes, test IDs, read-backs, logs, database evidence, runtime/device evidence, skipped checks and residual risks in LEDGER and STATE.

## 6. Updated execution order — authoritative current cursor

The older QUEUE cursor claiming that the current HEAD is still at the 2026-12-15 baseline audit is stale. The baseline audit must be refreshed against the current HEAD before feature implementation. Work is ordered as follows:

1. **DEG-BASE-002 — Current-HEAD source and control reconciliation (IN PROGRESS).** Reconcile every control document, current source tree, recent commits, workflows, current migration files, generated artifacts and active API contracts. Deliver a path/contract/status matrix and update STATE, QUEUE, NAV_MAP and LEDGER. No feature work until baseline gaps and contradictions are dispositioned.
2. **DEG-MOBILE-007 — Expo current-source audit and journey verification (TODO; independent audit slice).** Inspect all `expo/**`, shared API routes/schemas, auth integration, payment/ticket contracts, playback and push. Test current commits. Record each screen/API as source-only, functional, blocked or verified. Do not start new feature development until the audit is complete.
3. **DEG-DB-A2-001 — Migration recovery evidence refresh (BLOCKED on exact current evidence).** Preserve historical files and production. Recompute inventory/hashes and prove isolated replay with no production DDL/history changes.
4. **DEG-IDENTITY-001 — Identity, Creator/Business onboarding and permissions.**
5. **DEG-CATALOG-001 — Catalogue, media assets, rights, QC and publishing.**
6. **DEG-COMMERCE-001 — Guest-first checkout, ticket/pass lifecycle, refunds, ledger and settlement.**
7. **DEG-PLAYBACK-001 — Secure playback, live/replay access, expiry and policy.**
8. **DEG-LIVE-001 — Broadcast, ingest, recording, transcode, replay and provider lifecycle.**
9. **DEG-CREATOR-001 — Studio/Create, Pages, team permissions, badges, milestones, referrals and creator growth.**
10. **DEG-COMMUNITY-001 — Chat, moderation, polls, gifts, reports and appeals.**
11. **DEG-DISCOVERY-001 — Search, live directory, premieres, follows, channels and recommendations.**
12. **DEG-OPS-001 — Provider Fabric, Vault, DNS/domain/email/storage/queue adapters, runtime controls and observability.**
13. **DEG-MOBILE-001 — Complete Expo/native parity, notifications, deep links, OTA and store/release hardening.** Existing implementation is partial; do not restart or duplicate it.
14. **DEG-ADMIN-001 — Mission Control / God Mode.**
15. **DEG-INTEGRATIONS-001 — External platform OAuth and multistream.**
16. **DEG-AI-001 — AI assistance with human approval, privacy, safety and cost controls.**
17. **DEG-RELEASE-001 — Complete T1–T5 + PG, security, accessibility, performance, resilience, restore, financial and production certification.**

Independent audit slices may proceed only when they do not violate a blocked dependency. No item may be marked done because a route, UI, migration file, workflow or plan exists.

## 7. CI and cost controls

- Do not trigger broad workflows for documentation-only changes unless a required docs/control validation exists.
- Before any code push, inspect workflow triggers, path filters, concurrency/cancellation, required checks and latest baseline.
- Avoid duplicate push + workflow_dispatch + pull_request execution for the same change.
- Prefer local deterministic verification first; run the smallest applicable workflow once.
- Never remove existing OIDC workflows or start hosting/self-hosting/OIDC-removal work as a side effect. OIDC is not a prerequisite for the normal local Supabase verification path.
- Do not add new paid test infrastructure or a second Supabase project.
- Do not trigger deployments or mutate billing, DNS, production providers or secrets as part of documentation reconciliation.

## 8. Portability and no-hardcoding invariants

- Product/domain logic must not depend on a hosting vendor, cloud provider, payment provider, email vendor, DNS vendor, media vendor, AI vendor, database vendor or client framework.
- External systems are selected through typed capability contracts, runtime configuration, provider registry/bindings and server-side secret references.
- No provider-specific SDK, webhook payload, SQL dialect or vendor URL outside its adapter boundary.
- No credentials, project IDs, deployment URLs, provider names or environment-specific endpoints embedded in product logic.
- Canonical product origin is runtime-configured; hosting is swappable and optional.
- Keep Supabase as the current configured adapter and canonical Auth implementation, without treating Supabase as the product domain model.

## 9. Document synchronization rules

For every accepted change:
- Update the detailed product/architecture contract if behavior or architecture changes.
- Update ADR_REGISTER and add an ADR for durable architectural decisions.
- Update ROADMAP only for strategic phase/scope changes.
- Update QUEUE with a stable ID, dependencies, precise status and acceptance evidence.
- Update STATE with current status/blockers and exact evidence.
- Append LEDGER with immutable dated history and commit SHA.
- Update NAV_MAP only after verifying actual routes, API, tables, functions, providers and tests.
- Update CONTROL_INDEX if authority, document paths or reading order changes.
- Update root/agent execution prompts only when mandatory execution rules change; they must link to controls rather than duplicate mutable status.
- Mark old plans/audits as historical or superseded; never silently delete them.

## 10. Open reconciliation items (must remain visible)

1. Reconcile the current migration strategy conflict between historical archive/baseline ADR and the later founder-directed A2 isolated ordered replay mandate.
2. Verify the latest mobile API/auth binding and whether `/api/public/whats-on` still fails.
3. Confirm actual Expo package scripts, build profiles, native configuration, app identifiers, signing and OTA architecture.
4. Verify playback/live access and push delivery; capability declarations alone are not proof.
5. Reconcile current runtime domain settings and hardcoded DNS/domain-control behavior before enabling custom domains.
6. Trace all legacy settings and provider-specific SQL/function consumers before cleanup.
7. Refresh route/API/database/provider inventory and 17-screen route acceptance against current HEAD.
8. Obtain isolated authenticated viewer/creator/admin test fixtures and run role journeys.
9. Verify canonical domain DNS/TLS/reachability and host-neutral production runtime without making a host vendor mandatory.
10. Reconcile GitHub repo metadata homepage and any old Vercel URL references as metadata-only cleanup, not product dependency.
11. Determine exact current migration and CI run state; no old run or audit snapshot may be treated as current without exact-SHA read-back.

## 11. Launch gate

DeGame is not production-certified until every launch-critical capability has:
- an accepted product/domain contract;
- real persistence and server-side authorization;
- positive, negative, failure, retry and idempotency tests;
- T1–T5 + PG evidence at an exact commit where applicable;
- real provider/device/runtime proof for external capabilities;
- operational, security, privacy, rights, accessibility and financial controls;
- verified domain/runtime configuration and rollback readiness;
- an explicit founder GO decision.

Documentation reconciliation does not equal implementation completion. This overlay authorizes the next work to be the current-HEAD audit and reconciliation, not an assumption that all product features are ready.


## 12. Founder conversation reconciliation and exact-current-source correction (2026-12-18)

The durable founder inputs and mobile acceptance requirements are captured in [FOUNDER_REQUIREMENTS_REGISTER_2026-12-18.md](../product/FOUNDER_REQUIREMENTS_REGISTER_2026-12-18.md). It is a binding requirement supplement under the Control Index, not a substitute for the product Constitution, accepted ADRs or detailed contracts.

**Current repository evidence, correcting earlier snapshot wording:**
- Historical main HEAD at the Section 12 snapshot was c9df10dc3467f9d127df8feb644476d3b83866e7. This is superseded by the current-main inventory in Section 15 below.
- The current tree has one active SQL migration in supabase/migrations/ and 278 SQL files in supabase/migrations_legacy_archive/. The active 20261217135129_production_schema_baseline.sql is configured for disposable local replay only. This does not establish remote migration-history reconciliation or authorize production deployment/reset.
- Workflow run 50282356803 (push on c9df10d...) completed with failure. Job step Replay baseline and forward migrations succeeded; Lint database functions and SQL security tests failed. The status response did not include their failure diagnostics, so causes remain undiagnosed. The run proves local baseline replay reached the lint/test stages, not database certification.
- .github/workflows/migration-replay-reconciled.yml currently runs on every push to main; its pull-request trigger is path-filtered to migration/test/config/workflow files. Documentation-only commits therefore trigger an unnecessary database workflow. This is a cost-control defect to fix in a separate, narrowly scoped CI slice; do not change it during this documentation reconciliation.
- The current Expo tree contains generated expo/lib/api.gen.ts and expo/lib/api-contract.json; the earlier claim that these files were absent is stale. Reproducible generation and endpoint runtime remain unverified.
- Expo source currently uses existing Supabase Auth in expo/lib/supabase-auth.ts; event detail hands ticket purchase to the configured public web checkout; local notification scheduling exists but remote push registration/delivery is not proven. No expo/eas.json, expo-updates dependency or DeGame OTA update system was found in the reviewed tree.
- Expo contains Lovable-named generated scaffolding and EXPO_PUBLIC_LOVABLE_API_URL / EXPO_PUBLIC_LOVABLE_BUILD_KIND configuration. This conflicts with the founder's explicit requirement to implement independently of Lovable. Treat it as inherited scaffolding to decouple, not as an accepted product dependency.
- The last recorded /api/public/whats-on 500 belongs to an earlier source snapshot. Current runtime has not been re-tested; do not call it either currently broken or fixed without a fresh request against exact HEAD.

**Founder constraints now explicitly carried forward:** true E2E completion; native purchase/playback/live/push/creator-partner/deep-link/account/OTA/release workstreams; no Lovable dependency; one Supabase Auth/project and one wallet/ledger; vendor/provider-neutral adapters; no hardcoded provider/host/domain/secret; 17-screen target acceptance; strict Actions-minute discipline; and safe test-database reset intent without production mutation.

**Updated status:** current-source audit is still IN PROGRESS. This documentation update does not implement features, diagnose the failing lint/security checks, certify device journeys or grant production readiness.



## 13. Founder live-platform and mobile review reconciliation (2026-12-18)

Detailed target: `../product/UNIFIED_LIVE_ENTERTAINMENT_CONTRACT.md`. It is linked from the Founder Requirements Register, Control Index, Master Product Specification and ordered Queue. It unifies Creator/Organizer, Paid Viewer/Ticket Buyer and Free/Social Discovery Viewer across discovery/event microsite, adaptive watch room, Creator broadcast deck and Viewer Wallet/Library; Free/PPV/Hybrid modes; lobby; canonical tickets; protected playback; simulcast; engagement; live-to-VOD; replay; clips; analytics and ledger-backed splits.

Founder mobile review cites application-source SHA `1eef0750f441442b23ac9674a1ac00e72c546b3c` (snapshot, not current Git HEAD). A web checkout handoff is not native checkout; local notifications are not remote push; backend playback authorization is not native player acceptance; Creator onboarding handoff is not native Creator/Partner management; route config is not complete deep-link lifecycle; OTA design is not signed update/device/store acceptance. Re-test exact source/runtime before changing status.

Sample SQL entities/status enums, UUIDv7, Redis Lua/Sorted Set, heartbeat/eviction values and split percentages are conceptual proposals only. Map to existing canonical schema/services first. No duplicate ticket/payment/entitlement/wallet/ledger/media/provider systems; no provider-specific SQL concepts, raw secrets/tokens, production DDL, migration repair, reset or `db push`. Implementation remains NOT CERTIFIED; follow Queue and ADR-017 T1–T5 + PG.


## 14. Founder Obi case-study reconciliation — 2026-12-18

The founder approved Obi as the primary cross-product acceptance spine and clarified that Obi must enter DeGame as an ordinary viewer/user, then progressively receive creator, professional-creator and optional organisation capabilities under one canonical identity. The canonical specification is [OBI_END_TO_END_CREATOR_CASE_STUDY.md](../product/OBI_END_TO_END_CREATOR_CASE_STUDY.md).

### Reconciled scope

- Viewer-first profile, discovery, follows, free/live/VOD playback, community participation, tickets/passes, receipts, subscriptions, gifts/tips and cross-device account continuity.
- Progressive Creator onboarding and Studio grants; short-form, vlogging, paid VOD, films/series, live/IRL, multi-guest, scheduled shows, challenges, recurring faith broadcasts, artist performance/concert/tour events, virtual premieres and exclusive screenings.
- Rights-managed creator music-library use only when the exact use/territory/term/surface is cleared. Music publishing, label administration and music-rights ownership business are out of scope.
- Gifts, direct tips, live subscriptions, memberships, tickets and paid VOD are distinct products with separate entitlement/accounting/refund semantics over existing canonical payment, wallet and immutable ledger infrastructure.
- Page/organisation, teams, roles, badges, milestones, analytics, settlement, notifications, deep links, native/web parity and payout reconciliation.
- Live shopping and physical product sales during livestreams are out of current scope. Digital tickets, memberships and paid content remain in scope.
- Named personalities and competing platforms are capability benchmarks only, not copied proprietary formats, endorsements, or selected providers.

### Architecture and execution disposition

- One canonical Auth identity with progressive server-side capabilities; no duplicate creator account.
- Reuse existing Creator onboarding, verification, Page/RBAC, catalogue/media, live/event, ticket/checkout, entitlement, wallet/ledger, notification/outbox and provider registry/Vault contracts.
- No new provider, vendor, credential, project, wallet, ledger, ticketing, subscription, gift or media system is authorized.
- Obi is an acceptance composition, not permission to bypass baseline, mobile audit, migration recovery or the ordered queue. Current execution cursor remains DEG-BASE-002; subsequent gates and domain order remain unchanged.
- Obi completion is not DeGame production certification. Independent personas, safety, accessibility, security, scale, legal/rights, operations, recovery and release gates remain mandatory.

### Documentation commits

The canonical case study and cross-links were committed directly to main:
- Case study: 6f66f2d6940d63e589bd8a81586c5af5d3c95b84
- Master Product Specification: c8f8190092c12702cab470bd922eb94ceb68dadb
- Founder Requirements Register: bd10bcd3e0db6e037e78e20d678f3e34ab60220e
- Unified Live Entertainment Contract: 1a899d9f8ce3ea369d4f1a6122067bd534249563
- Control Index: faf765bd69f03f82c2f3a5a98f069562861dfb42
- Queue: 66d8f71b5bb683402adecb483b8858189dc46513
- Roadmap: 9a56f91008347c6658419546454d26a3359a3e40
- State: 91b3b5ed224780fdadd82408df7e900dbef52699
- Navigation Map: 4ba2aaab11f201b6ed65f9cad7d599d47dcce81c
- Ledger: 3dcf6eed1f9c1f70a1e9bb84f5cf070c1e9e34c7

This is a documentation/control-only change. No application code, migration, production database, provider activation, secret, deployment or workflow was changed. No implementation T1–T5/PG evidence was produced. Status: SCOPE RECONCILED; IMPLEMENTATION NOT STARTED; NOT A PRODUCTION READINESS CLAIM.


## 15. Current-main execution reconciliation — DEG-BASE-002 / DEG-CI-007 (2026-12-18)

### Exact repository and application-source baseline

- Repository: Mr-Right-Concept-Com/degametv; default branch main; branch is not protected and connected account has push permission. No branch or PR was created.
- Pre-reconciliation main HEAD: 574db11f830cb96ffaaa4f00428da54a381c6a99. This commit changes only .github/workflows/migration-replay-reconciled.yml.
- Application-source SHA remains 1eef0750f441442b23ac9674a1ac00e72c546b3c. The 24 commits between that source SHA and the preceding docs baseline were documentation/governance-only. Subsequent updates to STATE, QUEUE, LEDGER, NAV_MAP and this overlay are tracking-document commits only.
- Current tree snapshot at the audited commit: 1,183 entries; 82 TanStack route files; 169 Expo files / 10 Expo route files.
- Root .env is tracked. A safe key-name-only review found six entries limited to Supabase URL, project identifier and publishable-key variables; no service-role, private-key, password or token key names. Values were not emitted. Tracked environment-file hygiene remains a follow-up.

### Connected canonical Supabase and PostgreSQL evidence

Read-only calls to the existing project dxijsbbdtwtbwdaajiyn confirm ACTIVE_HEALTHY, PostgreSQL 17.6.1.054, 88 public tables, all 88 RLS-enabled, 10 FORCE RLS, 135 public policies, 113 public SECURITY DEFINER routines, 40 non-internal public triggers, 276 migration records and expected roles anon/authenticated/service_role/postgres. The table inventory includes canonical profile/role, content, screening/live, ticket/payment/refund, playback, creator verification/Studio, media/rights, gifting, event settlement/outbox and wallet objects. This is an inventory, not a full audit of every policy predicate, column grant, function body/owner/search_path, or tenant-isolation behavior.

### Critical source/deployed Edge Function parity discrepancy

- The current Git tree contains only one tracked Edge Function entrypoint: supabase/functions/admin-godmode/index.ts (plus two shared helper source files).
- The connected Supabase project reports 51 ACTIVE deployed Edge Functions.
- Therefore 50 deployed function source packages and their transitive shared dependencies are not present in the current source tree. This is a P0 source-of-truth and release-integrity blocker. Do not modify or redeploy these functions from incomplete source. Retrieve/reconcile deployed source and imports into version control, review vendor boundaries and secrets, then establish exact source/deployed parity before function-level implementation.
- No Edge Function was deployed, changed, or activated during this run.

### Migration and local replay disposition

- Current active migration directory contains only 20261217135129_production_schema_baseline.sql; supabase/migrations_legacy_archive contains 278 historical SQL files; connected migration ledger has 276 records.
- No historical SQL file, archive, migration history row, production schema or production data was modified.
- GitHub Actions run 50327904289 on the prior main commit started local Supabase and successfully replayed the active baseline. DB lint failed with multiple error-level findings. SQL security tests failed with assertions including: authenticated wallet-ledger mutation, missing verified-super-admin fixture, client structural privileges on event_notification_outbox, missing base currency and branding seed, playback RPC grants, runtime Vault credential exposure, anonymous financial/table grants, missing FORCE RLS for platform test environments, and canonical public-origin fixture. Exact assertion output was read from the job log. These failures must be diagnosed against actual current schema, function source and fixtures; do not weaken the assertions or alter production to obtain green results.
- This run does not establish that all historical archived migrations replay cleanly or that remote migration history is reconciled.

### DEG-CI-007 — controlled migration workflow trigger

- Commit 574db11f830cb96ffaaa4f00428da54a381c6a99 adds push paths to migration-replay-reconciled.yml for supabase/migrations/**, supabase/tests/**, supabase/config.toml and the workflow itself. Existing pull_request path filters, manual workflow_dispatch, refusal of remote DB configuration and concurrency/cancellation are preserved.
- Exact-commit read-back passed.
- One controlled push run, 50329815619, was queued for the workflow-file change. Its result is supplementary telemetry. Confirm docs-only commits do not launch migration replay after the run finishes.
- Status: PARTIALLY IMPLEMENTED / UNVERIFIED. Local YAML validation and workflow runtime observation are not yet available. No DB contract was changed; T3/PG and product T4/T5 are not applicable to the workflow file itself.

### Current execution disposition

- DEG-BASE-002 remains PARTIALLY COMPLETED / BLOCKED from closure due to 50 missing deployed function source packages, incomplete provider/source parity, local DB lint and SQL-security failures, and incomplete Expo/API/runtime verification.
- DEG-CI-007 is a narrow independent bypass because workflow path filtering does not depend on the missing function source or DB security diagnosis. It does not close the baseline.
- Next sequence remains DEG-MOBILE-007 after baseline disposition, then DEG-DB-A2-001 under the immutable migration safeguards. Obi remains the cross-product acceptance spine but does not bypass these controls.
- No production DDL, db push, migration repair/history mutation, production reset, provider activation, function deployment, secret mutation, paid infrastructure or domain/hosting change occurred.


## 16. Deployed Edge Function source recovery and CI cost-control reconciliation (2026-12-18)

### Exact source snapshot

- Main source snapshot before this control update: ff6f8972b89c3462f47f2967d6af31449dab0b76.
- Git tree: 1,295 entries; 82 TanStack route files; 169 Expo files / 10 Expo route files; 51 Supabase Edge Function entrypoints.
- Connected canonical Supabase project reports 51 ACTIVE Edge Functions. The source tree now contains all 51 corresponding function entrypoints. Fifty missing function entrypoints were restored from the connected deployed source, one file per main commit; the previously tracked admin-godmode entrypoint was preserved.
- Twelve shared function files were restored: ai-inference-adapter, country-currency, crypto, database.types, email-delivery, json, payment-checkout, payment-refund, payment-verification, provider-health, S3-compatible-storage and Supabase client. Existing cors and creator-team-permissions helpers were preserved.
- Exact-commit GitHub read-back matched every restored source file. Relative import closure was checked across all 51 deployed function packages against the current tree; zero missing relative imports.
- The generated public-schema database.types.ts output from the canonical project was byte-identical to src/integrations/supabase/types.ts (231,352 characters). This is type generation only; no DDL or data mutation.
- A basic literal-pattern scan found no obvious private-key, service-role, password or token literals in restored files. This is not a complete secret scan.
- No Edge Function was deployed, activated, changed in the Supabase project or invoked for a business transaction. The recovery changes Git source only.

### Remaining source and provider risk

- Deno is not installed in the available local container and outbound network is unavailable. No Deno typecheck, local function serve, authenticated Edge Function test or function runtime T4/T5 was executed. These remain NOT TESTED/BLOCKED.
- The source review identified a Cloudflare-specific DNS-over-HTTPS endpoint in domain-control/index.ts. This is a concrete provider-coupling defect. Route DNS through the existing provider registry and capability adapter before claiming vendor neutrality. Other provider and financial behavior still needs a full audit of adapter boundaries, secret resolution, idempotency, RLS, grants, ownership and failure behavior.

### CI trigger cost and controlled verification

- DEG-CI-007: commit 574db11f830cb96ffaaa4f00428da54a381c6a99 scopes Migration Replay Reconciled push events to migrations, SQL tests, Supabase config and its own workflow. Controlled run 50329815619 triggered; local baseline replay passed, but DB lint and SQL security tests failed. Subsequent docs-only commits did not trigger the migration workflow. Positive migration/test/config path behavior has not been separately exercised because no migration/test/config change is authorized.
- DEG-CI-008: commit ff6f8972b89c3462f47f2967d6af31449dab0b76 removes supabase/functions/** and supabase/config.toml from TanStack dependency preflight push paths. Frontend/package/route/test paths and manual workflow_dispatch remain. Concurrency was not changed.
- The overbroad TanStack path filter caused 62 runs during function source restoration: 8 completed successfully and 54 were cancelled. This is the observed cost of triggering a full frontend preflight for backend-only source commits.
- Controlled run 50332935083 passed route generation, React Router import inventory, lockfile sync, npm ci, production build, TypeScript, Nitro SSR/PWA smoke and Playwright step. Playwright: 1 passed, 4 skipped. Run 50332176219 had the same result. These runs do not certify authenticated role coverage or Edge Function behavior.
- GitHub Actions bot commit b68e90aeac6129ae2aa99bb69aae67cbb6363e39 modified package-lock.json only to synchronize the manifest. It was preserved as an automatic workflow output.
- The TanStack workflow-file change itself launched one controlled run successfully. A later backend-function-only commit has not yet been used to test the new negative trigger path.

### Current disposition

- DEG-BASE-002: source/deployed function parity subtask COMPLETE; overall baseline remains IN PROGRESS / BLOCKED by local DB lint and SQL-security failures, incomplete provider/security review, incomplete Expo/API audit and unavailable function runtime verification.
- DEG-TANSTACK-001: frontend build/typecheck/SSR/PWA smoke pass; four authenticated navigation cases skipped; remains IN PROGRESS pending authenticated role E2E and ADR-017.
- DEG-CI-007: observed workflow-file positive trigger and docs-only negative trigger; database gate itself remains failing.
- DEG-CI-008: workflow path list narrowed and controlled run passed; backend-only non-trigger is not independently proven.
- The execution cursor remains DEG-BASE-002. No production DDL, db push, migration repair/history mutation, production reset, Edge Function deployment, provider activation, secrets mutation, hosting/DNS change, or customer/financial mutation occurred.


## 2026-12-19 — Founder-approved live-first development and active 17-screen/Obi programme

**Authority:** ADR-021, accepted by explicit founder direction. This dated addendum supersedes the database-workflow and feature-order clauses in this older overlay where they conflict.

- Canonical development pair: GitHub `main` + the existing canonical live DeGame database. No isolated/disposable/ephemeral/branch database is the normal development, migration replay or verification target.
- DB-affecting slices must include a forward-only migration with the code, apply it to the canonical live DB in the same slice, and immediately read back the resulting schema, migration ledger, grants, RLS and behavior. Use read-only/non-destructive verification. Destructive/irreversible actions still require specific approval; never mutate real customer or financial records as fixtures.
- Unrelated DEG-BASE-002, DEG-DB-A2-001 and DEG-MOBILE-007 work may continue in parallel but do not block independent 17-screen/Obi implementation. Genuine per-feature schema/security dependencies remain scoped to the affected slice.
- Active product programme: `DEG-17-OBI-001A`. Screen 1 Home/discovery has begun. Commit `a23036f4701ba1164bd2966a168c20c0a51a9f50` removes the hardcoded external hero image fallback; exact blob read-back `1fbcb78e13e82406544107e6e372fa48baa50c5b`. Status PARTIALLY IMPLEMENTED / UNVERIFIED; T2/T4/T5 not run.
- Live DB read-only state at this run: PostgreSQL 17.6, 283 migration records; canonical public screening/content catalogue views exist. No schema mutation was needed for this first source-only slice.
- Next work: continue eligible viewer discovery and event-detail slices against the existing catalogue contracts; keep Creator/Page storefront blocked only on its specific missing canonical public ownership/publication contract. Map all screens and Obi's 22 steps as implementation proceeds.
