# DeGame Ordered Execution Queue

**Product:** DeGame | **Domain:** `degame.tv`  
**Authority:** Work the first eligible item in order. Do not skip dependencies or silently reorder. Preserve existing IDs/history. Append new work after existing rows. Blocked items may be bypassed only for independent work, with the reason recorded.  
**Statuses:** `todo`, `in-progress`, `blocked: <reason>`, `done T1+T2`, `done with external dependency unproven`.  
**Current cursor:** `DEG-BASE-002` — current-head source/control reconciliation remains IN PROGRESS. The latest read-only audit is recorded in `SOURCE_OF_TRUTH_RECONCILIATION_2026-12-20.md`; production deployment/isolation boundary is inspected, but full 82-route component acceptance, Expo/device acceptance, migration SQL/hash mapping, deployed/source Edge Function hash/behavior parity and runtime/provider proof remain open. Stage 2 source is PARTIAL; T4/T5 remain NOT TESTED/BLOCKED. The 2026-12-19 11-slice batch is closed (run `50532192030` PASS); do not reopen it.

**Important:** This is a target queue. It does not assert that any listed capability is missing or implemented; Phase 0 must inspect before changing code.


## 2026-12-20 — Current execution override (takes precedence over stale historical queue rows)

1. **DEG-BASE-002 — Current-head source/control reconciliation:** IN PROGRESS. Snapshot is recorded in [the 2026-12-20 inventory](../product/DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md) and [current source-of-truth overlay](./SOURCE_OF_TRUTH_RECONCILIATION_2026-12-20.md). Remaining: exact remote migration-content/hash mapping; complete source-level acceptance across all 82 web route files; full Expo tree/device audit; current runtime/domain tests; deployed/source function hash/behavior parity; provider behavioral proof. Do not mark baseline closed until these are dispositioned.
2. **DEG-DB-A2-001 — Migration-history reconciliation:** BLOCKED on exact remote SQL/hash evidence. Current read-only facts: 286 local SQL files (8 active, 278 archive), 283 remote ledger rows, three duplicate local prefixes. Preserve files and ledger; no db push/repair/reset/history mutation/production DDL.
3. **DEG-VIEWER-001 — Unified viewer entitlement and My Seats:** PARTIALLY IMPLEMENTED. Web My Seats and `GET /api/public/passes`/Expo Passes now read canonical live entitlements from `user_ticket_entitlements`; Expo response supports upcoming/revoked states and omits ticket/watch codes. Existing VOD watch-code lookup remains separate. PG read-only preflight confirmed security-invoker view, authenticated SELECT and anon denial. Workflow `50571455108` passed build/typecheck/SSR/PWA/authenticated-navigation on checkout `6d804...`; subsequent small edits are on current HEAD and need exact-head T2. T4/T5 NOT TESTED; view currently has zero rows. No test payments or ticket mutations.
4. **DEG-VIEWER-002 — Discovery/event runtime:** after entitlement read-path slice, re-prove `/api/public/whats-on` and event detail at current runtime, then complete discovery/event details against real catalogue data.
5. **DEG-VIEWER-003 — Guest checkout/payment/receipt/claim:** verify quote/hold → provider-confirmed payment → idempotent pass → receipt → claim/recovery → entry using existing contracts; provider-disabled state is a hard external blocker, not a mock success.
6. Continue Stage 3 Creator Studio, Stage 4 canonical live room, Stage 5 Expo parity, Stage 6 operations and Stage 7 launch acceptance in the dependency order in the current overlay.

The previous queue rows and batch records remain historical. ADR-021 permits independent safe product slices while the baseline/migration/mobile audit remains open; it does not authorize destructive production tests or external financial/provider actions.

### Current Stage 2 evidence and next eligible work

- Last code-source HEAD (later commits are documentation-only): `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`.
- `DEG-VIEWER-001` source commits: `7b81a1f4e12273b50c13ae0cfc5c728e03d6432e`, `6d8047702a603ea4926f427d30fee8f60ef8b058`, `aad7ce42114b707df389948123c90414e78551ca`, `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`.
- The 2026-12-20 public catalogue read-back returned five screenings, all past, zero upcoming. The entitlement view returned zero rows. Payment binding is disabled/non-live/health unknown. No live purchase or entry E2E can be executed without safe event/provider readiness.
- `LiveGuestClaim` still requires sign-in and `authorize-live-playback` requires authenticated Supabase Auth. Track guest live entry as an explicit gap; do not bypass the current entitlement/claim contract.
- Next: exact-current-HEAD T2 preflight; then re-prove discovery/event API runtime. Guest checkout/payment/receipt/claim/entry remains blocked on a configured approved provider and upcoming event data. Do not proceed to Stage 3 as though Stage 2 were complete.
- The first five-file cross-surface commit deviated from the single-file-per-commit repository instruction; no history rewrite. All subsequent corrections must be one-file commits.


## Authoritative scope

Read `docs/governance/CONTROL_INDEX.md` and the complete product specification, design system, competitor benchmark and architecture contracts before selecting work.

## Ordered execution queue

| Order | ID | Work item | Depends on | Status | Exit evidence |
|---:|---|---|---|---|---|
| 1 | DEG-BASE-001 | Full baseline audit: repo, routes, UI, schema, migrations, RLS/RBAC, functions, jobs, clients, providers/Vault, CI, tests, deployments, PRs, secrets exposure and existing product docs; map all current journeys and reconcile target specs. | Governance baseline | in-progress | Exact hash comparison recorded for all 274 local/272 remote migration records; disposition all 29/29 unmatched records and prepare a safe forward-only plan; complete source/SQL/frontend consumer map, deployed/source function parity, runtime/provider proof and authenticated E2E evidence before closing |
| 2 | DEG-IDENTITY-001 | Verify ordinary-user identity, guest/account claim, one Creator/Business application journey, KYC/KYB evidence, unified review queue, approval policy, Studio grants, teams and RBAC. | DEG-BASE-001 | todo | E2E identity/verification/permission evidence and safe migration plan |
| 3 | DEG-CATALOG-001 | Audit and reconcile canonical catalogue, title/event/series/episode/clip contracts, media ingestion/assets, rights, QC, metadata, accessibility and publishing lifecycle. | DEG-BASE-001 | todo | Canonical map and publish journey evidence |
| 4 | DEG-LIVE-001 | Verify live provisioning, browser/encoder/mobile ingest, provider lifecycle, signed webhooks, retries, failover, health, recording and replay processing. | DEG-BASE-001; DEG-CATALOG-001 | todo | Real provider-backed live/record/replay evidence or explicit external blocker |
| 5 | DEG-COMMERCE-001 | Verify checkout orchestration, guest email purchase, canonical tickets, payment reconciliation, refunds, entitlements, wallet/immutable ledger, gifts/tips and settlement invariants. | DEG-BASE-001; DEG-LIVE-001 | todo | Purchase-to-entry and financial reconciliation evidence; no duplicate ledger |
| 6 | DEG-PLAYBACK-001 | Verify unified player, protected playback, entitlement enforcement, storage/CDN, DRM/geo/age/device policy, viewing windows and expiry. | DEG-CATALOG-001; DEG-COMMERCE-001 | todo | Allowed/denied playback E2E, expiry and route-alias evidence |
| 7 | DEG-CREATOR-001 | Verify Studio, guided Create, storefront, content lifecycle, teams, audience, analytics, notifications and creator/business journeys against canonical services. | DEG-IDENTITY-001; DEG-CATALOG-001 | todo | Approved creator/business create-to-publish E2E evidence |
| 8 | DEG-OPS-001 | Implement and verify the canonical Provider Fabric and Vault with typed capability ports and isolated adapters for payments, email, media/storage, identity, FX, AI, DNS, distribution and observability; add persistence/database, Auth/session, Storage, Realtime, queue/workflow and secrets adapters; then verify backups, security operations, incident response, runtime configuration, native clients and deployment foundations. | DEG-BASE-001; prior applicable domain items | todo | Static architecture guard proves no provider SDK/wire-format/vendor SQL logic outside adapters; adapter conformance tests and provider swap E2E; persistence adapter contract and RLS/transaction proof; operational control evidence and dependency register |
| 9 | DEG-DESIGN-001 | Reconcile current UI against The Premiere Night design system: brand tokens, responsive shell, adaptive Home, time/state components, ticket card, checkout sheet, microsites, screening room and three modes. Reuse existing components; no visual-only fake flows. | DEG-BASE-001; DEG-IDENTITY-001 | in-progress (independent sub-slice only) | Home Premiere Week timeline from real published future screenings; E2E smoke evidence. Remaining design work still depends on baseline and identity reconciliation |
| 10 | DEG-VIEWER-001 | Complete My Seats, canonical pass presentation, guest ticket recovery/claim, Following, continue watching, memberships, wallet, receipts/refunds and notification journeys. | DEG-COMMERCE-001; DEG-PLAYBACK-001 | todo | Guest and registered viewer E2E across email/web/mobile |
| 11 | DEG-COMMUNITY-001 | Complete broadcast chat, moderation, polls, gifts UI/ledger integration, reports/appeals and chat replay; preserve separation from support chat. | DEG-LIVE-001; DEG-IDENTITY-001; DEG-COMMERCE-001 | todo | Multi-role live community and abuse/safety tests |
| 12 | DEG-DISCOVERY-001 | Complete live directory, premiere calendar, categories, search, channels, follows, clips, recommendations, trending and sponsored-placement disclosure. | DEG-CATALOG-001; DEG-CREATOR-001; DEG-LIVE-001 | todo | Discovery-to-follow-to-watch tests and metric provenance |
| 13 | DEG-MONETIZE-001 | Complete recurring memberships, tiers, gifted memberships, perks, purchased coins vs rewards, channel rewards, ads/sponsorship and creator/business settlement reporting. | DEG-COMMERCE-001; DEG-CREATOR-001; DEG-COMMUNITY-001 | todo | Financial, renewal, cancellation, refund and payout reconciliation evidence |
| 14 | DEG-INTEGRATIONS-001 | Implement/verify Twitch, Kick, YouTube and future OAuth/event/multistream adapters; enforce capability declarations, scopes, refresh/revoke, per-destination health and external metric provenance. | DEG-LIVE-001; DEG-OPS-001 | todo | Sandbox/approved integration evidence and explicit platform capability matrix |
| 15 | DEG-AI-001 | Verify and extend AI-guided Create, accessibility assistance, moderation triage, clip suggestions, discovery and verification pre-checks with human review, privacy, audit and cost controls. | DEG-CREATOR-001; DEG-COMMUNITY-001; DEG-DISCOVERY-001; DEG-IDENTITY-001 | todo | Safety/permission/privacy tests; no autonomous regulated decisions |
| 16 | DEG-ADMIN-001 | Complete Mission Control: platform pulse, alerts, verification queue, entity management, controlled impersonation, providers, branding, modules, fees, policies, domains and homepage curation. | DEG-IDENTITY-001; DEG-OPS-001; DEG-COMMERCE-001 | todo | RBAC, audit, step-up and rollback E2E evidence |
| 17 | DEG-MOBILE-001 | Complete PWA/native cross-device experience, mobile player, swipe-up panel, ticket wallet, deep links, push and shared API/entitlement contracts. | DEG-VIEWER-001; DEG-PLAYBACK-001; DEG-OPS-001 | todo | Cross-device identity, ticket and playback E2E evidence |
| 18 | DEG-RELEASE-001 | Full acceptance E2E, accessibility, security, performance, resilience, backup/restore, payment reconciliation, provider failure, legal/rights, operations and production GO/NO-GO. | All applicable prior items | todo | Exact-commit T1+T2 release evidence; no unresolved P0/P1 |
| 19 | DEG-TANSTACK-001 | Upgrade the frontend runtime to TanStack Start/Router: SSR server runtime, Vite/Nitro build, 62 direct file-route components, PWA integration, and removal of the legacy route registry, bridge and React Router dependency. | Founder-directed independent frontend-runtime slice; no database/provider-domain changes. | in-progress | CI 50187859135 generated 62 routes and passed build/typecheck/65-route SSR+PWA smoke/E2E; follow-up 50188528511 re-passed the committed tree and zero-legacy audit. Still requires authenticated role E2E and ADR-017 acceptance. Hosting-provider deployment is optional and must not gate product completion. |

## Current baseline evidence and hard stops

- Audit report: [`docs/audits/2026-12-15-degame-baseline-audit.md`](../audits/2026-12-15-degame-baseline-audit.md).
- Main code fix: `ece5b9cdea569512a845c126fc0145dcf655e74f` (`media-ingest-worker` nullable owner guard); exact-commit lint/typecheck/build/a11y/Deno checks passed. E2E: 1 passed, 5 skipped; DB SQL tests skipped. This does not close the baseline.
- Current connected DB: 82 public tables, all RLS-enabled; 272 recorded migrations. Repository: 274 migration files, including three duplicate version prefixes. **Do not run `supabase db push`, migration repair or remote DDL until exact migration content/version mapping is complete.**
- Payment, email and video provider capabilities are not live-enabled; real provider E2E remains blocked.
- Guest VOD playback code exists without login, but ticket email delivery is blocked by a private Lovable preview `public_site_url` and disabled Resend. Guest live playback requires sign-in; no-login live entry is a P0 gap.
- Vercel has no `degame.tv` custom domain; only a generated Vercel domain is verified and SSO-protected. Latest READY production deployment found is from 2026-11-18. The canonical `degame.tv` metadata has been committed in source but is not deployed.
- DeGame brand metadata/UI fallbacks and guest ticket email copy were updated in source; the public branding registry still stores a legacy label (normalized client-side), and the old SVG wordmark/social handle remain pending a dedicated brand-asset review.
- `user_ticket_entitlements` is an authenticated, security-invoker view that unions VOD and live tickets, but `UserDashboard` still queries only `screening_tickets`; live tickets are absent from My Seats. The view omits `watch_code`, and all 10 current VOD ticket rows have distinct `ticket_code` and `watch_code` values.
- PR #2 reconciliation: 144 commits / 55 changed paths; branch diverged and is 1,117 commits behind current main. 27 changed paths already exist on main and are retained; 28 absent paths (including 20 migrations) were reviewed and not imported. PR #2 closed without merge; see reconciliation report. Unique candidate requirements remain queued; no feature is marked complete solely because the PR contained it.

## Independent implementation bypass record

- `DEG-DESIGN-HOME-001` is an independent, read-only frontend slice under `DEG-DESIGN-001`: `src/pages/Index.tsx` commit `1c033bab215dadd46ddabfc502a6486a81907341` adds the seven-day Premiere Week timeline using published future screenings, local countdowns, price-aware ticket/details links and loading/empty states. `tests/e2e/premiere-week.spec.ts` commit `16f25c8bbb191bdaff46d8a0d3431462e493b3c4` adds desktop and mobile public smoke tests. It does not mutate the database, touch payments/identity/provider configuration or bypass authorization. Latest Quality Gate run `49556691619` has lint, typecheck, build and Edge Function checks passed; accessibility/E2E were still running at the last check. Vercel canceled the deployment by its ignored-build-step setting. The rest of `DEG-DESIGN-001` remains blocked until its dependencies are resolved.
- `DEG-CI-001` fixes the Supabase CLI setup rate-limit failure: `.github/workflows/quality-gate.yml` commit `ce50165d72afe59fc1b6bb024c2a750b5f6b1fe2` switches to `supabase/setup-cli@v3` with `version: v2.stable`, reporting the installed CLI version. The run installed v2.122.1 successfully; database tests remain skipped without CI DB secrets.
- `DEG-CI-002` adds an isolated E2E-only fallback URL/key (`127.0.0.1:54321` and a non-secret placeholder) when public Supabase GitHub secrets are absent. This allows the public shell to render for unauthenticated UI tests; it does not provide a backend and is not used by deployment. Workflow commit `41b9d8e21cf77ec3cf0b616aba7a84e9122a5692`; run `49557518223` reached accessibility audit but failed on 11 serious contrast violations.
- `DEG-A11Y-001` fixes primary/accent foreground contrast for admin-configured branding. `BrandingProvider.tsx` commit `b568c249e80ab387dcc638ba0665357f3a1a6ef7` now chooses black/white foreground by WCAG relative luminance; `src/index.css` commit `aa8ed7a2a15497200188ec8b500e2c3c471fd8d9` sets compliant defaults. Quality Gate run `49558241902` passed; axe checked 13 routes with zero serious/critical violations (two non-blocking findings on `/cinema`); Playwright passed 4 tests and skipped 4 credential-dependent tests.
- `DEG-CI-006` aligns `.github/workflows/phase2-certification.yml` with the same isolated public-shell E2E fallback as Quality Gate. Commit `a395ef7e4ab3488f8185a69a00406e52ec5f5852`. The prior Phase 2 run `49558241785` failed only because its workflow still supplied empty Supabase frontend variables; the replacement Phase 2 run was in progress at last check.

- `DEG-A11Y-004` improves the axe audit output in `scripts/a11y-audit.mjs` (commit `53bce5be27aa09980fb411c0436a35e535c2a5b6`) to report non-blocking rule IDs, impact and selectors; Quality Gate run `49559112229` is pending so the two `/cinema` findings can be identified and remediated.

- `DEG-A11Y-005` refactors the Cinema page so the feature gate is inside the shared MainLayout and supplies a semantic unavailable fallback; route `/cinema` now has one main landmark and h1. Quality Gate run `49559788124` reduced the previous two non-blocking findings to one moderate `heading-order` finding; further diagnosis is in progress.
- `DEG-A11Y-006` gives the generic route-level FeatureGate loading/unavailable states a semantic `<main>` and h1 fallback (`src/components/auth/FeatureGate.tsx`, commit `8b34de185f8f394e44f70e4ec17e2f3e153549a8`).
- `DEG-A11Y-007` expands the public route audit to movie, content, ticket checkout, VOD watch, live watch, live guest claim and ticket routes (`scripts/a11y-audit.mjs`, commit `aded94a4d91ce36831b88e9a6b6b288471bb7b3f`).
- `DEG-A11Y-008` adds HTML and failure-summary context for non-blocking axe findings (`scripts/a11y-audit.mjs`, commit `002d53506859d28b4a409abc2d3ce37a80b5aecd`). Quality Gate run `49560274459` passed the 20-route audit but reported one moderate `heading-order` issue on `/cinema`; diagnostic output identified the footer’s `Browse` h3 as the source.

- `DEG-A11Y-009` changes the shared footer section headings from h3 to h2 and updates the footer’s public brand copy to DeGame (`src/components/layout/Footer.tsx`, commit `60d573cfb4f7aaeb304f6913c460a3d9ba3576bd`). This addresses the remaining moderate `/cinema` heading-order issue; Quality Gate run `49560996964` passed: all 20 public routes had zero axe findings; Playwright 4 passed, 4 credential-dependent tests skipped. Phase 2 run `49560997139` passed; Playwright 4 passed and 4 credential-dependent tests skipped.

## Queue rules

1. Reconcile existing docs, code, migrations, connected services and integrations before implementation.
2. Never create parallel domain models to avoid understanding an existing contract.
3. New ideas are classified and appended; dependencies and ordering are preserved.
4. Every completion records commit SHA, T1, exact-SHA T2, tests, limitations and external dependency status.
5. Do not activate unproven providers or regulated flows.
6. Refine the queue after baseline audit using actual repository findings.
7. A UI route or database table does not prove a working user journey.
8. Preserve one canonical identity, ticket, entitlement, payment, wallet, immutable ledger, settlement, gifting, notification and provider system.
9. Preserve The Premiere Night design system and DeGame's own differentiators while benchmarking capability parity.
10. A blocked external dependency must be named; independent native work may proceed only when queue dependencies permit.
11. Queue order is authoritative; do not attempt broad simultaneous rewrites.
12. Founder execution rule (2026-12-15): all future source, test, migration and control-document changes are committed directly to `main`. Do not create branches or pull requests. Existing PRs/branches are legacy inputs to reconcile, not a workflow template. Never merge an old PR wholesale without feature-level diff, conflict, duplicate-domain and CI review.
13. Frontend and backend must be independently deployable and communicate only through versioned DeGame-owned API/event contracts. Marketing/CMS surfaces are external clients of the public API, not sources of transaction or entitlement truth.
14. All vendor integrations must pass through the canonical Provider Fabric and isolated adapters; zero provider-specific business logic, no credentials in frontend, and no new duplicate provider registry or Vault.


## PR #2 reconciliation record — 2026-12-15

- **PR #2: CLOSED WITHOUT MERGE** after feature-level review. The branch was 144 commits ahead / 1,117 behind current main, diverged and non-mergeable. Do not reopen or reuse it as an implementation base.
- Full 55-path inventory and disposition: [PR #2 Reconciliation](../audits/2026-12-15-pr-2-reconciliation.md).
- Current-main files were retained; no stale PR file overwrites were applied. Twenty absent PR migrations were not imported or applied because migration history remains blocked.
- Retained requirements: atomic event inventory reservations and fulfillment guards; one canonical private invitation/claim/revocation flow; settlement/delivery proof; notification outbox/lease semantics; advance ticket validity and playback-session enforcement; targeted E2E coverage. These remain requirements under the existing identity, commerce, live, playback, creator and operations queue items, not completed work.
- Rejected deployment workflow pattern: bulk `db push --include-all` and blanket function deployment. Deployment automation requires migration reconciliation, pinned tooling, explicit environment protection and release approval.


### DEG-BASE-001 continuation — migration hash and database/provider reconciliation (2026-12-15)

- **Migration content comparison:** 274 local SQL files vs 272 remote migration records. 245 local files have exact normalized SQL hashes matching 243 unique remote versions. 29 local files and 29 remote records remain unmatched; 26 pairs have the same normalized name but different SQL content. Three local timestamp prefixes are duplicated. The exact file/version dispositions and reproducible hash method are in [Migration Content-Hash Reconciliation](../audits/2026-12-15-migration-content-hash-reconciliation.md). The previous 257 filename matches were not exact-content proof.
- **Migration hard stop:** no `db push`, `--include-all`, migration repair, history rewrite, DDL or PR #2 migration import. Resolve every content mismatch and live schema dependency first.
- **PR #2:** closed without merge after 55-path reconciliation. See [PR #2 Reconciliation](../audits/2026-12-15-pr-2-reconciliation.md).
- **Database provider scan:** exactly four public routines still contain provider-specific logic (`create_guest_payment_order`, `admin_configure_payment_provider`, `admin_configure_email_provider`, `get_email_provider_runtime_config`) and two legacy table constraints contain vendor allowlists. Public views/enums had no provider identifiers. Generic runtime/secret RPCs are provider-neutral. See [Database Provider Adapter Boundary](../architecture/DATABASE_PROVIDER_ADAPTER_BOUNDARY.md). A review-only forward SQL proposal for `create_guest_payment_order` is in `../architecture/sql/DB-ADAPTER-001-create-guest-payment-order.sql`; it is not a migration and has not been applied.
- **Canonical provider state:** only one canonical `payments/paystack` binding exists and it is disabled/non-live/health unknown; no active email, AI or media-storage binding. Legacy `payment_gateways` rows have enabled flags but are non-live and are not authoritative. No provider activation is authorized.
- **Code adapter work now implemented:** payment checkout, verification/webhook normalization, refunds, email delivery, AI inference, object storage and provider health checks are behind code-owned adapters. `media-ingest-control` and `media-ingest-worker` now use a protocol-neutral object-storage port; `ai-concierge` fails closed until its policy/binding exists; `admin-provider-control` imports adapter-owned validation and health-probe logic.
- **Static enforcement:** `scripts/check-provider-boundaries.mjs` is in Quality Gate and scans source for direct provider endpoints, SDK imports, provider wire formats and provider identifiers outside adapters. It passed on source commit `9a9726e285cbdc0ba7b81536191455530a55d3ee`.
- **T2 evidence:** Quality Gate `49581267364` and Phase 2 Certification `49581267290` both succeeded on that source commit. Deno shared tests: **33 passed, 0 failed**; all Edge Functions type-checked; provider-boundary guard passed; lint/typecheck/build/accessibility passed; Playwright **4 passed, 4 skipped**. Authenticated E2E remains skipped. SQL database tests remain skipped because `SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` are absent. No real provider transaction was exercised.
- **DB regression guard:** `supabase/tests/provider_boundary_baseline.sql` temporarily allowlists only the four known legacy routines and two constraints and rejects new DB provider hardcoding. It has not been executed against the linked DB because CI DB credentials are unavailable.
- **Still open:** 29/29 migration content mismatches; database forward migration and legacy routine/table consumer map; frontend and Edge Function Supabase persistence/Auth/Storage/Realtime decoupling; complete source/SQL/frontend consumer map; deployed/source function byte parity; payout execution adapter (current admin payout path only approves/rejects requests); real authenticated guest checkout, playback, webhook, AI and media-provider E2E; runtime provider activation. No production DB, provider, secret, DNS or deployment change occurred.

**Baseline close condition:** do not close DEG-BASE-001 until every migration mismatch is dispositioned against live schema/data dependencies, all source and database consumers are mapped, the canonical persistence/provider adapters are proven, deployed/source parity is established, and authenticated end-to-end tests can run with disposable credentials.

### DEG-ADAPTER-001 — cross-cutting adapter implementation (2026-12-15)

- **Implemented and CI-verified:** payment checkout, payment verification/webhooks (including provider envelope field extraction), refunds, email delivery, AI inference, object storage and provider health probes. Adapter-key and protocol validation are exported by the adapter modules; the admin control plane contains no vendor allowlist or direct provider health fetch.
- **Tests:** adapter contract tests registered in Quality Gate; 33 shared Deno tests passed and every Edge Function type-checked on run `49581267364`.
- **Static guard:** direct provider endpoints, SDK imports, provider wire formats and vendor identifiers are rejected outside adapter modules. The guard passed in run `49581267364`.
- **Not complete:** database provider-specific routines/constraints, frontend/backend persistence adapters, Supabase Auth/session/Storage/Realtime decoupling, payout execution adapter, active provider bindings and real provider-backed E2E.
- **No production action:** no provider activated, no secret rotated, no DB migration applied, no function deployed.


## Baseline continuation — provider/DB hardening — 2026-12-15

- **DEG-ADAPTER-004 — IN_PROGRESS:** `scripts/check-provider-boundaries.mjs` now rejects provider identifiers/protocol markers in any SQL migration changed by the current commit, while preserving historical migrations as immutable evidence. This prevents new DB vendor hardcoding from being introduced.
- **DEG-DB-001 — IN_PROGRESS:** `supabase/tests/provider_boundary_baseline.sql` is now zero-tolerance for provider-specific public routines/constraints/views/enums. The existing four legacy routines/two constraints therefore remain a deliberate failing condition until a reviewed forward migration removes the hardcoding.
- **DB proposal:** `docs/architecture/sql/DB-ADAPTER-002-email-provider-compatibility.sql` bridges the legacy email runtime/control signatures to the canonical generic provider registry without naming a vendor. It is proposal-only and not a migration.
- **Migration status:** exact content accounting is complete at 274 local / 272 remote records, with 245 exact local-content matches mapping to 243 unique remote versions and 29 local/29 remote unmatched content records classified. Semantic/schema dependency reconciliation remains required before any migration history repair or production DDL.
- **External access blocker:** the connected Supabase management tool currently exposes the AEELATO project, not DeGame's configured project ref `dxijsbbdtwtbwdaajiyn`; therefore live DeGame SQL verification/application cannot honestly be claimed in this run. GitHub source/CI work continues; production DB remains read-only.


### DEG-BASE-001 continuation — source/provider scan update (2026-12-15)

- Scanned all 48 Supabase Edge Function entrypoints for the legacy payment/email RPCs and provider configuration tables. No runtime legacy RPC/table invocation was found; the sole `payment_gateways` mention in `admin-godmode` is an explicit denylist, not a database call.
- Payment/email Admin pages route to `ProviderRegistryPanel` and `admin-provider-control`. Legacy manage-payment/manage-email endpoints return 410. Checkout uses `create_guest_payment_order_v3`; email dispatch, payment status and webhooks use the generic provider registry and secret resolver.
- The SQL dependency audit is now five routines, not four: `get_payment_provider_runtime_config(text)` was missed by the vendor-literal scan because it accepts an opaque provider argument but reads `payment_provider_configs`. The applied retirement migration leaves service_role execution grants on legacy RPCs.
- `provider_boundary_baseline.sql` now catches all public function bodies that read the three legacy provider configuration tables. The static provider guard passed on current main in Quality Gate run `49611451871`.
- Current Quality Gate run: migration inventory, static provider guard, lint, typecheck, production build and Edge Function contract/type checks passed at last inspection; accessibility and Playwright E2E were still in progress. Database job-level success is not proof of SQL tests because CI database credentials are not provisioned. Phase 2 run `49611452015` was still in progress.
- **No status upgrade:** the 29/29 unmatched migration records still require semantic effect mapping and disposable rehearsal; five provider-coupled routines, two vendor allowlist constraints, three legacy configuration tables and excess grants remain in live SQL. Baseline stays `in-progress`.


### DEG-BASE-001 — retirement proposal and mandatory test fixtures (2026-12-15)

- Added DB-ADAPTER-003 as the current forward-only proposal. It preserves unmapped Vault references, archives the three tenant gateway rows outside the public schema, retires five legacy SQL routines/two provider allowlist tables, and adds a healthy-binding check to v3 checkout. It has **not** been applied.
- Legacy Vault references are not all mapped: payment has three test refs with only one mapped; email has one test ref with no generic email binding. These must be preserved in the generic registry before dropping old tables.
- Updated the provider acceptance SQL test to require zero public legacy provider tables and a healthy provider binding in guest checkout.
- DB-ADAPTER-001 and DB-ADAPTER-002 are superseded; do not apply.
- Provider guard now includes Dart/native code. All 48 Edge Function entrypoints and 19 native source/test files were scanned; no runtime legacy RPC/table usage was found.
- CI now fails closed unless a dedicated `SUPABASE_TEST_DB_URL` and authenticated creator/admin/identity E2E fixtures are configured. Quality Gate run `49612817449` failed at the new disposable-DB preflight because that secret is absent; the database tests did not run. Latest corrected-secret-name run `49612845833` was queued.
- Migration history still has 26 same-name content mismatches, three local-only and three remote-only records. No production migration or history repair has been performed.
- **Gate remains open:** provision disposable Supabase test project + required GitHub Actions secrets, rehearse DB-ADAPTER-003, regenerate types, and obtain passing DB, authenticated E2E, accessibility and build/typecheck evidence before marking baseline complete.


### DEG-BASE-001 — canonical origin + latest verification (2026-12-15)

- Corrected live `platform_settings.public_site_url` from the private preview URL to the verified Vercel production domain `https://degametv.vercel.app` and set `is_public=true`. Read-back verified. This restores the canonical HTTPS-origin precondition used by checkout return, payment status/webhook and ticket email flows. Payment providers remain disabled, so no checkout provider was activated.
- Added canonical HTTPS-origin assertion to provider boundary SQL test.
- Added append-only migration guard; CI confirms the migration immutability and inventory steps pass.
- Run `49613044560`: Edge type checks, lint, typecheck, production build and accessibility passed; DB and authenticated E2E correctly failed closed due missing `SUPABASE_TEST_DB_URL` and test identity secrets.
- Run `49613395858`: migration guard, inventory, provider guard, npm install, lint and Edge contract tests passed at last inspection; remaining checks were still running. DB test target remains unconfigured.
- Main remains open on migration history (26 same-name mismatches, three local-only, three remote-only) and provider DB retirement (five routines, two allowlist constraints, two legacy provider config tables plus archived tenant gateway handling). DB-ADAPTER-003 is a proposal only.


### DEG-BRAND-002 — configurable DeGame identity and platform-admin branding CRUD — IN_PROGRESS

- Public name is **DeGame**. Display strings must resolve from runtime branding; `DeGameTV` remains only a legacy value/technical identifier and must not be displayed. Repository/project IDs and immutable historical migration names are not branding strings.
- Runtime provider, page title hook, Navbar, Footer, static HTML metadata and pre-install manifest now use runtime branding or a neutral fallback. Legacy stored `DeGameTV` normalizes to `DeGame`.
- White Label now reads `platform_branding_registry` first and calls `admin-platform-branding` instead of writing only to the stale legacy `platform_settings.branding` row.
- Added authenticated Edge Function source with JWT verification and UUID capability lookup. Added forward-only SQL proposal `docs/architecture/sql/DEG-BRAND-002-platform-branding-capabilities.sql` for UUID identifiers, platform capability CRUD, role grants, optimistic concurrency and audited RPCs. Platform admins and super admins receive all branding CRUD capabilities; tenant/licensee admins do not by default.
- Live database read-only audit confirms the current brand row still stores `DeGameTV`, role enum includes `platform_admin`, but no UUID capability tables exist and the existing branding RPC is super-admin-only/service-role-only. No production schema/data mutation was performed.
- **Blocker:** the SQL proposal is not applied, the Edge Function is not deployed, and there is no disposable DeGame database. Therefore the new platform-admin write path is source-complete but not runtime-enabled or certified. Rehearse and deploy the migration/function as one reviewed slice after migration semantic reconciliation.
- Remaining brand work: profile CRUD UI beyond the default profile; dynamic installed-PWA manifest/SEO across independently hosted surfaces; exhaustive scan of legal copy, email templates, old logos/social handles and remaining user-facing DeGameTV strings.
- Latest source SHA at queue update: `d992f652c0f3034fef6281543d89e98832f3b910`. No new GitHub Actions run was returned for these commits; Vercel status is blocked by the project build-rate-limit gate.
- Prior note saying the DeGame Supabase project was not accessible is superseded: connected read-only SQL access to project `dxijsbbdtwtbwdaajiyn` has now been confirmed. No migration has been applied.

- **Follow-up:** old stored logo/favicon paths are now suppressed at runtime; the neutral platform icon is used until replacement assets are configured. The PWA manifest remains neutral rather than dynamically branded, and an already-installed PWA will not automatically inherit runtime title/meta changes.
- Latest branding implementation SHA before this control update: `b2f55e8ace4b8e94dc009f44732dd78a4f1bf62e`. No live DB branding row or schema was changed.

- Added `scripts/check-brand-identity.mjs` to both Quality Gate and Phase 2 workflows; it blocks hardcoded display-name literals in the core shell/metadata surfaces. It is a focused guard, not a complete repository-wide brand-string audit.
- Quality Gate workflow label now says **DeGame Quality Gate**. Technical secret names/project IDs remain unchanged for compatibility.
- Latest source implementation SHA before this control update: `307915174e847e2c8f66320ed239c58e4bfb8fb5`. CI has not yet reported an exact-commit result.

- Auth now displays the runtime brand; Contact uses configured support email and dynamic platform name rather than the old DeGameTV mailbox; guest ticket email uses the brand registry for HTML/subject/text.
- Expanded the focused brand guard to cover Auth/Contact and verify dynamic ticket email composition. Source-level in-memory checks passed; no exact-commit CI result is available yet.
- Latest branding implementation SHA before this control update: `2b3c181aea9ef5b48bcd47630a159a2af44ebfeb`.


## Open — DEG-CI-ENV-001 disposable test environment activation

- **Source implementation:** Admin verification UI, Vault-backed save/status API, GitHub OIDC secret delivery endpoint, Quality Gate and Phase 2 dynamic config bootstrap, SQL proposal and SQL security acceptance test are committed directly to `main`.
- **Remaining activation:** obtain approval for a Supabase database branch in connected organization `htedyycgxdfxgnqflofb` at quoted cost `$0.01344/hour`; rehearse DEG-BRAND-002, DEG-CI-ENV-001 and DB-ADAPTER-003; generate/apply approved timestamped migrations; deploy both Edge Functions; configure the three non-secret GitHub repository variables; paste dedicated test-project credentials and fixtures in Admin > Verification Environment; run exact-commit database and authenticated E2E gates.
- **Safety:** no production schema migration, Edge Function deployment, provider activation or test-project creation was performed. The test environment cannot yet be used until the database branch/project is provisioned and the schema/functions are deployed.
- **Naming:** public platform identity remains runtime-configurable and normalized to DeGame. Historical migration names, repository slug, legacy compatibility values and environment variable names are technical identifiers and are not rewritten.
- **Latest source implementation commit:** `506350166adea2a85629fe59c484e751c2c9c279`. No new GitHub branches or pull requests.


### Founder reference benchmark extension (2026-12-15)

| Order | ID | Work item | Depends on | Status | Exit evidence |
|---:|---|---|---|---|---|
| 19 | DEG-DESIGN-REF-001 | Implement the founder-approved 17-screen mobile/desktop reference benchmark across Home, viewer, channel, event/checkout, onboarding, Studio and Mission Control; translate gold reference treatment to DeGame red/black with restrained gold; reconcile before each domain slice and preserve canonical contracts. | DEG-BASE-001; existing domain queue items as applicable | in-progress | All 17 reference compositions mapped to routes/components/services; visual regression at mobile/desktop sizes; every control wired to real authorised behaviour; accessibility and real E2E evidence; no fake metrics/providers or duplicate domain systems |


## 2026-12-16 — Founder P0 reference execution update

- **Scope:** M03, M06, M07, M08, D02, D05, D06. These founder priorities are tracked as a focused execution overlay; they do not silently reorder or close the canonical domain queue above.
- **Completed source slice:** live room share/audio/recovery and honest unavailable states — `31c022ecc7455e8435455c5d512b981a256991eb`.
- **Benchmark tracker:** `602c152d4942de6330983d81433e13602cb2c5cb`.
- **Ledger:** `f1423785bfa8c9a071479e895bd1c9f483c37771`.
- **State:** `4c011391607c79cdf55a7f2dd19e607285ca6136`.
- **Current P0 disposition:** M03/D02 PARTIAL; M06/M07/D06 PARTIAL; M08/D05 PARTIAL. No P0 screen is certified complete.
- **Blockers discovered:** inspected production schema exposes no dedicated broadcast-chat, poll, seat-map or seat-reservation tables/RPCs. Existing `screening_comments` is a screening comment facility and is not a confirmed live chat/moderation system. These capabilities require canonical product/domain contracts and approved forward migration work; no parallel systems or production DDL were introduced.
- **Verification:** [STATIC-VERIFIED] source and read-only schema/policy inspection. [UNVERIFIED] local build/lint/typecheck, browser runtime, visual regression and authenticated E2E. No GitHub Actions workflow run returned for the source commit; the Vercel context alone is not a complete CI gate.
- **Next eligible P0 work:** complete a source/schema consumer map for the existing canonical ticket checkout and creator publish workflows; then address only evidenced gaps with backend-authoritative changes and tests. Continue honoring the migration reconciliation hard stop and do not mutate production schema.
\n\n## 2026-12-16 — P0 execution overlay continuation\n\n- Schema migration `d1f1c3a8a7700ebdf6128184ada76fbe70fe8110` [SUPABASE-VERIFIED]. Live community service `282743bccc6dd40e61abf5b85d1503aaa346eeaf`, panel `b1486c942e34778f71a307b202a88be80bcfc5aa`, route integration `af840a122674cabb00a479fefa9a905306939600` [STATIC-VERIFIED].\n- M06/M07/D06 remain PARTIAL; M03/D02/M08/D05 remain PARTIAL. No screen is marked complete.\n- Next P0 dependencies: prove stream-to-screening association and ticket ownership against actual rows; correct public seat occupancy and aggregate poll results without weakening RLS; implement the approved host/moderator policy path; integrate seat hold lifecycle into existing checkout/payment verification; reconcile Studio submission readiness/publish gate.\n- **NOT TESTED:** build, lint, typecheck, unit tests, browser runtime, visual regression and authenticated E2E.\n

- Follow-up hardening commit `58ed5c3c577f3f684df1ac240d3b8cd52ec3cfe9` (`src/components/events/LiveCommunityPanel.tsx`): poll vote totals are shown only to the host under current RLS visibility; seat UI explicitly states that availability is server-validated and other viewers' reservations are not exposed by the current read policy. [STATIC-VERIFIED]
\n\n## 2026-12-16 — P0 execution cursor: canonical broadcast association\n\n- [SUPABASE-VERIFIED] `1b3dafd56439091271f35a5515741d95a93566f7` adds `live_streams.screening_id` FK to `screenings.id` (`ON DELETE SET NULL`).\n- [STATIC-VERIFIED] `f149acabc4979bd22aa75baea862cd0a546d643a` implements the sole resolver via `live_streams.screening_id → screenings.id → content.creator_id` and checks equality with `live_streams.creator_id`. `d009abd4e20a607f2a8c5a187fa07251fd61a34c` wires LiveWatch and fails closed.\n- Next P0: ensure all canonical Studio provisioning paths populate `live_streams.screening_id`; add validated chat moderation role path/delete; implement server-visible occupancy/poll aggregates; bind selected seat hold to existing checkout order and release on failure/expiry/refund; render canonical verified ticket QR; finish Studio readiness/publish gate.\n- Screen statuses: M06/M07/D06 PARTIAL; M08/D05 PARTIAL; M03/D02 PARTIAL.\n- NOT TESTED: build, lint, typecheck, unit tests, browser runtime, visual regression, authenticated E2E.\n

## 2026-12-16 — P0 implementation checkpoint (main)

- [STATIC-VERIFIED] `b7099f27a2340935538fec60f1dcaebb82e7db36` — `supabase/functions/media-provider-control/index.ts` now writes the validated creator-owned `screening.id` into `live_streams.screening_id` at stream creation; stop/replay reconciliation reads the canonical FK rather than metadata.
- [STATIC-VERIFIED] `8e9664ecaa0605a63a974acdf6cb7e04dfce8887` — `src/pages/studio/StudioSubmit.tsx` supplies the edge function's required stable per-screening idempotency key, persisted in local storage for retry consistency.
- [STATIC-VERIFIED] `53c0ef6b94a309a66de1e073b03be0c4970f219a` — `supabase/functions/process-live-payment/index.ts` resolves the stream through `live_streams.screening_id = screenings.id`, not the JSON metadata key.
- [SUPABASE-VERIFIED] The previously applied migration `1b3dafd56439091271f35a5515741d95a93566f7` and read-back confirm nullable UUID FK `live_streams.screening_id → screenings.id ON DELETE SET NULL`. No new migration was applied in this checkpoint.
- Studio still uses the canonical `create_creator_screening`, existing publish RPC and `media-provider-control`; seating/tier editor, transactional readiness/publish gate, and live event/pass preview are not completed. Existing screening RPC currently creates the screening as published before subsequent pricing/provisioning steps; this remains a publish-readiness risk.
- Checkout still has no selected-seat UI/hold binding in `BuyTicket.tsx`. `reserve_screening_seat` requires an authenticated user and one canonical ticket/order binding; guest checkout cannot use it as currently written. Existing payment-status and completion RPCs verify payment and issue tickets, but they do not confirm/release seat reservations or issue a canonical `screening_tickets` QR for live-payment orders. Do not show a QR as verified on this evidence.
- Live room still lacks a public aggregate occupancy endpoint; reservation RLS exposes rows only to the owner or host. Existing message moderation supports pin/hide for the host through the current update policy, but moderator-role support and hard-delete action are not implemented. The current insert policy also contains a suspicious self-comparison in its screening-ticket EXISTS predicate; treat community write security as an open blocker, not verified safe.
- P0 screen statuses: M03 PARTIAL; D02 PARTIAL; M08 PARTIAL; D05 PARTIAL; M06 PARTIAL; M07 PARTIAL (same live-room surface); D06 PARTIAL. No P0 screen is complete.
- P1/P2 remain open: M01, M02, M04, M05, M09, M10, D01, D03, D04, D07.
- [UNVERIFIED] Build, lint, typecheck, unit tests, browser runtime, visual regression, payment provider callback, seat hold lifecycle, canonical QR rendering and authenticated multi-role E2E were NOT TESTED in this checkpoint.

## 2026-12-16 — P0 community RLS ticket-scope correction

- [STATIC-VERIFIED] Migration commit `f6c1a6c6eadd030811394af271c102f99d582727` corrects two community RLS predicates that previously compared `st.screening_id` to itself. Chat inserts and poll reads now correlate the active, non-refunded ticket to the exact parent screening.
- [SUPABASE-VERIFIED] Migration `fix_screening_community_ticket_scope` applied successfully. Read-back confirms both predicates correlate `st.screening_id` to the respective chat-message/poll screening ID.
- [SUPABASE-VERIFIED] Read-back of `information_schema.role_table_grants` returns zero `TRUNCATE`, `TRIGGER`, or `REFERENCES` grants to `anon` or `authenticated` on the six community tables inspected.
- This closes the cross-screening ticket-scope defect only. It does not certify full moderation, public occupancy, seat-aware checkout, or visual/runtime acceptance.
- M03/D02 PARTIAL; M08/D05 PARTIAL; M06/M07/D06 PARTIAL. NOT TESTED: build, lint, typecheck, unit tests, browser runtime, visual regression, authenticated E2E, payment/refund/seat lifecycle.

## 2026-12-16 — Founder Creator/Page/achievement execution queue

| Priority | Work item | Scope / reuse rule | Status | Exit evidence |
|---:|---|---|---|---|
| P0 | DEG-CREATOR-ENTRY-001 | Canonicalize Creator application entry points; preserve current KYC/KYB and verification case lifecycle. | Source implemented; CI exact-commit partial evidence | Legacy route tests; authenticated application/approval/denial E2E |
| P0 | DEG-CREATOR-PUBLISH-002 | Reconcile Studio Create, readiness, screening creation, pricing/provisioning and publish as one backend-authoritative transaction. Reuse canonical screening RPCs. | OPEN / PARTIAL | Draft remains unpublished until all required configuration is committed; retry/idempotency and failure tests |
| P0 | DEG-PAGE-ENTITY-003 | Define Page as a sell-side entity with independent public identity, owner, team, verification, wallet/payout and legal seller display. Reconcile tenant/studio and ledger ownership before schema design. | NOT IMPLEMENTED / DESIGN REQUIRED | ADR + forward migration + RLS/RBAC + owner/team/claim/redirect/storefront/checkout/settlement E2E |
| P1 | DEG-PAGE-TEAM-004 | Map Owner, Producer, Live Operator, Accountant and Analyst capabilities to existing studio membership/invitation system where safe; every member uses own verified account. | PARTIAL FOUNDATION | Permission matrix, least privilege, audit, revoke and role-denial E2E |
| P1 | DEG-BADGE-005 | Configurable trust, paid subscription and merit badge catalog/rules; verification and subscription expiry/revocation drives display. | NOT IMPLEMENTED | Registry/API/RLS/admin CRUD, profile/channel/event/chat surfaces, expiry/revocation tests |
| P1 | DEG-MILESTONE-006 | Configurable creator/studio/organizer achievement tracks; virtual plaques and reviewed physical fulfilment. | NOT IMPLEMENTED | Server-calculated immutable achievements, fraud review, fulfilment state machine and audit tests |
| P1 | DEG-CREATOR-LEVEL-007 | Creator/Affiliate/Partner progression based on configurable followers, sales, check-ins, live/watch activity and review. | NOT IMPLEMENTED | Admin rules, progress tracking, eligibility and revocation E2E |
| P1 | DEG-REFERRAL-008 | Referral codes/links, configurable per-event share, verified-payment credit, refund reversal and anti-self-referral controls. Reuse canonical wallet/creator ledger. | NOT IMPLEMENTED | Attribution, idempotent earning, refund reversal, fraud and settlement tests |
| P1 | DEG-DESIGN-REF-001 | Complete 17 reference screens on responsive web/PWA; all controls use real authorised backend capabilities. | IN PROGRESS; no screen newly certified | 17-screen route/component map, mobile+desktop visual regression, accessibility and role E2E |
| P0 | DEG-MIG-RECON-009 | Reconcile guarded creator submission metadata migration and full local/remote migration inventory without editing applied history. | BLOCKED / OPEN | Forward-only migration proposal, disposable replay, hash/history reconciliation and explicit production approval |
| P0 | DEG-CI-ENV-001 | Configure three non-secret GitHub bootstrap variables and provision approved disposable DB/test environment. | BLOCKED / OWNER CONFIGURATION | OIDC config retrieval, isolated DB tests and authenticated E2E succeed on exact commit |

Ledger guard: All payments, commissions, affiliate credits, creator earnings, refunds and reversals must reconcile through the existing canonical financial journal/ledger. Do not introduce a parallel wallet or journal.

### 2026-12-16 implementation progress — creator route smoke tests

- `DEG-CREATOR-ENTRY-001`: canonical route and legacy redirects have source implementation; `7d021d9a300d4da04b19f2bf81ab1d5055afbb00` adds public-browser tests for both aliases and unauthenticated `/studio` gating. **Still open** pending exact-commit Playwright execution and authenticated apply → review → approval → Studio E2E.
- Permission map: initial source inspection confirms global creator/admin role plus approved Studio status at the route boundary and owner/ADMIN checks in team management actions. Complete role-to-route/action mapping and test all denial paths before changing the model.
- No Page/badge/milestone/referral schema or disconnected UI was added in this slice.


### 2026-12-16 implementation update — Studio team authorization

- `DEG-CREATOR-ENTRY-001`: route aliases and unauthenticated route smoke tests remain implemented; authenticated application → approval → Studio E2E is still open.
- `DEG-CREATOR-TEAM-AUTH-002` (P0): shared team permission policy is implemented and wired into `creator-onboarding`. Contract coverage added for owner/admin/member grant, revoke and invitation boundaries. Remaining: authenticated integration tests for every action and membership state, plus route-level capabilities for Studio features.
- `DEG-PAGE-ENTITY-003`: still design-only. Read-only schema inventory confirms no canonical Page table. Do not repurpose `channels` as Page identity. Prepare additive tenant-scoped Page + ownership + legal seller + KYB/settlement contract proposal; do not apply migration without approval.
- `DEG-CI-ENV-001`: superseded as the normal verification path by the founder mandate to reuse the existing canonical Supabase project for non-destructive runtime/auth integration and use the ephemeral local Supabase stack for migration replay, SQL security and destructive fixtures. Do not provision a second cloud project/branch or point destructive tests at production. `DEGAME_CI_CONTROL_*` remote-target bootstrap is not a prerequisite; reconcile its removal only after local replay is repaired and equivalent verification is in place.
- `DEG-MIG-RECON-009`: remains blocked on safe local replay at guarded historical migration `20261118121500_persist_live_event_format_metadata.sql`; preserve immutable migration history and prepare forward-only correction.


### 2026-12-16 implementation update — membership-aware Studio access

- `DEG-CREATOR-TEAM-AUTH-002`: added `list_my_studios` and membership-aware `ProtectedCreatorRoute`; Team & Promotion loads the caller's active Studio context and limits roster operations to Owner/ADMIN. Removed retired Business-tier gating for team-seat access. Source implemented, exact-commit CI and authenticated E2E pending.
- Remaining acceptance: Owner, ADMIN, Producer, Broadcaster, Finance Viewer and Moderator each sign in independently; approved Studio membership grants route entry only; each route and server action must enforce its capability; revoked/pending memberships must be denied; team members must not see or mutate financial/verification data beyond their grant.


## Mandatory slice acceptance gate — ADR-017

No queue item may advance to the next implementation slice until its current slice has an evidence-backed T1–T5 + PG disposition under `VERIFICATION_PROTOCOL.md`. External CI/deployment statuses are context only, never acceptance evidence. A blocked/unrun layer must be disclosed and the item remains partial/blocked/unverified; it cannot be marked done. This gate applies to all queue items through founder-declared launch.


## Founder mandate — canonical Supabase runtime, replaceable provider adapter

- DeGame already has its canonical Supabase project and authentication. Reuse the existing project and existing Supabase Auth; do not create a second cloud Supabase project, paid branch, duplicate identity store, or replacement auth system as a prerequisite for development or ordinary authenticated verification.
- Current canonical runtime project is `dxijsbbdtwtbwdaajiyn` (Supabase project `degametv`, ACTIVE_HEALTHY, PostgreSQL 17). Treat this identifier as deployment/configuration metadata only; never hardcode project IDs, URLs, keys, vendor names or credentials in product/domain logic.
- Supabase is the current configured implementation behind the database/auth provider boundary. Keep provider-specific SDKs and configuration confined to the adapter/integration layer; domain features consume stable application ports/contracts. Preserve the existing Supabase Auth user/session lifecycle and existing database/RLS contracts. A future self-hosted PostgreSQL or another provider must be swappable by replacing adapter/configuration, not rewriting product modules.
- Runtime app configuration must be injected through environment/configuration and secret adapters. Public publishable keys may be client-side; service-role/database credentials remain server-side only. Never commit secrets or place privileged credentials in browser bundles.
- Verification policy: use the existing canonical Supabase project for read-only schema/auth/config inspection and explicitly non-destructive integration smoke tests. Run migration replay, SQL security suites and destructive/lifecycle fixtures against the repository's ephemeral local Supabase/PostgreSQL stack (the same Supabase engine and migration contracts), not against production and not against a newly provisioned paid cloud project. Authenticated browser fixtures should use Supabase Auth in that isolated local stack unless a separately approved non-production fixture on the canonical project is available. Do not mutate real user, wallet, payment, ticket, identity or creator data to satisfy tests.
- The GitHub OIDC remote-test-environment control plane and `DEGAME_CI_CONTROL_*` variables are not prerequisites for the normal local-Supabase verification path. Do not configure them to point tests at the canonical production project: the existing `ci-test-environment` function explicitly rejects using its own project as the disposable test target. Reconcile/remove that unnecessary remote-target dependency only after local migration replay and equivalent verification are working; do not weaken safety checks.
- No new Supabase project/branch, database migration, production setting change, or auth mutation is authorized by this mandate. This is an architecture and verification direction, not permission to alter production data.


### Founder clarification — canonical Supabase and immediate next action

- Existing canonical project dxijsbbdtwtbwdaajiyn is ACTIVE_HEALTHY and already contains DeGame's Supabase Auth/database infrastructure. Do not create a second cloud project/branch or duplicate Auth.
- Do not spend the next slice configuring DEGAME_CI_CONTROL_* for a second disposable cloud target. Use the existing ephemeral local Supabase job for migration/security fixtures and the canonical remote project for read-only/non-destructive integration checks.
- Immediate blocker is now DEG-MIG-RECON-009: local Supabase migration replay stops at 20261118121500_persist_live_event_format_metadata.sql because the guarded create_creator_submission(jsonb) body does not match the historical fragment. Inspect actual predecessor function definitions and immutable migration history; make a narrowly scoped forward-safe reconciliation, never bypass the guard or rewrite applied history.
- After local replay passes, add/run targeted /start signup/login/redirect/destination E2E using isolated Supabase Auth fixtures, plus a non-destructive smoke against the canonical project. Then close DEG-START-VERIFY-001 before starting Creator/Studio permission work.


## 2026-12-16 — Founder revised product-first execution order

This order supersedes the previous migration-first immediate action for the current development window. Migration reconciliation remains open but is deferred to Lovable after credits refresh; no historical migration edits, remote migration-history changes, production DDL, RLS weakening or production-data test mutations are permitted.

| Priority | Workstream | Required outcome | Current disposition |
|---:|---|---|---|
| P0 | 17-screen experience | Route/component/reference reconciliation and complete responsive, navigable, functional screens using existing real contracts | IN PROGRESS; route audit created; no screen newly certified |
| P1 | Organization Pages | Canonical Page identity, public storefront, ownership/claim/transfer, team, seller identity, events/content, memberships, analytics and ledger-scoped finance | PARTIAL FOUNDATION; `/studio/page` is private Studio workspace, not public Page |
| P2 | Badge ecosystem | Shared Trust/Paid/Merit registry, rules/configuration, subscription/verification integration, admin lifecycle, expiry/revocation and public explanation/display | NOT VERIFIED IMPLEMENTED |
| P3 | Milestones and plaques | Independent Audience/Tickets/Live/Watch tracks; Bronze/Silver/Gold/Diamond; virtual award, gallery and physical fulfilment workflow | NOT VERIFIED IMPLEMENTED |
| P4 | Creator progression | Creator/Affiliate/Partner qualification, tracker, history, fast-track and admin review | NOT VERIFIED IMPLEMENTED |
| P5 | Referral affiliates | Fan/promoter links and codes, event-specific configured commission, attribution, analytics, canonical-ledger credit/reversal and fraud controls | NOT VERIFIED IMPLEMENTED |
| P6 | Integration | Cross-surface wiring and replaceable provider adapters; no duplicate registries, identity, wallet or ledger | OPEN |
| P7 | Testing | Visual reference regression, functional, connected, secure and authenticated E2E across roles and devices | OPEN |

### Route audit artifact

`docs/product/DEGAME_17_SCREEN_ROUTE_AUDIT.md` maps all 17 requested screens to inspected routes/components and records current partial/gap dispositions. It is a source-level audit, not proof of visual or runtime completion. Original M01–M10 and D01–D07 screenshots remain authoritative.

### Deferred migration handoff

Preserve the local replay failure at `20261118121500_persist_live_event_format_metadata.sql` (`create_creator_submission(jsonb)` guarded metadata mismatch), the 277-file migration inventory/reconciliation findings, remote history comparison requirement, duplicate/impossible timestamps, permissions/RLS/security suite and throwaway replay requirement for Lovable. Do not bypass the guard or rewrite applied history. Product work must avoid introducing dependencies on schema that cannot be safely reconciled. Any additive migration proposal remains unapplied and explicitly non-certified until Lovable's replay and certification pass.

### Immediate execution rule

Work on P0 first, one cohesive source slice at a time, directly on `main`. Preserve the existing Auth and Supabase runtime behind replaceable adapters. Follow Inspect → Reuse → Wire → Unify → Harden. ADR-017 remains in force: no slice is marked VERIFIED without applicable T1–T5 and PostgreSQL evidence; unrun tests remain BLOCKED/UNVERIFIED. No branches or PRs.



### P0 next slice after Home Live Now

- Complete P0 viewer route-by-route, starting with the Cinema discovery contract and then Event/Premiere details and Ticket checkout. Inspect current source and backend contract before each edit; preserve the existing catalogue view, payment adapter, server-side quote and payment verification.
- Home Live Now source change is committed but remains UNVERIFIED pending lint/typecheck/build, visual checks, browser E2E and runtime. Do not mark Home complete.
- No active `live_streams` rows were present during the read-only backend inspection. The public discovery view exposes the canonical screening lifecycle but not a public stream identifier; therefore the new Home card links to the existing event detail route rather than bypassing ticket/playback authorization.



### P0 current progress and next target

- Home: Live Now rail uses existing public lifecycle; catalogue failure/retry now distinct from empty state. PARTIAL/UNVERIFIED.
- Cinema: Live filter aligned to public lifecycle. PARTIAL/UNVERIFIED.
- Event details: network/catalogue error distinct from missing event, with retry. PARTIAL/UNVERIFIED.
- Next target: Ticket checkout and seller identity. Inspect server quote/payment/verified ticket contracts and the public seller identity surface first. If the existing public contract does not expose a safe verified seller identity, record it as a backend contract gap; do not query private KYC/profile fields or fabricate a verification badge.
- CI status: Phase 2 Certification run `49919970488` was queued; Vercel returned a build-rate-limit failure status. Await actual Actions results and do not infer build pass/fail from Vercel's quota status.
- All three viewer surfaces remain unverified until static gates, visual comparison, browser E2E and runtime checks pass.



- Checkout source alignment: `ec46cfe2129c71906fb48863527f8f543b24eea7` now uses the shared public catalogue adapter for screening lookup; payment Edge Functions, provider Vault, server-side quote and verification were not changed. Continue checkout contract audit for verified seller identity, selected-seat binding, refund and canonical ticket/QR lifecycle. No public seller verification projection was confirmed by the current inspected schema; do not expose private KYC/profile data as a workaround.



- Checkout resilience update: `c12045aabb1cd653aa93d0805c1f4d86ca7162a6` adds a truthful catalogue/pricing error state and retry before checkout. No payment operation is called by the retry. Check the commit's Actions runs; do not claim completion until checkout journeys, seller identity and seat/payment lifecycle are tested.


## 2026-12-17 — Founder-authorized local baseline disposition

- ADR-018 authorizes a production-derived schema snapshot for **local disposable rebuilds only**. All 278 prior SQL files remain in [migrations_legacy_archive/](../../supabase/migrations_legacy_archive/); one active baseline is committed at [20261217135129_production_schema_baseline.sql](../../supabase/migrations/20261217135129_production_schema_baseline.sql) (`cdc90b8c42f7545d59bb4f9fb1847032da7da117`).
- `supabase db pull --linked` was blocked by the remote migration-history mismatch. No `migration repair`, production DDL, production data mutation, or `db push` is allowed. A schema-only read-only dump supplied the local baseline.
- Exact-commit local reset and `create_creator_submission(jsonb)` metadata read-back pass; local schema diff is empty. PostgreSQL lint and the SQL security suite fail on existing function/grant/policy/configuration assertions and incomplete test fixtures. The baseline slice is PARTIALLY_COMPLETED, not VERIFIED; see [LEDGER.md](./LEDGER.md).
- No user-facing product slice was implemented during this baseline-only request. The next product cursor remains the existing P0 viewer checkout/seller-identity work, subject to inspecting its actual public/server-side contracts and preserving payment, ticket, and authorization boundaries. Triage the failing DB checks before changing affected security contracts.



- Verified seller identity on public checkout remains a contract blocker: current public catalogue view does not expose seller identity; profiles, creator_verification_cases and studio_accounts policies are owner/admin scoped. Do not leak KYC/KYB/banking data. Safe public projection requires future backend design/reconciliation by Lovable or an approved additive contract.


- Cinema discovery retry/empty-state correction committed as 2e842f22a27d84ed5a380977a4b6218059442161; exact source readback passed. Await lint/typecheck/build and public browser E2E for this commit.



- Studio publishing now reports pricing/provider setup failure as a published-but-incomplete state rather than a success toast. Commits 2dfba809e6b7d62d7628a6030b3931f38da532ef and aea581d8e53c5df1bf48eb18223f10a22962dbe0. Backend create_creator_screening still publishes before pricing/provider readiness; retain as a migration/backend gate for Lovable. Do not claim M03/D02 complete.



- StudioSubmit no longer attempts a client-side UPDATE to legacy screening price columns after create_creator_screening; the RPC already writes canonical base_price/base_currency and screenings has no creator UPDATE policy. Commit 96888eb454b769a1e291323ba4132ea029f19ce3. Continue validating live pricing adapter failure and publish readiness; no schema changes.



- StudioSubmit now has a clearly labeled live/premiere page-and-pass preview derived from draft fields (commit 666036f14a472344183c66adcdbc150b4cb83499). It is a local preview only; final published event and price remain server-owned. Await CI and authenticated creation journey.



- Creator dashboard data failure handling committed as 0d341885131f2ddae8a5bf3141420974c3c0d9ab / 6763497917a44355cef2874eaf7c6794dfc035ce. It reuses the existing wallet_ledger and user-scoped content queries; no duplicate finance system. Await CI and authenticated dashboard role tests.



- Creator draft visibility is blocked by existing RLS: public content SELECT is published-only and no creator-owned draft SELECT policy exists. Do not bypass RLS. Lovable handoff must reconcile an owner-scoped read contract; dashboard/catalogue now disclose published-only scope and do not report hidden drafts as absent.



- Wallet & Earnings screen now distinguishes failed balance/withdrawal/contribution reads from empty financial history and provides retry. Commit 8703a35c2f7b218512a865e6596d8a8ec73939dd. Existing wallet balance RPC, ledger, withdrawal and provider refund contracts unchanged; await CI and authenticated financial journeys.



- Team & Promotion now has explicit load/retry/approval states, while preserving the existing Studio role vocabulary and creator-onboarding service. Commits ff6235cb2be5b48c0415ead2741c4da681b94f06 and 749a5953cf631b411d6489776bd83fa23ab451c3. Requested Page role capability mapping remains P1; do not rewrite stored roles.



- Admin Dashboard gross ticket sales now group by the actual transaction currency; no hardcoded NGN/USD fallback. Data query failures are explicit and retryable. Commits d52f95b6b3344f9406712e90781b2a78354f7ef1 / 819f643966d47d0e48ff1ba6f3a08a4907510abd. This remains gross ticket-sales reporting; creator net earnings continue to use the existing wallet ledger.



- Admin Mission Control/God Mode now surfaces privileged read failures with retry; Admin Dashboard shows currency-grouped gross ticket sales and no longer claims snapshot data is real-time. Commits 13bfd49778a3b3587b1b03fb61bf6e45d2fc2b74 / d52f95b6b3344f9406712e90781b2a78354f7ef1 / 819f643966d47d0e48ff1ba6f3a08a4907510abd / 500a8b0c9eebe17dd3f74a01fb751dfad175d170. Await CI and admin authenticated role tests.



- Verification/moderation panel now has explicit queue loading/error/retry states and requires a real reviewer reason for every decision. Commit 3548fea1ea804e24c5238a42204d9b4515ad66b9. Existing Edge Function and audit trail reused; await CI and authenticated admin decision tests.



- StudioLive/Go Live now reads provider lifecycle before provisioning, distinguishes lifecycle errors, prevents event switching while encoder credentials are active, and no longer claims an existing stream's one-time key was reissued. Commits 5d9ce659ffc453f68599044a75606ecc3fdbd75d / bc9946df833a57fd792aa999aa1b54e2ae00d309 / f0faea51bd891e97e6972589d2880cf8887eba5c / 3073e8ebc74978fffef957e70e35d0d22410e4ce / 534b61a7da89f317cb205b56293b954ad17dda1c. Await CI and authenticated provider/encoder lifecycle tests.



- StudioScreenings now has explicit error/retry and published-only empty-state messaging; lifecycle controls, commerce settings and invitations unchanged. Commit bc236bd708780d72582740a294e57506b2bf8c1e. Await CI and authenticated creator event lifecycle tests.



- Ticket checkout seat selection is BLOCKED by current RLS/contracts: seat map/reservation reads are authenticated-only; reserve_screening_seat requires authenticated order binding; no reservation finalization/release triggers/functions were found. Lovable must reconcile a safe public seat availability contract and idempotent payment→seat confirmation/reversal before UI wiring. Do not fake availability or create orphaned holds.



- TierUpgradeCard now reads configured creator/business commission rates from public platform_settings, removes hardcoded rates and NG defaults, and blocks submission if fee config cannot be verified. Commits 0ec8528bdb11e74350fcd6656919f89a76765af7 / 048abdb58fa0c03a73643fe7f2e38d64a957c0be. Await CI and authenticated upgrade journeys.



- Creator dashboard available balance now reuses wallet_balance_by_currency (same canonical RPC as StudioEarnings), replacing sales-only direct ledger aggregation. Commit 9ec144e2c1736b98f70acdd77bc5ec9e5e844094. Await CI and authenticated balance/refund/withdrawal journeys.



- P1–P5 are blocked for connected implementation by the current deployed schema inventory: no organization Page/follower/claim, badge, achievement/plaque, referral/affiliate tables or public RPC contracts found. Lovable must add/reconcile certified backend contracts before these become functional; do not build disconnected UI or mock ledgers while migrations are deferred.



## 2026-12-16 — Lovable deferred-work handoff artifact

- Created docs/governance/LOVABLE_DEFERRED_WORK_HANDOFF.md at commit 297e0c40739527f531dcfb9a013da1888441c536.
- Consolidates the 277-file migration reconciliation blocker, guarded local replay mismatch, existing canonical Supabase project strategy, read-only RLS/financial/seat/seller findings, and required additive backend contracts for creator drafts, seller identity, seat lifecycle, Pages, badges, milestones/plaques, progression and referrals.
- This artifact is documentation only. No migration, schema, production data, Auth user, secret or provider configuration was changed.



## 2026-12-16 — Client preview deployment status

- Latest main commit at this check: 34441960deb3661c0b9fd4b2958b72ea9494409a.
- GitHub combined status reports Vercel = FAILURE with target `upgradeToPro=build-rate-limit`. This is a Vercel build quota/plan limit, not a source build result. Phase 2 Certification separately passed lint/typecheck/build/public browser E2E for code at 9ec144e2c1736b98f70acdd77bc5ec9e5e844094.
- No deployment was forced and no hosting plan/billing changes were made. Client preview is source-buildable but the latest Vercel preview deployment is BLOCKED by the current Vercel build-rate limit.



## 2026-12-17 — Founder-directed independent frontend runtime increment — DEG-TANSTACK-001

This work is an independent frontend-runtime slice explicitly directed by the founder. It preserves the baseline/migration hard stop: no production DDL, migration-history repair, Supabase production changes, provider activation or financial-domain changes. Current progress and exact verification are recorded in [STATE.md](./STATE.md) and [LEDGER.md](./LEDGER.md). The legacy React Router runtime, package, bridge and page registry are removed. The TanStack-backed navigation adapter remains for established component call signatures. The migration remains in progress until authenticated role E2E and ADR-017 acceptance pass; no specific hosting vendor or deployment is required.


## 2026-12-18 — Canonical origin and hosting-neutral runtime configuration

- `public_site_url` now stores the product-owned canonical origin `https://degame.tv`, not a host's deployment URL. Checkout and native runtime consume this configurable setting; the payment provider remains selected through the provider registry. Supabase `admin-godmode` source is now tracked and its setting description is vendor-neutral.
- No Vercel deployment, DNS, TLS or hosting-provider action is required for TanStack completion. DNS/TLS/reachability for the canonical domain remain a separate operational verification.
- Separate follow-up: trace and reconcile legacy runtime records (`email_provider`, `domain_settings`, `media_ingest_worker_endpoint`, `supabase_project_url`, deprecated `currency_rates`, legacy branding) before changing/removing them. Do not bulk-edit configuration without identifying active consumers and adapter boundaries.


## Portability audit follow-up — domain-control adapter

- `public_site_url` is now provider-neutral and points to `https://degame.tv`; this is a product-owned runtime origin, not a host URL. The canonical-origin setting and generic `admin-godmode` description are deployed and read back.
- TanStack preflight run [50199555286](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50199555286) passed build, typecheck, Nitro SSR/PWA smoke and the focused navigation E2E. Authenticated viewer/creator/admin journeys remain skipped until dedicated test credentials are provisioned.
- Separate remaining portability item: deployed `domain-control` still hardcodes a Cloudflare DNS-over-HTTPS resolver and `degametv.com` platform subdomain/verification conventions. No active DNS/domain-SSL provider binding exists. Replace these with a configured DNS-resolution adapter plus runtime domain settings before enabling domain registration/verification; do not guess or change the release root until domain ownership and DNS are verified.
- Additional legacy settings requiring consumer tracing: `email_provider` (legacy `resend` record; dispatch-email uses provider registry), `media_ingest_worker_endpoint`, `supabase_project_url`, `domain_settings`, and deprecated `currency_rates`. No bulk cleanup or provider activation was performed.

## Native Expo client queue — 2026-12-18

- DEG-MOBILE-001 — compatibility proof: PARTIALLY IMPLEMENTED (see LEDGER). Open: install Supabase Auth Expo binding once `expo/integrations/supabase/client.ts` exists; make phone API contract generation work with the Vite 8 + Nitro config; restore `docs/mobile/whats-on-screen.tsx.txt` to `expo/app/index.tsx`.
- DEG-MOBILE-002 — native shell and sign-in (existing Supabase Auth, secure storage, account deletion entry): NOT STARTED, depends on 001.
- DEG-MOBILE-003 — discovery and playback; DEG-MOBILE-004 — ticketing/account/creator; DEG-MOBILE-005 — push and deep links; DEG-MOBILE-006 — release hardening: NOT STARTED.


---

## 2026-12-18 — Authoritative current cursor override

**This section supersedes the stale top-of-file cursor and all older mobile queue status paragraphs.** Current status and scope are governed by [SOURCE_OF_TRUTH_RECONCILIATION_2026-12-18.md](./SOURCE_OF_TRUTH_RECONCILIATION_2026-12-18.md). The older queue is retained as historical task detail; its previous 2026-12-15 baseline and mobile statuses are not current.

| Order | ID | Work item | Status | Exit evidence |
|---:|---|---|---|---|
| 1 | DEG-BASE-002 | Reconcile current HEAD source, controls, API contracts, workflows, migration files, tests and runtime; update all control documents. | PARTIALLY COMPLETED / BLOCKED | 51/51 deployed Edge Function sources restored with relative-import closure; remaining DB lint/security failures, provider-boundary findings, Expo/API audit and function runtime T4/T5 remain open. |
| 2 | DEG-MOBILE-007 | Audit current Expo source and verify the newer account, checkout, recovery, creator, playback and notification changes. | TODO | Per-screen/API status; Expo typecheck/build; auth and API contract tests; real device/runtime evidence; no inferred completion. |
| 3 | DEG-DB-A2-001 | Refresh A2 migration inventory/hash, canonical live-schema parity and security-test contract evidence using read-only live inspection; apply any new forward-only migration with its feature in the same slice. | IN_PROGRESS / BLOCKED at explicit approval gate for the known refund-function correction | Read-only local-source/live-ledger reconciliation; classify all mismatches without rewriting history; reconcile lint/security assertions to real live contracts; obtain specific approval before correcting the production refund function. No isolated/disposable replay, no historical file edits and no production mutation before approval. |
| 4 | DEG-IDENTITY-001 | Verify identity, Creator/Business onboarding and permission lifecycle. | TODO | Authenticated viewer/creator/admin positive and denied journeys, server authorization and revocation. |
| 5 | DEG-CATALOG-001 | Reconcile catalogue, media, rights, QC and publishing lifecycle. | TODO | Persisted create/update/review/publish/unpublish journeys. |
| 6 | DEG-COMMERCE-001 | Verify guest checkout, ticket/pass lifecycle, refunds and canonical ledger. | TODO | Purchase-to-entry, duplicate/failure/refund/reversal, idempotency and ledger reconciliation. |
| 7 | DEG-PLAYBACK-001 | Verify secure playback, live/replay access and expiry. | TODO | Allowed/denied playback, policy and expiry E2E. |
| 8 | DEG-LIVE-001 | Verify broadcast, ingest, recording, transcode, replay and provider lifecycle. | TODO | Provider-backed or explicitly blocked capability proof. |
| 9 | DEG-CREATOR-001 | Studio/Create, Pages, badges, milestones, plaques, creator progression and referrals. | TODO | Canonical Page/Studio/ledger integration and role-secure lifecycle. |
| 10 | DEG-COMMUNITY-001 | Chat, moderation, polls, gifts, reports and appeals. | TODO | Multi-role safety and financial tests. |
| 11 | DEG-DISCOVERY-001 | Search, premieres, live directory, follows, channels and recommendations. | TODO | Discovery-to-follow-to-watch journey and metric provenance. |
| 12 | DEG-OPS-001 | Provider Fabric, Vault, DNS/domain/email/storage/queue adapters and runtime controls. | TODO | Adapter conformance, provider swap and no-vendor-leak architecture tests. |
| 13 | DEG-MOBILE-001 | Complete Expo/native parity, push delivery, deep links, OTA and release hardening. | PARTIAL — continue existing work, do not restart | Cross-device identity/ticket/playback/notification journeys, signed update/rollback policy and real-device acceptance. |
| 14 | DEG-ADMIN-001 | Mission Control / God Mode. | TODO | Privileged-action RBAC, step-up, audit and rollback E2E. |
| 15 | DEG-INTEGRATIONS-001 | External OAuth, platform events and multistream. | TODO | Sandbox/approved capability and failure tests. |
| 16 | DEG-AI-001 | AI assistance with human approval, safety, privacy and cost controls. | TODO | Permission/safety/privacy/quality evidence. |
| 17 | DEG-RELEASE-001 | Full release certification. | TODO | Applicable ADR-017 T1–T5 + PG, accessibility, security, resilience, financial and operational GO/NO-GO. |

No task is DONE based only on source presence, a route, a UI, a commit title, a workflow run or a historical audit. Preserve all earlier IDs and history.


## 2026-12-18 — Founder-input and current-source queue additions

The requirements register at docs/product/FOUNDER_REQUIREMENTS_REGISTER_2026-12-18.md is now part of the mandatory product control set. Preserve the existing historical queue and use this current override for the newly surfaced gaps:

| Priority after DEG-BASE-002 | ID | Work | Status | Acceptance / constraint |
|---|---|---|---|---|
| Independent bypass | DEG-CI-007 | Stop unnecessary documentation-only runs of Migration Replay Reconciled; add push path filters equivalent to the existing PR scope and preserve manual dispatch. | PATH FILTER VERIFIED / DB GATE FAILING | Commit 574db11; run 50329815619 triggered on workflow change; subsequent docs-only commits did not trigger. Baseline replay passed; DB lint/security tests failed. Positive migration/test/config event not separately exercised. No OIDC workflow removed. |
| Independent bypass | DEG-CI-008 | Stop TanStack dependency preflight from running on backend-only Edge Function/config changes; preserve frontend/package/route/test triggers and manual dispatch. | IMPLEMENTED / CONTROLLED RUN PASS; NEGATIVE PATH NOT YET PROVEN | Commit ff6f897; run 50332935083 passed build/typecheck/SSR/PWA and Playwright step (1 passed, 4 skipped). 62 prior runs from overbroad path: 8 success, 54 cancelled. Concurrency unchanged; no OIDC removal. |
| After current-source audit | DEG-MOBILE-008 | Decouple Expo from inherited Lovable naming/config/scaffolding and establish DeGame-owned API transport, version policy, preview/runtime config and reproducible contract generation. | TODO | Source/import/env inventory, no Lovable runtime or build dependency, neutral injected API origin, regenerated contract diff, iOS/Android type/build tests. |
| After mobile API contract audit | DEG-OTA-001 | Define and implement DeGame-controlled OTA/update governance for Expo clients. | NOT DESIGNED | Accepted ADR before provider choice; signed manifest/bundle integrity, compatibility floor, channel/cohort rollout, kill switch, rollback, audit and offline behavior; real device acceptance. |
| In parallel when dependencies allow | DEG-PUSH-001 | Complete remote push from consent and device registration through server outbox/provider adapter, delivery, retry, revocation and deep-link/action handling. | PARTIAL / NOT CERTIFIED | Physical iOS and Android delivery tests; local notification scheduling alone does not pass. |
| In parallel when dependencies allow | DEG-NATIVE-PLAY-001 | Complete native secure playback and live/replay access using canonical entitlements and playback policy. | TODO / NOT PROVEN | Entitlement-positive/negative, signed access, expiry, reconnect, lifecycle, territory/device/age and replay tests. |
| After identity/creator contract audit | DEG-PARTNER-001 | Complete native Creator and Partner journeys against canonical Studio, Page, role, verification, referral and ledger contracts. | TODO | Role matrix, onboarding/approval, ownership isolation, verified-payment earnings and refund reversal E2E. |

Do not parallelize shared database or financial writes without isolation. The user's "target all in parallel" instruction means run independent workstreams concurrently where their prerequisites and verification fixtures permit; it does not authorize skipping identity, payment, migration or security dependencies.

## 2026-12-18 — Unified live-platform / mobile review queue additions

The detailed target is `docs/product/UNIFIED_LIVE_ENTERTAINMENT_CONTRACT.md`. Preserve dependencies and do not infer implementation from the supplied source review (SHA `1eef0750f441442b23ac9674a1ac00e72c546b3c`).

| Priority | ID | Work | Status | Acceptance / constraint |
|---|---|---|---|---|
| P0 | DEG-MOBILE-007 | Re-audit Expo foundation, Supabase Auth, generated API contracts, route loading, What's On, anonymous/authenticated requests and reproducible native build at exact source. | IN PROGRESS / NOT CERTIFIED | Generated client/contract files and Auth integration are present in the control snapshot; runtime parity and historical What's On 500 are NOT RETESTED. |
| P0 | DEG-NATIVE-PLAY-001 | Native protected player, live and VOD/replay using canonical playback authorization. | TODO / NOT PROVEN | Positive/negative entitlement, signed expiry, rights/geo/age/device, revocation, reconnect and real media on devices. |
| P0 | DEG-ENTERTAINMENT-001 | Unified event lifecycle, microsite, Free/PPV/Hybrid, tier/access, lobby, gate, watch room and viewer library. | NOT CERTIFIED | Map current screening/event/live schema first; no duplicate event/ticket/pass/entitlement. |
| P0 | DEG-COMMERCE-001 | Guest/signed-in checkout, reservation, payment confirmation, ticket/pass, replay entitlement, refund/reversal and settlement. | PARTIAL / NOT CERTIFIED | Preserve canonical wallet/ledger and seller/seat blockers; callback or redirect alone never grants access. |
| P1 | DEG-LIVE-001 | Ingest, live deck, gate, independent simulcast, recording and VOD processing. | PARTIAL / NOT CERTIFIED | Social destination failure cannot interrupt primary stream; prove actual adapters and provider eligibility. |
| P1 | DEG-PLAYBACK-001 | Shared playback policy and session concurrency. | PARTIAL / NOT CERTIFIED | PostgreSQL durable truth; Redis optional only after benchmark and ADR; no assumed eviction timing/DRM guarantee. |
| P1 | DEG-SIMULCAST-001 | Provider-neutral full-mirror/teaser relays and destination management. | NOT CERTIFIED | Official API eligibility, OAuth scopes, encrypted secrets, bounded retry/cutoff; no scraping. |
| P1 | DEG-VOD-001 | Recording, QC, VOD-ready, replay rights/expiry, clips and analytics. | NOT CERTIFIED | No publish before rights/QC/delivery; canonical entitlement and ledger. |
| P1 | DEG-PUSH-001 | Remote push registration, consent, server dispatch, rotation/revocation, retries and deep links. | PARTIAL / NOT CERTIFIED | Physical iOS/Android delivery; local scheduling is not remote push. |
| P1 | DEG-OTA-001 | DeGame-controlled Expo OTA governance and update service. | NOT DESIGNED | Follow ADR-020; signed manifests, compatibility, rollout, kill switch, rollback; no provider choice yet. |
| P1 | DEG-PARTNER-001 | Native Creator/Partner dashboard and management. | TODO / NOT CERTIFIED | Canonical Studio/Page/verification/referral/ledger contracts only. |
| P1 | DEG-RELEASE-MOBILE-001 | Android/iOS signing, IDs, builds, links, diagnostics, device/store readiness. | NOT CERTIFIED | Inspect current IDs before changes; physical device and store checks required. |

Work may run in parallel only where dependencies, database writes, financial state and verification fixtures are independent.


## Cross-product acceptance program — DEG-OBI-001

**DEG-OBI-001 — Obi viewer-to-creator-to-organisation E2E (scope reconciled; implementation not started).** Canonical scenario: [docs/product/OBI_END_TO_END_CREATOR_CASE_STUDY.md](../product/OBI_END_TO_END_CREATOR_CASE_STUDY.md). This is a parent acceptance spine, not a replacement for the ordered domain queue and not permission to skip dependencies. Current cursor remains the one in the latest Source-of-Truth Reconciliation: DEG-BASE-002, followed by the independent mobile-source audit and A2 migration-recovery evidence gate. Once prerequisites are dispositioned, execute existing queue items in dependency order and attach Obi scenario IDs to each slice. Do not duplicate existing capabilities or create a parallel identity, creator account, wallet, ledger, ticketing, subscription, gift, catalogue, media or provider system.

Obi coverage is complete only when every in-scope scenario has exact-source readback and applicable T1–T5 + PG evidence, including positive, denied, failure, timeout, retry, idempotency, recovery, financial reconciliation, rights/moderation and cross-device behavior. Music publishing and live shopping/physical product sales are out of scope; rights-managed music-library use is gated by exact-use clearance. Obi completion is not DeGame production certification.


## 2026-12-18 — Current-HEAD baseline evidence and independent CI cost-control slice

### DEG-BASE-002 — current source/control reconciliation

**Status: PARTIALLY COMPLETED / BLOCKED from closure.** Audited main at pre-reconciliation HEAD 574db11f830cb96ffaaa4f00428da54a381c6a99; current application-source SHA remains 1eef0750f441442b23ac9674a1ac00e72c546b3c. Compare confirms the 24 commits between that application SHA and the pre-audit docs baseline were governance/product documentation; the subsequent 574db11 commit changes only the migration replay workflow.

Current evidence:
- Git tree: 1,183 entries; 82 TanStack route files; Expo tree 169 files / 10 route files.
- Supabase source tree: only supabase/functions/admin-godmode/index.ts is tracked as a function entrypoint, while the connected project reports 51 ACTIVE deployed Edge Functions. This is a critical source/deployed parity gap; do not change or redeploy a deployed function until its source and shared dependencies are reconciled into the repository.
- Active migration directory: one file, 20261217135129_production_schema_baseline.sql; legacy archive: 278 SQL files. Connected migration ledger: 276 rows. Historical migration files and remote history remain immutable.
- Read-only direct PostgreSQL inventory on canonical project dxijsbbdtwtbwdaajiyn / PostgreSQL 17.6: 88 public tables, all 88 RLS-enabled, 10 FORCE RLS, 135 public policies, 113 public SECURITY DEFINER routines, 40 non-internal public triggers, 276 migration records; expected roles anon, authenticated, service_role, postgres present. This is inventory evidence, not a full policy/routine security audit.
- The latest baseline replay run 50327904289 successfully started local Supabase and replayed the active baseline, then failed database lint and SQL security tests. SQL test failures include wallet-ledger mutation, missing verified-super-admin fixture, client structural privileges on event_notification_outbox, missing platform base currency/branding seed, playback RPC grants, runtime Vault credential exposure, anonymous financial/table grants, missing FORCE RLS on test-environment table, and canonical public-origin fixture. Diagnose each against current source/schema before changing SQL or test expectations.
- Root .env is tracked and contains only six Supabase URL/project/publishable-key entries; no service-role/private/password/token key names were present in the read-only key-name audit. Do not print values; review tracked runtime-config hygiene separately.
- Current-source tree and connected DB counts disagree with historical snapshots; this update supersedes only the exact facts above. No production DB mutation was made.

**Unresolved baseline exit gates:** reconcile and restore the 50 deployed function sources absent from the current tree (including transitive shared files), audit actual provider/source parity, diagnose the local lint/security failures, complete current Expo/API/runtime audit, and run applicable independent T1–T5 + PG checks. Baseline is not closed.

### Independent bypass — DEG-CI-007

The migration replay workflow's push trigger previously ran on every main push, including documentation-only commits. This is independent of the missing deployed-function source recovery and baseline SQL-security diagnosis, so the founder-approved queue bypass rule permits this narrow cost-control change while DEG-BASE-002 remains open.

- Commit: 574db11f830cb96ffaaa4f00428da54a381c6a99
- Changed file: .github/workflows/migration-replay-reconciled.yml
- Added push path filters matching the existing pull-request scope: supabase/migrations/**, supabase/tests/**, supabase/config.toml, and the workflow itself.
- Exact-commit GitHub read-back matched the written content.
- One controlled push run was queued as 50329815619 for the workflow-file change itself. It is telemetry only; no runtime or DB acceptance is inferred.
- No OIDC workflow was removed; manual workflow_dispatch remains; concurrency/cancellation settings are unchanged.
- **Status: PARTIALLY IMPLEMENTED / UNVERIFIED** until the controlled run and subsequent docs-only push behavior are observed. Local YAML lint was unavailable in this execution environment; no product DB contract is affected by this workflow-only slice.

**Execution cursor remains DEG-BASE-002.** DEG-CI-007 is an explicitly documented independent bypass, not a declaration that the baseline is complete. Next eligible work after baseline disposition remains DEG-MOBILE-007, then DEG-DB-A2-001 under the immutable migration controls.


## 2026-12-18 — Deployed Edge Function source recovery and CI trigger-cost correction

### DEG-BASE-002 — source/deployed Edge Function parity recovered

**Status: SOURCE PARITY SUBTASK COMPLETE; BASELINE ITEM STILL IN PROGRESS / BLOCKED.** Current main snapshot before this control update: ff6f8972b89c3462f47f2967d6af31449dab0b76.

- Canonical Supabase project reports 51 ACTIVE Edge Functions. The previous Git tree had only one tracked function entrypoint. Restored the other 50 deployed entrypoints directly into supabase/functions on main, one file per commit, using the deployed function source returned by the connected canonical Supabase project.
- Restored 12 shared function files: ai-inference-adapter.ts, country-currency.ts, crypto.ts, database.types.ts, email-delivery-adapter.ts, json.ts, payment-checkout-adapter.ts, payment-refund-adapter.ts, payment-verification-adapter.ts, provider-health-adapter.ts, s3-compatible-storage-adapter.ts and supabase.ts. Existing cors.ts and creator-team-permissions.ts were preserved.
- Exact GitHub read-back matched the deployed source for every restored function/shared file. Current tree contains 51/51 deployed function entrypoints; no deployed function is missing from the repository.
- Relative-import closure was checked across all 51 deployed function packages against the current tree: zero missing relative imports.
- database.types.ts was generated read-only from the canonical live schema and compared byte-for-byte with src/integrations/supabase/types.ts; the generated output was identical (231,352 characters). No schema or data was changed.
- Basic private-key/service-role/password/token literal-pattern scan found no matches in the restored files. This is not a substitute for a complete secret scan.
- No function was deployed, updated, activated or invoked for a business transaction. This is source recovery only.
- Provider-agnostic review is not complete. domain-control/index.ts contains a Cloudflare-specific DNS-over-HTTPS endpoint (cloudflare-dns.com); this is a concrete vendor-coupling finding. Route DNS operations through the existing provider registry/capability adapter before claiming vendor neutrality. Other provider-specific payment/email/storage logic must remain inside their adapter files.
- Deno is not installed in the available local container and outbound GitHub/network access is unavailable, so no independent Deno typecheck, function serve, local Supabase function runtime or authenticated Edge Function T4/T5 test was run. Mark those checks BLOCKED/NOT TESTED, not PASS.

### DEG-CI-007 — Migration Replay path filtering

- Commit 574db11f830cb96ffaaa4f00428da54a381c6a99 adds push path filters for migrations, SQL tests, Supabase config and the workflow itself; manual dispatch and remote-DB refusal remain.
- Run 50329815619 was the one controlled workflow-file push. Baseline replay passed; DB lint and SQL security suite failed with the already-recorded current-schema/fixture assertions. This is not a path-filter failure.
- Subsequent documentation-only commits did not launch Migration Replay Reconciled. The path-filter behavior is verified for workflow-file and docs-only events; positive migration/test/config event behavior has not been separately exercised because no migration/test/config change is authorized.
- Status: PATH FILTER VERIFIED; DATABASE GATE STILL FAILING; DEG-CI-007 is not a green database certification.

### DEG-CI-008 — TanStack preflight path-filter correction

- The TanStack dependency preflight previously ran for every push under supabase/functions/** and supabase/config.toml. During restoration, 62 preflight runs were observed: 8 completed successfully and 54 were cancelled by the existing concurrency behavior. This caused unnecessary frontend build/Playwright work on backend-function-only commits.
- Commit ff6f8972b89c3462f47f2967d6af31449dab0b76 removes those two irrelevant paths while preserving frontend/package/route/test/workflow paths and workflow_dispatch. Concurrency settings are unchanged; no workflow or OIDC system was removed.
- Controlled run 50332935083 passed the complete lockfile sync, npm ci, TanStack production build, TypeScript, Nitro SSR/PWA smoke and Playwright workflow. Playwright result: 1 passed, 4 skipped; authenticated role coverage remains unverified.
- The preceding successful run 50332176219 had the same result. The GitHub Actions bot lockfile sync commit b68e90aeac6129ae2aa99bb69aae67cbb6363e39 is preserved; it updated package-lock.json only. No manual lockfile overwrite was made.
- Exact-commit workflow read-back passed. The workflow-file change itself correctly launched one controlled run. Future backend-function-only non-trigger behavior is implied by the path list but has not been tested by another function commit.
- Status: FRONTEND PREFLIGHT VERIFIED; AUTHENTICATED E2E PARTIAL; PATH-FILTER COST CORRECTION IMPLEMENTED.

### Remaining baseline blockers and execution cursor

DEG-BASE-002 remains the current cursor. Source parity is no longer the blocker. Remaining closure work: diagnose and resolve the baseline DB lint findings and SQL security test failures without weakening assertions; complete current Expo/API source and supported-runtime audit; audit every restored function's provider/secret/security boundaries; remove the Cloudflare hardcode through the existing provider abstraction; and obtain Deno/function runtime and authenticated T4/T5 evidence. No production DDL, db push, migration repair/history mutation, production reset, function deployment, provider activation or customer/financial mutation is authorized.

DEG-TANSTACK-001 remains IN PROGRESS: frontend build/typecheck/SSR/PWA smoke pass, but 4 authenticated navigation tests are skipped. Do not claim the frontend runtime slice fully accepted until role E2E and ADR-017 evidence pass.

## 2026-12-19 — Founder-confirmed 17-screen + Obi E2E programme

**Programme:** `DEG-17-OBI-001` — implement and verify all 17 reference screens as responsive, connected DeGame experiences, composed with Obi's 22-step cross-product acceptance journey. **Status: TARGET ACCEPTED / BLOCKED BY ORDERED DEPENDENCIES.** Current cursor remains `DEG-BASE-002`.

**Dependency chain:** resolve/disposition `DEG-BASE-002` under ADR-017 → complete ordered `DEG-MOBILE-007` audit → complete required `DEG-DB-A2-001` safety gate → begin eligible programme slices. Reconcile with the latest source-of-truth overlay before execution; do not bypass or silently reorder gates.

**Programme workstreams (not permission to batch unrelated changes):**
- `DEG-17-OBI-001A`: discovery, event detail, Creator/Page storefronts.
- `DEG-17-OBI-001B`: checkout, seats/reservations, canonical pass, wallet/library, memberships.
- `DEG-17-OBI-001C`: live room, protected playback, community and recovery.
- `DEG-17-OBI-001D`: film/series and event creation, rights/QC/publishing.
- `DEG-17-OBI-001E`: broadcast setup, Studio control room, ingest/moderation/destination health.
- `DEG-17-OBI-001F`: Creator/organisation dashboards, Page/team/permissions.
- `DEG-17-OBI-001G`: earnings/wallet, Admin Mission Control, verification/moderation/platform operations.
- `DEG-17-OBI-001H`: 22-step Obi cross-surface E2E closure, web/PWA/native continuity and independent negative/security/accessibility coverage.

Split each workstream into small eligible slices and single-file commits per Master Prompt. Acceptance requires visual reference fidelity desktop/mobile, real canonical data/actions, persistence/read-back, server authorization/audit, truthful failure/recovery states, accessibility and ADR-017 T1–T5 + PG. M06/M07 remain one implementation. Design uses dark charcoal, configured `brand.primary`, red LIVE/critical and restrained gold premium. This programme is not today's next eligible slice.

## 2026-12-19 — Founder-approved independent bypass for DEG-17-OBI-001

**Status change:** `DEG-17-OBI-001` is no longer blocked from starting by `DEG-BASE-002`. It may run in parallel, starting with `DEG-17-OBI-001A` (discovery, event detail, Creator/Page storefronts), because the screens are independent of the database security work.

**Condition:** no screen or Obi step counts as certified until the DB/security gate (`DEG-BASE-002`) closes. Slices remain small, single-file commits with ADR-017 evidence.

**Parallel cursors:** (a) `DEG-BASE-002` — remaining SQL security test fixtures and permission gaps; (b) `DEG-17-OBI-001A` — READY.

## 2026-12-19 — DEG-DB-A2-001 replay hardening cursor update

- `DEG-DB-A2-001` remains **IN PROGRESS / BLOCKED from acceptance**. Production privilege reconciliation has been read back; the local replay still needs lint and SQL security test resolution.
- Local-only Storage metadata alignment was added to `.github/workflows/migration-replay-reconciled.yml` (commit `b452dc477177684684d9dee9528d27a46d79131b`). It runs after local reset and does not mutate production.
- Forward-only JSONB scalar extraction correction added as `supabase/migrations/20261219090000_fix_release_domain_jsonb_origin_extraction.sql` (commit `f7a46152c28d254d83a2a23f9cc3bf249fe9cd4a`). Not applied to production.
- Replay run `50471505431` is pending/in progress; do not treat GitHub workflow state as independent ADR-017 acceptance evidence.
- Canonical DB read-back confirms current production privilege contract for wallet ledgers, Studio account safe projection and playback authorization. Replay tests that require nonexistent `platform_test_environments` or `runtime_vault_credentials` must be corrected to canonical feature availability; no placeholder schema or fabricated identities.
- Next: finish current replay run; fix remaining production-vs-baseline privilege mismatches using additive local replay migrations; revise environment-dependent SQL tests to skip only when the real actor/configuration/feature is absent, with explicit NOTICE while retaining schema/grant checks. Then run the required ordered mobile source audit (`DEG-MOBILE-007`) and A2 migration safety evidence refresh. `DEG-17-OBI-001A` is an explicitly founder-approved independent programme bypass, but no screen is certified until the database/security gate closes.

### 2026-12-19 — Parallel 17-screen / Obi execution cursor

- Founder-approved independent bypass remains active for `DEG-17-OBI-001A`; the baseline DB/security gate is still open and no screen/Obi step is certifiable until it closes.
- First source slice committed: `a2cebfe4f98eda795c3c41822fc7b5026a6ae46f` (`src/pages/Cinema.tsx`) scopes the Live Now & Events filter to the event rows rather than also showing the general film/series catalogue. Exact source read-back is complete; browser/build/authenticated T2/T4/T5 remain unrun.
- Next eligible A-workstream work is event-detail reconciliation using the real `public_screenings_catalog` / `public_content_catalog` contracts. Creator/Page storefront implementation remains blocked pending a verified canonical public ownership/publication contract; production `channels` alone is not sufficient. No new tables, fake profiles or guessed public routes.


### 2026-12-19 — DEG-17-OBI-001A event-timezone sub-slice

- Implemented `60c6195904452a75e27f5b53a6bbcb5a560960c4` in `src/pages/MovieLanding.tsx`: event detail displays scheduled date/time using the canonical `public_screenings_catalog.event_timezone` field. Live PG confirmed the field; no database mutation.
- Exact-commit source read-back PASS. Local static/build, timezone tests, browser/authenticated T4 and runtime T5 were not run; screen 2 remains PARTIAL/uncertified under ADR-017.
- The founder-approved 17-screen independent bypass remains active, but the baseline DB/security gate and current primary cursor `DEG-BASE-002` remain open. Next eligible work remains event-detail refinement that can reuse deployed contracts; Creator/Page public storefronts remain blocked by the missing canonical Page ownership/publication contract.


### 2026-12-19 — DEG-DB-A2-001 replay follow-up

- Latest observed local replay `50471505431`: baseline replay PASS; Storage alignment FAILED due malformed `DO $$` SQL reaching psql as `DO $`; DB lint FAILED; SQL security suite FAILED. The workflow alignment step was corrected in `dd5bb4009cea77ed4ddcca3f677d0cea9ce4eab5` to remove the procedural block and use a direct relation read plus local-only idempotent column additions. No rerun triggered.
- New P0 finding: canonical live `refund_personal_wallet_ticket(uuid,text)` contains `ON CONFLICT(idempotency_key)` while the actual `personal_wallet_ledger` unique index is `(user_id,idempotency_key)`. This makes the function's refund insert conflict target invalid. A forward-only function-definition migration is required; live production mutation requires explicit approval. No production change made. Stop at this approval gate.
- Other failing SQL tests are queued for evidence-based per-contract reconciliation: never create fake superadmins, pretend runtime settings, nonexistent Vault/test-environment tables, or change canonical production contracts to satisfy stale tests.
- **Current cursor:** `DEG-DB-A2-001` remains IN_PROGRESS / BLOCKED. Next: obtain approval for the production refund-function correction, then prepare/rehearse the forward-only fix on the disposable local baseline and continue individual SQL test reconciliation. `DEG-MOBILE-007` remains downstream and is not started. `DEG-17-OBI-001A` event-timezone slice remains PARTIALLY_IMPLEMENTED / UNVERIFIED (T2/T4/T5 outstanding).


## 2026-12-19 — ADR-021 live-first execution override

ADR-021 is accepted and supersedes conflicting historical workflow notes: no isolated/disposable DB is to be used as the normal development, migration replay or verification target; the canonical live DeGame DB and GitHub `main` are reconciled together. Each DB-affecting slice must carry its forward-only migration, apply it to the canonical live DB in the same slice, and immediately verify the live schema/ledger/security contracts. No real customer/financial/identity records may be mutated for fixtures; destructive operations still require specific approval.

**Execution cursor:** keep DEG-BASE-002 and DEG-DB-A2-001 open as parallel reconciliation work, but do not let them block independent 17-screen/Obi work. Continue `DEG-17-OBI-001A` now from the existing canonical public catalogue/event contracts, then proceed to other independent screen slices and map them to Obi steps. Creator/Page storefronts remain specifically blocked until a safe canonical Page ownership/publication contract is defined. A screen is not certified until ADR-017 T1–T5 + PG evidence is complete.

## 2026-12-19 — DEG-17-OBI-001B execution disposition

- **Scope:** Screen 2 Event/Premiere Details; Obi viewer discovery journey. Extract the event-timezone formatter into a shared pure utility and add focused coverage for configured IANA timezone, invalid-zone fallback and malformed timestamps.
- **Status:** PARTIALLY_IMPLEMENTED / UNVERIFIED. Source and test files are committed and read back; the Playwright tests have not been executed in this connector environment.
- **Commits:** `817e4222ecae96900f40cb6ee38b94b3601b62fc` (shared formatter), `78556eed090699aef62bc7ae7c3be2ecb210733b` (MovieLanding integration), `42f234d0c7bf44a3f123afe8ac0cad1a586a637c` (focused tests).
- **T1:** PASS — exact main-branch file read-backs match the committed blobs.
- **T2:** NOT TESTED — no local npm/Playwright execution available through the connected GitHub interface; no CI run is treated as acceptance.
- **T3/PG:** PASS for read-only contract presence — canonical PostgreSQL 17.6 reports 283 migration records, `public_screenings_catalog.event_timezone` exists, and five published/upcoming screenings are visible. No database change was needed.
- **T4:** NOT TESTED — new test cases are committed but not executed; no browser journey run.
- **T5:** NOT TESTED — no app/browser runtime execution.
- **Next action:** Run `npx playwright test tests/e2e/event-timezone.spec.ts`, then the applicable lint/typecheck/build and event-detail browser checks in the supported local environment. Keep Screen 2 and Obi journey uncertified until T1–T5/PG are evidenced.
- **Independent work:** DEG-BASE-002 and DEG-DB-A2-001 remain separate. Page storefront remains gated by canonical Page ownership/publication contracts; do not fabricate a public Page route.

## 2026-12-19 — DEG-17-OBI-001C Home semantic surface tokens

- Screen 1 Home/discovery: replaced the Home live-rail and cinematic hero's literal charcoal/black background utility values with the existing semantic `background` and `card` surface tokens. Catalogue-supplied artwork remains the only hero image source; the gradient remains the fallback.
- Source commit: `dfeba5547dee4297f2ccab5efe8253507c6d4c84`; exact read-back blob: `38cbc9ce0d9f3ed6b6632364cb026a185e249d3f`.
- T1 exact main-branch read-back PASS. T2 NOT TESTED (no local lint/typecheck/build execution); T3/PG NOT APPLICABLE (no DB contract changed); T4 NOT TESTED; T5 NOT TESTED.
- Disposition: PARTIALLY_IMPLEMENTED / UNVERIFIED. No visual parity or runtime acceptance is claimed.

## 2026-12-19 — DEG-17-OBI-001D event comment locale correction

- Screen 2 event-detail comment timestamps now use the viewer's runtime locale rather than a hardcoded `en-US` locale.
- Source commit: `bc07cc9d3d1bb8d7aae0b252241e756d72b04fe7`; exact read-back blob: `61428ebf1b1ed56152a5c4c74577ae394b038a6f`.
- T1 exact main-branch read-back PASS. T2 NOT TESTED; T3/PG NOT APPLICABLE (presentation-only); T4/T5 NOT TESTED. No database or provider changes.
- Disposition: PARTIALLY_IMPLEMENTED / UNVERIFIED; verify locale rendering in browser/runtime as part of Screen 2 acceptance.

## 2026-12-19 — Batch continuation: DEG-17-OBI-003A–003E and DEG-17-OBI-004A–004C

**Execution cursor:** Screen 3 checkout and Screen 4 live viewing room; eight source slices implemented on `main`. All eight remain PARTIALLY_IMPLEMENTED / UNVERIFIED pending ADR-017 local/static, functional and runtime execution.

### Screen 3 — Checkout / ticket purchase

- `DEG-17-OBI-003A` — `src/pages/BuyTicket.tsx`: distinguish payment-method loading, genuine no-provider-available state and service/schema/network failure. Added retry and safe catch/finally handling. Commit `9d0e5ace814055108e94839f8f91e1ecb920e7f2`; blob `07b2498efeb0e3ee22d2610d02b03746021d25b0`.
- `DEG-17-OBI-003B` — same file: explicit wallet-balance loading/error state, retry and disabled wallet payment until the live balance is confirmed; normalize returned currency comparison. Commit `3ae5ddb794378e86523c8aa2ef4deeb348e94996`; blob `aeb92f83ec2181ef4ab2daa056004e0643d34a44`.
- `DEG-17-OBI-003C` — same file: accessible payment method group and pressed-state announcements for wallet and external payment choices. Commit `902fddf89e3ce05f3857546794ad2bec00718272`; blob `66d0519e8505f30d70c59e7d9b90490628978c02`.
- `DEG-17-OBI-003D` — same file: use the existing Zod email schema to gate the email-to-payment transition; add required/autocomplete/invalid semantics and inline error. Commit `6c2db424a0b413f65b52fbcc12727c47c0a90fcd`; blob `fa9ad58c6d1fd18c97cdeee567b476920a1ec5b2`.
- `DEG-17-OBI-003E` — same file: receipt now displays the server-confirmed charge amount/currency rather than reusing the pre-checkout estimate, and email-delivery copy no longer incorrectly claims a missing configuration when delivery is simply unconfirmed. Commit `45f6c9056456dac0d3361b263f42c80f22d83fb1`; blob `2376fca43060b7b98b93f0172694edebdf64610e`.

### Screen 4 — Live viewing room / community

- `DEG-17-OBI-004A` — `src/pages/LiveWatch.tsx`: clear prior stream summary/community ownership state immediately when the route stream changes; destroy fatal HLS player instance and clear its ref before presenting the retry state. Commit `c8dd656194f85f35fc1b12fd950e27049bf803fd`; blob `54b22b4a1beae3f4f1829972573db17ca6755482`.
- `DEG-17-OBI-004B` — `src/components/events/LiveCommunityPanel.tsx`: stop exposing raw database/network error text in the viewer UI; log technical details and show a safe retryable community error. Commit `672faad96daa13806a1d65ffb27725d5e632c643`; blob `47d212814156f9a2bf1cced8577c62dfee497355`.
- `DEG-17-OBI-004C` — same file: seat map controls now announce seat label and reserved/available/active-ticket-required state to assistive technology. Commit `a12915cc3fce5bd98cf2457715c636cb0afdd210`; blob `d1435536531950fbb27f0298ae88280083fcf267`.

### Verification and live contracts

- **T1:** PASS for exact source read-back at each commit/blob listed above.
- **T2:** NOT TESTED — no local npm/lint/typecheck/build execution available through the connected GitHub interface. No CI run treated as acceptance.
- **T3/PG:** READ-ONLY PASS for existing live checkout/community contracts. PostgreSQL 17.6; migration ledger 283. Confirmed existing `screening_tickets`, `tickets`, `guest_payment_orders`, `live_payment_orders`, `screening_seats`, `screening_seat_reservations`; existing `reserve_screening_seat` function; active reservation uniqueness on `(screening_id,seat_id)` for held/confirmed; authenticated SELECT policy limited to owner or host; authenticated table privilege is SELECT only. No DDL, data writes or migration required by these source-only increments.
- **T4:** NOT TESTED — focused checkout/live-community functional and authorization workflows not run.
- **T5:** NOT TESTED — no browser/device runtime execution.
- **Database/migration:** none applied or required for these eight presentation/client-state changes.
- **Open Screen 3 contract:** seat selection/hold is not yet wired into checkout. Live `reserve_screening_seat` requires authenticated `auth.uid()` and exactly one verified ticket/pending-order binding. Do not create a guessed guest flow or claim a hold. Trace the existing pending-order/auth path before adding checkout seat selection. Preserve the server's atomic uniqueness contract.
- **No screen/Obi step certified.** Screens 1–4 remain partial until full T1–T5 + PG evidence. Creator/Page storefronts remain gated by canonical Page ownership/publication contract.



### 2026-12-19 — DEG-17-OBI-002A event-route state isolation

- Screen 2 / Event Details: `src/pages/MovieLanding.tsx` now clears prior event comments, draft comment input and notification-subscription success state whenever the route slug changes. This prevents content from the previous event being shown while the next event loads.
- Source commit `3f081455097770d0b47a97daba4392630e0b295a`; exact read-back blob `93607a249e5c826e3329bf483484fb8ac8005e5f` (PASS).
- T2 static/build and T4 route-transition test NOT TESTED; T3/PG NOT APPLICABLE (presentation state only); T5 runtime NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.
- Next: run local static/build and a browser test that switches between two event slugs and asserts comments/notification state do not leak. Do not certify Screen 2 until ADR-017 T1–T5 + PG evidence is complete.


### 2026-12-19 — DEG-17-OBI-002B premiere notification submission

- Screen 2 `MovieLanding`: validate the notification email with the existing Zod dependency (trimmed valid email, max 255), expose a submitting state, prevent duplicate concurrent submits, preserve unique-conflict handling as already subscribed, and provide a retryable failure message. The input now has accessible name, email autocomplete, required and max-length semantics.
- Source commit `af0ae2665b09fdcbd165b832c3af4a4fa646f77a`; exact read-back blob `7540d135d0f7927814226c1346a287174e9c6ee4` PASS.
- Canonical live PG read-only inspection confirmed `screening_notifications` has `(screening_id,email)` unique index, `id/screening_id/email/created_at` schema, and anon/authenticated INSERT policy. No DDL/data mutation. This change keeps the existing table; it does not consolidate it with the separately existing `event_waitlist` table.
- T1 PASS; T2 NOT TESTED (no local static/test/build toolchain run); T3/PG READ-ONLY PASS for affected table contract; T4 NOT TESTED (no real submit/duplicate/failure browser test); T5 NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.
- Next: focused tests for valid/invalid/trimmed/overlength email, duplicate response and concurrent submission; browser verification. Do not merge the separate waitlist and screening_notifications stores without a reviewed data/ownership migration plan.


### 2026-12-19 — DEG-17-OBI-002C comment loading truth and retry

- Screen 2 `MovieLanding`: distinguish a failed comments query from a genuinely empty comments list; show a safe retry action rather than falsely telling viewers there are no comments.
- Source commit `31ad14a4a0a3165c4d657d2057876745e626c58c`; exact current blob read-back `cfe9057b9544c8697abaae227ee72e43e55a7a6a` PASS.
- Canonical live PG read-only inspection: `screening_comments` has RLS SELECT policy for public/authorized visibility, but `has_table_privilege` reports SELECT=false for both anon and authenticated; INSERT=true for both. This means comments cannot currently be read by those client roles despite the policy. Grant correction is a production privilege change and is NOT performed without explicit approval. The UI now reports a retryable unavailable state instead of a false empty state. No DB mutation.
- T1 PASS; T2 NOT TESTED; T3/PG read-only PASS with privilege gap found; T4/T5 NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED; comment read access remains BLOCKED on approval for least-privilege grant reconciliation.


### 2026-12-19 — DEG-17-OBI-002D comment form accessibility

- Added explicit accessible names, required semantics and nickname autocomplete to the event comment nickname and message fields in `src/pages/MovieLanding.tsx`; existing client length limits remain unchanged.
- Commit `2db53fabefcfa8968ef56aa991eaaba56e38d287`; exact read-back blob `12b32a13fce8f718f883dec91d090ca60559cb9f` PASS.
- No database/API/provider change. T1 PASS; T2/T4/T5 NOT TESTED; PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending accessibility and browser tests. Existing comments SELECT privilege gap remains separately approval-gated.


### 2026-12-19 — DEG-17-OBI-002E semantic event schedule

- Wrapped the configured-timezone event schedule in a semantic `<time dateTime>` element in `src/pages/MovieLanding.tsx`, retaining the existing localized formatter and invalid-date fallback.
- Commit `749706251f83afabdf0f4e97efd50b2bb0002986`; exact read-back blob `c461c900f6aae3132ddda1bba160743229997f32` PASS.
- No DB/API/provider change. T1 PASS; T2/T4/T5 NOT TESTED; PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending accessibility/browser checks.


### 2026-12-19 — DEG-17-OBI-002F truthful cancellation/refund copy

- `src/components/cinema/LifecycleBanner.tsx` no longer asserts that every ticket holder has already been refunded solely because the event lifecycle is cancelled. It now directs ticket holders to check their order for the latest refund status.
- Commit `1d27cbf5a5902e69e252f59bbde8c27965f3c09f`; exact read-back blob `9d6f5c4f901b7708412fcde7aeb3b1bc2debe23d` PASS.
- No DB/payment/ledger/API mutation. T1 PASS; T2/T4/T5 NOT TESTED; PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending cancelled-event/refund-state browser review.


### 2026-12-19 — DEG-17-OBI-002G event waitlist route isolation

- `LifecycleBanner` now resets email/joined/submitting state when `screeningId` changes and uses a request-sequence guard so an in-flight join from the previous event cannot mark the newly displayed event as joined.
- Commit `c59f021ac2f0e26e7bf0bea3ec0cf10f184918cf`; exact read-back blob `e6ee71a35b673e816719b831a957ea7eefd0c4ec` PASS.
- Existing `event_waitlist` unique `(screening_id,email)` and anon/authenticated INSERT policy were confirmed read-only earlier; no DB mutation. T1 PASS; T2/T4/T5 NOT TESTED; T3/PG contract inspection PASS. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-002H event media URL validation

- `MovieLanding` now accepts only absolute HTTPS URLs for event poster, banner, trailer and cast imagery; invalid, malformed or non-HTTPS values resolve to an empty image source, while gallery URLs are filtered through the same rule. This prevents unsafe schemes from reaching CSS image or iframe sources and keeps URL handling provider-neutral.
- Commit `1753363317b16563bd9b2008b731599fb0f27e00`; exact read-back blob `9a35974bd7db157a2432e8ff45d10f266c2c1a3b` PASS.
- No database/API/provider contract changed. T1 PASS; T2/T4/T5 NOT TESTED; PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED; add focused URL allow/deny tests and validate legitimate media URLs in browser before acceptance.


### 2026-12-19 — DEG-17-OBI-002I event notification request isolation

- `MovieLanding` now invalidates in-flight notification submissions on event route change, clears submitting/confirmation state and closes a trailer dialog when the event changes. A stale response from the prior event can no longer confirm subscription for the newly displayed event.
- Commit `fd15989f314e26891947707d97b0761fae24b58f`; exact read-back blob `b3a1f75501cf3c6c6a75ccd28c92aa1b13a54558` PASS.
- Existing `screening_notifications` unique `(screening_id,email)` contract previously read-only confirmed; no DB change. T1 PASS; T2/T4/T5 NOT TESTED; T3/PG contract inspection PASS. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-001E Home premiere event-timezone parity

- Added `formatScreeningTime` to the shared event date utility and covered configured IANA timezone, invalid-zone fallback and malformed timestamp behavior in `tests/e2e/event-timezone.spec.ts`. Home (`src/pages/Index.tsx`) now selects `public_screenings_catalog.event_timezone` and formats premiere times in the event's configured timezone rather than the viewer's local timezone.
- Commits: utility `061f82e964531c2308ed57d52f2d6b1d6db26dae` (blob `0cd407fe3684c9fd82e9f469fb2249451d501f23`); tests `a81aeabf1dc08f0781c21f6754b94ab387c7c27e` then locale-portability refinement `92694a77dba4a80dad36b640c120b0924979b7fc` (final blob `11144acab019a6e8c96066984915ec2151247e90`); Home integration `d4fc2f66ddc51db354644296a1616073e1e6c782` (blob `56978ac972833b1f29b88238d7446d834bdc4990`). Exact final read-back PASS for all three files.
- Canonical live PG read-only check confirms `public_screenings_catalog.event_timezone` is text; no schema/data mutation. T1 PASS; T2 NOT TESTED (Playwright/static/build not executed); T3/PG read-only field presence PASS; T4/T5 NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-001F Home lifecycle filtering

- Home's upcoming rails now include only records whose authoritative lifecycle is `upcoming` when lifecycle is present, plus the existing future-date requirement. Live, replay, archived, cancelled and other non-upcoming lifecycle records are no longer misrepresented as upcoming.
- Commit `b56e5b4f029b9cae4f2083d923a6691a171603a9`; exact read-back blob `10177da15edcb0d2de24e084bef402ac19f1bbec` PASS.
- Canonical live catalogue lifecycle read-only inspection previously showed five published/upcoming rows; no DB mutation. T1 PASS; T2/T4/T5 NOT TESTED; T3/PG read-only contract evidence PASS. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


## 2026-12-19 — DEG-17-OBI-002J content-screening timezone parity

- Screen 2 `ContentLanding` now selects `public_screenings_catalog.event_timezone` and formats screening dates through the shared timezone-aware formatter, with semantic `<time dateTime>` markup and a safe malformed-date fallback.
- Source commit `3a0b233ef87c94b2971c8d5bd82d9f3b130d1791`; blob `25437447ed6fc9a67623e1c82efeeac4ae490059`; exact T1 read-back PASS. Live PG read-only confirms the selected fields/types; no DB change.
- T2/T4/T5 NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED. Continue Screen 2 refinement only with existing canonical public catalogue contracts; do not claim runtime acceptance.


### 2026-12-19 — DEG-17-OBI-002K content media URL boundary

- Screen 2 `ContentLanding` now accepts poster and trailer sources only when they parse as absolute HTTPS URLs. Invalid, malformed and non-HTTPS values are suppressed; an unavailable poster uses the existing neutral artwork fallback and an invalid trailer is not linked.
- Commit `fd67b6e4767cf7371e7c4125f389e13e5bc21ce8`; exact blob `7d2dae543e7a0a8f1a80f75afb000f5cdc28e8ec`; T1 exact read-back PASS.
- No database/API/provider/migration change. T2 NOT TESTED (local static/test/build unavailable); T3/PG NOT APPLICABLE; T4/T5 NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED; add allow/deny URL tests and browser validation before acceptance.


### 2026-12-19 — DEG-17-OBI-008A creator submission failure recovery

- Screen 8/Studio Create: `src/pages/studio/StudioSubmit.tsx` now guards against a second submit while one is already in flight and catches rejected transport/runtime promises across the asynchronous submission path. The handler always clears its submitting state in `finally`; an ambiguous outcome tells the creator to check My Content before retrying, avoiding a false success or an unsafe duplicate retry assumption.
- Commit `43058cf898df50f9df5f1f45110cdb58933329ea`; exact blob `1b13453fce4a377812444800245a2c2dadd06302`; T1 exact read-back PASS.
- No database/API contract/migration change; existing RPC and rights-recording flow preserved. T2 NOT TESTED (local lint/typecheck/tests/build unavailable); T3/PG NOT APPLICABLE; T4 NOT TESTED (network rejection, duplicate click and ambiguous commit scenarios not executed); T5 NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.
- Separate publishing-safety issue remains open: the current screening-creation path can publish before live pricing configuration is confirmed. Do not claim the full publish transaction is safe; reconcile this against the canonical RPC/function contract before changing it.


### 2026-12-19 — DEG-17-OBI-008B Studio title-field accessibility

- Screen 8 `StudioSubmit`: the film/event title label is now programmatically associated with its input; invalid state is exposed through `aria-invalid`, and the field references its inline error message through `aria-describedby` with an alert role.
- Commit `53beb8a8ed14fdd2bc2d6e7e995b80d326aacd66`; exact blob `b3741632859142ba374bef594fe55ead73759d0d`; T1 exact read-back PASS.
- No DB/API/provider/migration change. T2/T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending accessibility and browser execution.


### 2026-12-19 — DEG-17-OBI-008C Studio rights declaration accessibility

- Screen 8 `StudioSubmit`: associated labels and stable control IDs were added for distribution-rights scope, ownership type, rights holder, exclusivity, territories and prior-screening details. The required scope selector now exposes `aria-required`. No rights semantics or submission payload changed.
- Commit `cbb330284b9ded8b2bb5617570ac934f5e164540`; exact blob `d3b6f5a01f24c35ab1d518eb47f350aa8da98853`; T1 exact read-back PASS.
- No DB/API/provider/migration change. T2/T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending axe and keyboard/screen-reader execution.


### 2026-12-19 — DEG-17-OBI-008D Studio creation progress semantics

- Screen 8 `StudioSubmit`: the two-step Project/Assets indicator is now exposed as a labelled creation-progress group, and the active step carries `aria-current="step"`. No workflow state or navigation behavior changed.
- Commit `773fa5712af57876fd74ed88abdb128cf73f1d15`; exact blob `857e84799ec3c4925031a87c3d27c64c3762fcb3`; T1 exact read-back PASS.
- No DB/API/provider/migration change. T2/T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending accessibility/runtime execution.


### 2026-12-19 — DEG-17-OBI-008E creator identity gate failure semantics

- Screen 8 `StudioSubmit`: a rejected/failed profile lookup is now distinguished from a successful lookup showing an unverified identity. Lookup failure logs a technical diagnostic and tells the creator that verification could not be checked; an actual non-verified status retains the existing approval-required message. Both paths fail closed before content creation.
- Commit `446856b3582909b352df25989be6051df7e8ca4c`; exact blob `713516eb6b9ada9465d38d328540e6530483b9e5`; T1 exact read-back PASS.
- Canonical PostgreSQL 17.6 read-only check confirmed `profiles.kyc_status` exists as `text` and authenticated SELECT table privilege is present. No DB mutation. This did not test row-level behavior or real identity states.
- T2 NOT TESTED; T3/PG READ-ONLY schema/privilege check PASS; T4 NOT TESTED (query failure vs unverified-state paths not executed); T5 NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-009A Studio event schedule/pricing accessibility

- Screen 9 / Studio event creation: event date, start time, admission price, replay price and replay-access-hours controls now have associated labels and stable IDs. The admission-model choice group is labelled by its visible heading; admission-price validation exposes invalid semantics and an associated alert.
- Commit `a46ddd4f9d1fb6c2c223187437abe7bc8ab6ea9d`; exact blob `ed3bda2e7bf30928f11692ac502d0b5dd4351139`; T1 exact read-back PASS.
- No DB/API/provider/migration change. T2/T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending keyboard/axe/browser verification.


### 2026-12-19 — DEG-17-OBI-010A live encoder provisioning failure recovery

- Screen 10 / Studio Live setup: rejected network/runtime promises from the existing `media-provider-control` provisioning call are now caught, logged with a stable diagnostic, and surfaced as an ambiguous provisioning state. Creators are told to refresh event status before retrying; the existing persisted idempotency key and provider capability boundary are preserved. Success copy no longer names a specific provider.
- Commit `27300d6906dd972afc0d4b7303f1ae0263e81691`; exact blob `07fee0c9288cbd8aaed9c2f9601f318488f94ea3`; T1 exact read-back PASS.
- No DB/API/provider activation/migration change. T2/T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED; real provider, timeout, idempotent retry and device/encoder tests remain open.


### 2026-12-19 — DEG-17-OBI-010B stale encoder request isolation

- Screen 10 / Studio Live setup: encoder provisioning now uses a monotonically increasing request sequence. Results from an earlier event are ignored after the creator starts a new production; stale completion cannot overwrite the new event's encoder grant or clear the newer request's loading state. Starting a new production invalidates any prior provisioning request. A duplicate provisioning attempt is rejected while the current request is active.
- Commit `ee129150ef5e8648e046367abdb97331879f917d`; exact blob `676490646e79b2744605b49f8fef29bcabf2ace3`; T1 exact read-back PASS.
- No DB/API/provider/migration change. T2/T4/T5 NOT TESTED; T3/PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending race-condition and runtime tests.


### 2026-12-19 — DEG-17-OBI-011A Studio control-room lifecycle polling

- Screen 11 / `/studio/live/manage`: the existing provider-confirmed lifecycle poll now prevents overlapping `get_my_live_stream_lifecycle` RPC requests. A slow response can no longer accumulate concurrent five-second poll requests; the next poll proceeds after the active request settles. The existing effect cleanup still prevents state updates after event change/unmount, and loading state is cleared in the request finalizer.
- Commit `5d2e373e08ab345c326627f42d44b9d176e95446`; exact blob `8c1977f232400c338648f3f70666802c5d129177`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change; existing lifecycle RPC and provider-authoritative status remain unchanged. T2 lint/typecheck/tests/build NOT TESTED (no local execution interface in this connected GitHub session); T3/PG NOT APPLICABLE; T4 overlapping/slow-RPC behavior NOT TESTED; T5 browser/runtime NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED. Next verification: deterministic delayed-RPC test proving one in-flight request, follow-up poll after settlement, and no post-cleanup state update.


### 2026-12-19 — DEG-17-OBI-011B accessible broadcast lifecycle announcements

- Screen 11 / `/studio/live/manage`: the provider-confirmed broadcast lifecycle badge is now exposed as a polite, atomic status region with an accessible name. State changes such as encoder connected/disconnected, live, ending and replay processing can be announced without forcing focus movement. No lifecycle state is inferred or changed.
- Commit `f324b66e89b6c7bd3ff895384ea4f4a01e705329`; exact blob `4f46a29f0b5bbb3e3b019b8d26d0f1f9197af2d0`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change. T2 NOT TESTED; T3/PG NOT APPLICABLE; T4 screen-reader announcement behavior NOT TESTED; T5 browser/runtime NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending axe and assistive-technology validation.


### 2026-12-19 — DEG-17-OBI-011C Studio control-room action failure recovery

- Screen 11 / `/studio/live/manage`: rejected transport/runtime promises from live pricing save and provider stream-termination requests are now caught and logged with stable diagnostics. Pricing failure is explicitly ambiguous and asks the creator to refresh event details before retrying; stream-end failure retains the existing encoder grant/state and asks the creator to refresh provider status before retrying. No optimistic price, ended lifecycle or replay draft is fabricated.
- Commit `d14f6cc4a202db3232ed169c46acb9b8f394b067`; exact blob `1a7e04f4f2c447ab73fd02198f0be05cb705faf6`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration contract change. T2 NOT TESTED; T3/PG NOT APPLICABLE; T4 rejected/ambiguous transport paths NOT TESTED; T5 browser/runtime NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending mocked network rejection and live non-destructive status refresh tests.


### 2026-12-19 — DEG-17-OBI-011D control-room event selector accessibility

- Screen 11 / `/studio/live/manage`: the Creator event selector now has a stable trigger ID associated with its visible label, improving keyboard/screen-reader identification without changing event selection or permission behavior.
- Commit `175eb604e262d8f068cde85fc48ee8c8591712e5`; exact blob `42e5c21e8d6fdfe2740cd14fab4c455a1cb24435`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change. T2 NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 accessibility/runtime NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending keyboard and assistive-technology checks.


### 2026-12-19 — DEG-17-OBI-011E Studio Live Control Room navigation

- Screen 11: the Studio sidebar's “Live Control Room” item now targets the existing `/studio/live/manage` route. It previously pointed at `/studio/live`, which is a legacy redirect into the live-create flow, not the actual control room. This reconnects the existing navigation affordance to the canonical control-room component without adding a route or changing authorization.
- Commit `b5abc4503168a277e3d8cfef028c934bd4089ac1`; exact blob `37ac974a6b325cb78f7365f9ad0ae9f3af5d889f`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change. T2 route/type/build checks NOT TESTED; T3/PG NOT APPLICABLE; T4 authenticated navigation and redirect parity NOT TESTED; T5 browser/runtime NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending route and role E2E.


### 2026-12-19 — DEG-17-OBI-011F encoder provisioning ambiguity

- Screen 11 / Studio Live control room: a rejected provisioning request now emits a stable diagnostic and explains that provisioning could not be confirmed, rather than implying a definite failure. The creator is directed to refresh provider status before retrying; the existing persisted idempotency key is retained so retry does not silently become a new provider operation.
- Commit `0d0349ebcba0b18f6da4ca0e5117d17a42d76263`; exact blob `036c93d7aefa6c8023caf0f7f75892a2a07c6f61`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change. T2 NOT TESTED; T3/PG NOT APPLICABLE; T4 timeout/ambiguous provider response and idempotent retry NOT TESTED; T5 browser/encoder runtime NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-011H recoverable stream stop after page reload

- Screen 11 / `/studio/live/manage`: when an existing creator-owned stream is active but its one-time encoder grant is no longer in component state (for example after a page reload), the control room now offers a provider-confirmed stop using the selected screening ID. The existing `media-provider-control` endpoint resolves the latest stream by both screening ID and authenticated creator ID; it never accepts a client-supplied provider or credential. Existing stream-ID stop remains supported. The UI does not recover or expose the one-time stream key.
- Backend commit `db83bbe9c6f3c8b5d7b2e9ed23ad1e3e7e522903`; exact blob `f8749a81b866d3cc13c8d88476ff88b3492e7fcd`. Frontend commit `0cddae1d4bc7a39a55b75738529a099a30dcdf95`; exact blob `920554eeb98b07335b14e20ab34a269a45a676ce`. Exact-commit T1 read-back PASS for both files.
- Live PG read-only confirmed `live_streams.screening_id` is an existing UUID column; no DB schema, grant, RLS or migration change. T2 Deno/typecheck/lint/tests NOT TESTED; T3/PG schema contract READ-ONLY PASS; T4 owner-vs-non-owner, active/ended duplicate, missing stream and provider-stop behavior NOT TESTED; T5 deployed Edge Function/browser/encoder runtime NOT TESTED. Edge Function source was not deployed. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-011I authoritative stream timing

- Screen 11 / Studio control room: the existing lifecycle RPC's authoritative start/end timestamps are now rendered as semantic `<time>` elements. When the provider reports `ENCODER_DISCONNECTED`, the existing reconnect-grace expiry is also displayed. Invalid/missing timestamps are suppressed; no client clock is used to infer lifecycle state.
- Commit `81f73775b0ccbbbfd9a1d075aba12b5c66f957a4`; exact blob `690521a2f678fd6a0ea5271165bade657483915d`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change; fields were confirmed in the existing `get_my_live_stream_lifecycle(uuid)` return contract and live schema. T2 NOT TESTED; T3/PG existing contract read-only confirmed; T4 timestamp/null/invalid-state rendering NOT TESTED; T5 browser/runtime NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-011J encoder credential control accessibility

- Screen 11 / Studio control room: the encoder server URL and one-time stream-key inputs now have stable IDs associated with their visible labels. Password masking and one-time credential handling are unchanged.
- Commit `fdbd4f6b31b7879eb2711dac91bab307c9241b47`; exact blob `1eca85788e08ea25241670a7ebcb2eeca8f79b5f`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change. T2 NOT TESTED; T3/PG NOT APPLICABLE; T4/T5 keyboard, screen-reader and browser checks NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-011K active-broadcast event selection lock

- Screen 11 / `/studio/live/manage`, `src/pages/studio/StudioLive.tsx`: the Creator event selector is disabled while provider lifecycle status is loading or unavailable, and while the canonical lifecycle RPC confirms an active provider-managed broadcast (`WAITING_FOR_ENCODER`, `ENCODER_CONNECTED`, `LIVE`, `ENCODER_DISCONNECTED`, `ENDING`). A visible status message explains whether the creator must wait for verification or end the active stream before switching. The active-state set is reused by the recoverable stop control.
- Initial source commit `8224c526f5c3465470c9d06fc7532207ad72832b` / blob `0c4cca6f0582a3712cf5147666ddecd46a4773a6`. Its push workflow `50530432672` reached `npm run build` and failed on a missing `</SelectContent>` closing tag introduced in this slice. Corrected in single-file commit `33328cdc6a644d003174ca8cfa40ff6991d1aeaf` / blob `ad3030b0b042f1c31c9760c96d1aa5306604e88a`; exact-commit read-back confirms the closing tag is restored.
- Follow-up push workflow `50530542497` on the correction commit: production build PASS; project typecheck FAILED on existing errors in `src/pages/BuyTicket.tsx:213` (TS2339: `catch` missing on `PromiseLike<void>`) and `src/pages/ContentLanding.tsx:196-197` (TS18047: `content` possibly null). SSR smoke, Playwright install and E2E steps were skipped after typecheck failure. No `StudioLive.tsx` error was reported, but the repository typecheck is not green.
- T1 exact source read-back PASS for the correction commit. Independent local T2 lint/typecheck/tests/build NOT TESTED; CI telemetry is supplementary, not acceptance. T3/PG NOT APPLICABLE; T4 selector-state/provider-stop interaction NOT TESTED; T5 authenticated browser/runtime NOT TESTED.
- No database/API/provider/migration contract change. No live DB write, provider activation, Edge Function deployment or manual workflow dispatch.
- Status PARTIALLY_IMPLEMENTED / UNVERIFIED. Stop-the-line: do not start 011L until the repository typecheck blockers are reconciled and focused authenticated/browser tests have been executed, then record an evidence-backed T2/T4/T5 disposition.


### 2026-12-19 — DEG-17-OBI-012A creator dashboard identity-scoped data

- Screen 12 / `/studio`, `src/pages/studio/StudioDashboard.tsx`: dashboard query results are tagged with the authenticated user ID that loaded them. Until that ID matches the current session, catalogue, screenings, earnings, error summaries and the nested TierUpgradeCard are withheld. Identity loss clears the previous user's dashboard state and the in-flight effect is cancelled.
- Source commits `c066a8885a63dc15ad0253d97a966e04277740e7` and `95cc56d5fcfe98644521ccc4e03e7831f1ef68b9`; final blob `e51cf09dc0dbbde475016e5b36c8a1442a6ddde4`; exact-commit T1 read-back PASS.
- CI workflow `50531317889` PASS: production build, TypeScript application, Nitro SSR/PWA smoke and TanStack authenticated-navigation E2E. This is supplementary project-level T2/navigation evidence, not a specific sign-out/account-switch test.
- T3/PG NOT APPLICABLE; T4 identity switch/sign-out/stale completion tests NOT TESTED; T5 authenticated product browser/device runtime NOT TESTED. No DB/API/provider/migration contract change.
- Status PARTIALLY_IMPLEMENTED / UNVERIFIED. No achievement/badge placeholder was added because the shared canonical registry is not implemented.

### Queue refill — next independently buildable slices

- `DEG-17-OBI-012B` — rename the Creator Dashboard's ambiguous `Audience views` metric to `Content views`, matching the existing per-content `view_count` source.
- `DEG-17-OBI-012C` — expose the existing catalogue/events loading indicators as named status announcements; no new data or state.
- `DEG-17-OBI-014A` — add identity-generation isolation and sign-out clearing to the existing Studio Team workspace; preserve existing membership roles and server authorization.
- `DEG-17-OBI-015A` — isolate the existing Wallet & Earnings queries by authenticated identity and clear local payout-form state on identity loss; preserve the canonical wallet ledger and withdrawal RPC.
- Screen 11's `011L` preview/telemetry/moderation work remains BLOCKED on a verified provider/API contract. Screens 13 and 17 public Page/achievement work remains BLOCKED on canonical Page ownership and shared achievement contracts.


### 2026-12-19 — DEG-17-OBI-002L ContentLanding nullable content guard

- Screen 2 / `/content/:id`, `src/pages/ContentLanding.tsx`: moved the existing loading, load-error and not-found guards before poster/trailer property access. Existing not-found/error semantics are preserved.
- Initial source commit `d59d82c04715b202512e8ffdde8d531e4e3af1bb`; currency fallback correction `6ddcdd07bb74f0f795fd90a0459bff23c5ae8512`; final render-tail cleanup `22ad0c89d91b7b8600a44ed3f19dd64a8b10e470`; final blob `3de18b25673224e7ce58fd09f06523be50f69088`. Exact-commit T1 read-back confirms one render body, complete currency fallback and guard ordering.
- CI workflow `50531317889` PASS: production build, project typecheck, Nitro SSR/PWA smoke and TanStack navigation E2E. It does not replace focused content-route error/not-found tests.
- T3/PG NOT APPLICABLE; T4/T5 feature-specific tests NOT TESTED. No DB/API/provider/migration change. PARTIALLY_IMPLEMENTED / UNVERIFIED pending route-specific tests.

### 2026-12-19 — DEG-17-OBI-003F BuyTicket wallet-balance PromiseLike handling

- Screen 3 / `/buy/:slug`, `src/pages/BuyTicket.tsx`: replaced a Supabase `PromiseLike` chain that incorrectly called `.catch()` and `.finally()` with an async IIFE using `await`, `try/catch/finally`. Existing schema validation, active-request cleanup, wallet error state and currency selection are preserved.
- Source commit `27e0a5621287e54210d4a1c312d34e1d376ce650`; blob `b3a108d3e424e3da6d321b099641dc3ba750e0ff`; exact-commit T1 read-back PASS.
- CI workflow `50531317889` PASS: production build, project typecheck, Nitro SSR/PWA smoke and TanStack navigation E2E. Ticket checkout, wallet failure/retry and payment return E2E remain NOT TESTED.
- T3/PG NOT APPLICABLE; T4/T5 feature-specific tests NOT TESTED. No DB/API/provider/migration change. PARTIALLY_IMPLEMENTED / UNVERIFIED pending checkout regression verification.

### 2026-12-19 — DEG-CI-008 TanStack preflight trigger and concurrency hardening

- Workflow `.github/workflows/tanstack-dependency-preflight.yml`: removed broad `src/**` and `tests/e2e/**` push triggers, replaced them with explicit dependency, route-tree, router/auth boundary, generator, and TanStack navigation test paths. Removed the workflow's self-trigger path so editing the workflow does not launch another full run.
- Concurrency group is now scoped to `github.ref` and `cancel-in-progress: true`, preventing stale same-ref preflights from queuing behind newer commits. Manual `workflow_dispatch` remains available for one intentional full preflight after a batch.
- Commit `acdafb820b6f387ae8802c957c31b5d3394d82a4`; blob `918cf1f2c6968f72efe32554a3edc3f3ef1aaedf`; exact workflow read-back PASS.
- The successful run `50531317889` used the prior workflow definition; the new path filter/concurrency behavior has not yet been exercised by a new dispatch. No application code, DB, provider or migration change. T2 YAML/action validation NOT TESTED; status PARTIALLY_IMPLEMENTED / UNVERIFIED pending one controlled post-batch dispatch.



### 2026-12-19 — DEG-17-OBI-012B Creator Dashboard metric provenance wording

- Screen 12 / `/studio`, `src/pages/studio/StudioDashboard.tsx`: renamed the aggregate metric from “Audience views” to “Content views”. Its value is the sum of existing per-title `view_count` fields, not a verified unique-audience count. No metric calculation or data source changed.
- Source commit `1622265636dd55c750547dc0fcee7197f73dfcdd`; blob `7b86cb1e0845248b4551b32f2677a70d6fe2f817`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change. T2 local NOT TESTED; manual post-batch CI dispatch pending. T3/PG NOT APPLICABLE; T4/T5 NOT TESTED.
- Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending UI/metric regression checks.


### 2026-12-19 — DEG-17-OBI-012C Creator Dashboard accessible loading announcements

- Screen 12 / `/studio`, `src/pages/studio/StudioDashboard.tsx`: catalogue and scheduled-event loading indicators now expose named `role="status"` regions (“Loading published catalogue” and “Loading scheduled events”). Spinner SVGs are marked decorative for assistive technology; visible metric “Loading…” text is unchanged.
- Source commit `ddcbaa88281c84ea58101ec5b738231c57da4c6a`; blob `827a8ac2228edf6f495d38f6bf91012ce5c54f0c`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change. T2 local NOT TESTED; manual post-batch preflight planned. T3/PG NOT APPLICABLE; T4 keyboard/screen-reader tests NOT TESTED; T5 browser/runtime NOT TESTED.
- Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending accessibility and dashboard E2E checks.


### 2026-12-19 — DEG-17-OBI-014A Studio Team identity-generation isolation

- Screen 14 / `/studio/team`, `src/pages/studio/StudioTeam.tsx`: team workspace loads now carry an identity generation and data-owner ID. Stale account requests cannot overwrite a newer session; sign-out clears account, members, invitations, events and banner data. The screen renders a named loading state until data belongs to the current user. Invite/banner form drafts reset on identity change, and stale invite/role/revoke/banner action completions cannot toast or start old-user reloads.
- Source commits `4937e2de8c268592d9392adedbb46ee5b286be99` and `042e4591c6ac70f32211052fc2522146a23af642`; final blob `6d0ee55883991fdabb1830edf9179f14149d6a18`; exact-commit T1 read-back PASS.
- Existing `creator-onboarding` server-side membership/role checks are unchanged. No DB/API/provider/migration contract change. T2 local NOT TESTED; manual post-batch preflight planned. T3/PG NOT APPLICABLE; T4 owner/admin/member/invitation and A→B stale-response tests NOT TESTED; T5 browser/runtime NOT TESTED.
- Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending authenticated team permission and identity-switch E2E.


### 2026-12-19 — DEG-17-OBI-015A Wallet & Earnings identity and payout-form isolation

- Screen 15 / `/studio/earnings`, `src/pages/studio/StudioEarnings.tsx`: wallet balances, payout history, contributions and errors are gated by the authenticated user ID and a request generation. Old requests cannot overwrite a newer identity; sign-out clears all financial arrays and sensitive local payout fields (bank name, account number/IBAN, account holder, amount and currency). Identity changes reset the form, errors and busy states. Withdrawal/refund actions ignore stale completions and preserve the existing canonical wallet/withdrawal/refund APIs.
- Source commit `35d028a63cb8c38aa8fe1cd34ae0f0c69f30796f`; blob `bec7334152f80937c3ada32eea67d32258b10dd1`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration contract change. T2 local NOT TESTED; manual post-batch preflight planned. T3/PG NOT APPLICABLE; T4 account-switch, payout validation, refund ownership and financial-state tests NOT TESTED; T5 authenticated browser/runtime NOT TESTED.
- Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending financial E2E and identity-switch tests.


### 2026-12-19 — DEG-17-OBI-015B Wallet & Earnings accessible loading status

- Screen 15 / `/studio/earnings`, `src/pages/studio/StudioEarnings.tsx`: the existing financial loading indicator now exposes a named `role="status"` region (“Loading wallet and earnings”); the spinner SVG is decorative. No loading, financial or data behavior changed.
- Source commit `9f57a6641c3221a11d1f16c7d053fcd72ff7b58d`; blob `035673f8439fd124fbe24f3c50de9d9152f334fa`; exact-commit T1 read-back PASS.
- No DB/API/provider/migration change. T2 local NOT TESTED; one controlled manual post-batch preflight planned. T3/PG NOT APPLICABLE; T4 screen-reader/keyboard tests NOT TESTED; T5 browser/runtime NOT TESTED.
- Status PARTIALLY_IMPLEMENTED / UNVERIFIED pending accessibility and wallet E2E checks.

### 2026-12-19 — Batch complete (11 slices)

- **Slices:** `DEG-17-OBI-011K`, `012A`, `012B`, `012C`, `014A`, `015A`, `015B`, `002L`, `003F`, `DEG-CI-008`, `DEG-17-OBI-000A`.
- **Final workflow:** `50532192030` PASS. Native TanStack route generation and router-import inventory PASS; lockfile synchronization and clean install PASS; production build PASS; TypeScript application PASS; Nitro SSR/PWA smoke PASS; Playwright authenticated-navigation E2E PASS; generated route module step PASS.
- **CI cost control:** the narrowed workflow path filters were exercised. Page-only commit `9f57a664` produced no preflight run; auth-boundary commit `8a255f88` triggered run `50532192030`. Same-ref concurrency now cancels superseded runs; overlapping-run cancellation itself was not stress-tested.
- **Verification:** T1 exact-source read-back PASS for all 11 slices. T2 project-level CI PASS. T3/PG NOT APPLICABLE to these source/governance-only changes; existing live DB was not mutated. Feature-specific T4/T5 remain open for content not-found/error, ticket checkout/payment return, dashboard identity switch/accessibility, team role/invitation, wallet payout/refund, screen-reader and live encoder journeys.
- **Safety:** no schema/migration/production-data writes, provider activation, payment/refund execution, Edge Function deployment or secret changes.
- **Stop:** requested 10–15 slice target reached at 11. Batch closed; do not start another product slice in this execution.

### 2026-12-19 — DEG-17-OBI-000A shared creator route identity/path gate

- Shared `ProtectedCreatorRoute`: authorization state is tagged with the user ID and pathname it verified. If either changes, children are withheld immediately behind the existing loading state until the new identity/path has been checked. This closes the one-render stale protected-page window during sign-out, account switch and route-capability transition.
- Source commit `8a255f88fdbdbb7c5d323d30a8a2d66bc4459cc8`; blob `9b9acb9aaf8e5e89f30f621c6e3a9f130c2d96e0`; exact-commit T1 read-back PASS.
- Existing role lookup, creator-onboarding membership check, capability mapping and server-side action authorization are unchanged. No DB/API/provider/migration change.
- Final workflow `50532192030` PASS: production build, TypeScript, Nitro SSR/PWA smoke and authenticated-navigation E2E. Specific sign-out/A→B/capability route tests remain untested. Status PARTIALLY_IMPLEMENTED / UNVERIFIED for feature-level acceptance.


## 2026-12-20 — Stage 1/2 continuation run

- Current main HEAD at this record: `c546ac3011e102c0bf2ac1cbb37cf95e81978ff0`.
- Stage 1 is **NOT CLOSED**. The full 82-route component-level acceptance audit, complete Expo/device acceptance, deployed/source Edge Function behavior/hash parity, exact remote migration SQL hash mapping, and authenticated runtime/provider verification remain outstanding. Earlier route-path inventory is not a substitute for these checks.
- Stage 2 remains **IN_PROGRESS / PARTIAL**. `DEG-VIEWER-001` source work remains present (canonical entitlement view for passes/My Seats), but T4/T5 and populated entitlement lifecycle are unproven. `DEG-VIEWER-002` now has isolated browser demo fixtures and an E2E journey spec covering premiere, concert, sports, community and live event catalogue types plus the listing-to-checkout route transition.
- Demo fixtures are intercepted only in Playwright. They are not inserted into the connected Supabase project, production catalogue or customer data. Live database read-only query still shows 5 published screenings, 0 upcoming, 0 lifecycle-live. No payment provider is enabled; no charge, ticket, customer email, migration or production content mutation was performed.
- The current Actions workflow has been extended to include the demo spec, but no workflow run matching the new commits is visible yet. The demo E2E has therefore **NOT RUN**; do not mark it passed. The latest prior successful workflow remains `50571455108` on its recorded earlier commit, not this HEAD.
- Next eligible work: obtain an approved isolated Supabase test project/namespace and test identities; add read-only-safe API integration and feature-specific T4/T5 tests; finish source route/Expo audit; resolve provider readiness and test event readiness. Do not advance the programme status to Stage 3/4 as if Stages 1/2 were complete.


## ADR-022 — Permanent staging and exact-fix promotion work (required; not yet implemented)

Add and execute the following environment-delivery work in dependency order without treating it as permission to mutate production:

| ID | Work item | Depends on | Status | Exit evidence |
|---|---|---|---|---|
| DEG-ENV-STAGE-001 | Design and provision permanent DeGame staging mirroring production architecture: isolated DB/schema and migration lifecycle, Auth/test accounts, storage, queues/workers, provider capability bindings, payment sandbox, email sandbox, demo catalogue, web/API/mobile runtime configuration, observability, access controls, backup/restore and cleanup. Reuse DeGame-owned adapter contracts; no hardcoded vendors or shared production secrets/data. | ADR-022; current infrastructure/provider inventory | TODO | Architecture parity matrix; isolated resource inventory; safe credential/access proof; independent staging deployment and read-back; no production data or money touched |
| DEG-ENV-PROMOTE-001 | Implement controlled promotion of the exact canonical main commit/build and reviewed migrations from verified staging to production, with release gates, artifact identity, approval gates where required, rollback/recovery and deployment read-back. | DEG-ENV-STAGE-001; ADR-017 | TODO | Same artifact identity proven from staging to production; release/rollback evidence; live app/database read-back; T1–T5 + PG |
| DEG-ENV-CLEANUP-001 | Implement disposable-isolation lifecycle: create isolated resources, seed labelled demo data, capture evidence, revoke credentials, destroy temporary resources and verify cleanup without deleting permanent staging. | DEG-ENV-STAGE-001; DEG-ENV-PROMOTE-001 | TODO | Repeatable create/seed/test/cleanup run with resource inventory before/after and no residual test secrets/data |

**Mandatory slice lifecycle:** ISOLATED-TESTED → CANONICAL-SOURCE-RECONCILED → PROMOTED → LIVE-VERIFIED → CLEANED-UP (temporary isolation only). A fix stranded in a fixture or staging is not complete. Do not mark these queue items done until actual infrastructure and exact-artifact promotion are proven. ADR-022 is the authority if older queue text conflicts.


## Founder clarification — production source of truth and deployment independence (ADR-023)

The canonical live DeGame project is the sole operational source of truth. Staging/isolation is test-only and must never be a required production build, deployment, startup or runtime dependency. No production deploy may prompt for or connect to PGlite, a local/ephemeral database or staging. PGlite is not a production database and cannot replace PostgreSQL/live DB verification. Permanent staging remains an independent optional pre-production verifier, not a prerequisite to deploy or operate the live application. Ensure all existing deployment workflows/configuration are audited for isolation coupling and remove any such dependency from the production path. Production migrations/configuration are applied only through the approved production process and read back against the canonical live database. This clarification overrides conflicting queue wording.


### Queue dependency correction — staging must never gate production deployment

The earlier table's `DEG-ENV-PROMOTE-001` dependency on `DEG-ENV-STAGE-001` describes optional staging-based promotion validation only; it does **not** mean production deployment depends on a staging connection or database. Remove that dependency from the production deployment path. Live DeGame must remain deployable and operational using only its approved production configuration and canonical production services. Staging provisioning and its tests are independent backlog work; they may improve release confidence but cannot become a hard runtime/deploy prerequisite. If staging is unavailable, do not request a staging/PGlite connection from the live project. Follow the applicable live-source, release approval and ADR-017 evidence requirements instead.


### 2026-12-20 deployment/isolation audit update

- Confirmed the local migration replay workflow is fail-closed against remote DB credentials and uses only local Supabase/PostgreSQL. No PGlite dependency was found in inspected root/Expo manifests or the Bun lockfile.
- No repository-owned production deploy workflow exists in the current complete tree. The externally linked Vercel project is not live; latest production-target deployment is CANCELED by the ignored-build-step setting; `degame.tv` is not attached to the project and SSO protection remains enabled.
- Live read-only recheck: 5 published screenings, 0 future/live/cancelled; 0 entitlements; one disabled/non-live/unhealthy payment binding. Supabase reports 51 ACTIVE functions and repository entrypoint slugs match 51/51; bundle hash/behavior parity remains open.
- `DEG-CI-008` workflow self-trigger on workflow-file edits removed in commit `016f2b1e015785b1d26607e9f6003dfcf5fa4adf`. Exact source read-back is recorded; workflow execution after this edit is NOT TESTED.


## 2026-12-20 — DEG-VIEWER-002 execution disposition

- **Status:** PARTIALLY_COMPLETED / T2-T4-T5 UNVERIFIED. This is an independent viewer discovery slice; it does not close Stage 1 or Stage 2.
- **Canonical source change:** `src/routes/api/public/whats-on.ts` now queries currently-live broadcasts independently of the 12-hour recent-premiere window, keeps them in `items` until `live_ended_at` is set, and de-duplicates them against upcoming/recent rows.
- **Commit:** `1172e30449c0fefdb13c03eac9281c7221e5759b`; exact file read-back blob SHA `1420c3e7efe8472bb0ce911e7beead41435adaab`.
- **T1:** exact commit/file read-back PASS. Local lint/typecheck/build not run; no repository runtime or terminal execution is available in this session.
- **PG/T3:** canonical production read-only PostgreSQL confirmed all selected catalogue columns exist, including `live_started_at`, `live_ended_at`, and `cancelled_at`. No DDL or data mutation.
- **T2/T4/T5:** NOT RUN / UNVERIFIED. No CI was dispatched to avoid unnecessary Actions cost; no local runtime/API E2E or authenticated browser test was executed. Live catalogue still has no upcoming/live rows and payment provider remains disabled, so real purchase-to-entry remains externally blocked.
- **Next:** add and execute regression coverage for long-running live listings in an authorized runtime; then continue the Stage 1 inventory and Stage 2 discovery/event runtime acceptance. Do not mark either stage closed.


## 2026-12-20 — DEG-BASE-002 deployed Edge Function entrypoint reconciliation

- **Status:** PARTIALLY_COMPLETED. Fresh read-only inventory: 51/51 deployed Edge Functions ACTIVE; 51 repository entrypoints; deployed/repository slug sets match exactly.
- **Exact source comparison:** Supabase `get_edge_function` entrypoint text compared byte-for-byte with each matching `main` file: 51/51 exact matches. This is entrypoint parity only; compiled bundle hashes, every shared dependency file and behavior remain NOT VERIFIED.
- **Evidence:** current recursive Git tree SHA at comparison: `7af68d6cfaa78aac78e0b6fa210a86e855121e8b`. No function was deployed or modified.
- **Remaining Stage 1:** exact remote migration SQL/hash mapping; complete source acceptance for all 82 route components; full Expo project/device acceptance; shared deployed bundle dependency/hash and behavioral parity; provider behavioral proof; production domain/runtime verification.
- **Disposition:** this reduces the Edge Function source-parity gap but does not close `DEG-BASE-002` or Stage 1.


## 2026-12-20 — DEG-BASE-002 migration SQL access correction

- **Status:** IN PROGRESS; migration reconciliation is now technically actionable, not blocked by unavailable SQL bodies.
- Read-only query of `supabase_migrations.schema_migrations` confirmed all 283 ledger rows contain SQL statement arrays (283 statements; ~851,464 reconstructed characters). The schema also exposes name, created_by, idempotency_key and rollback.
- Name-to-path inventory: 263 unique filename matches; 4 remote rows have multiple local candidates; 16 rows have no direct filename match (12 blank names and 4 named rows). Several name matches have different local/remote version prefixes. An inspected matched-name pair is not byte-identical, so filename matching alone is not acceptance evidence.
- Next migration step: perform read-only statement-to-file content/semantic reconciliation for all 283 rows, classify unmatched/duplicate candidates, and prepare a forward-only plan only after exact mapping. Do not modify migrations or the live ledger.
- **No production DDL, db push, migration repair, reset or history mutation.** The prior overlay's claim that SQL bodies were unavailable is superseded by the direct PG query.

## 2026-12-20 — DEG-VIEWER-002 E2E rerun disposition

- Follow-up workflow `50583853822` SUCCESS: production build, TypeScript, Nitro SSR/PWA smoke and Playwright completed; 3 passed, 4 skipped. It is supplementary CI evidence, not independent ADR-017 acceptance.
- The passing browser fixtures verify demo discovery and safe checkout-route navigation only. They do not prove database-backed event data, payment, ticket issuance, receipt, guest claim/recovery or playback.
- Exact test source commit: `7af68d6cfaa78aac78e0b6fa210a86e855121e8b`; the locator ambiguity fix is read back. Stage 2 remains partial.


## 2026-12-20 — DEG-BASE-002 migration version-prefix classification

- Of 283 remote ledger rows, 271 have names. Name matching found 263 unique local SQL candidates, 4 ambiguous multi-candidate rows, and 16 no-direct-candidate rows (12 unnamed + 4 named).
- Of the 263 unique name matches, 146 share the exact version prefix and 117 have different local/remote version prefixes. These must be body-reconciled; timestamps alone do not prove migration identity.
- The remote SQL statements are available read-only from the live ledger. Continue exact/semantic statement-to-file comparison and classify each row. Preserve duplicates/history; no renumbering, DDL, db push, reset or ledger repair.


## 2026-12-20 — DEG-BASE-002 unmatched migration body examples

- Remote `20261118045702 / limit_checkout_to_verified_paystack_adapter` is an exact 3,761-character body match to local `20261118002200_limit_checkout_to_deployed_paystack_adapter.sql`, despite different version/name.
- Remote `20261118050057 / configure_canonical_payment_return_origin` has no matching local migration; it inserts a Lovable preview `public_site_url`. The closest local `guest_checkout_origin_for_email_fulfillment` file is a different 81-character column-add migration. Current live `public_site_url` is `https://degame.tv`; no setting changed.
- Remote `20261118061835 / require_verified_email_live_ticket_claim` is not byte-identical to its closest local file (one-character/formatting difference); semantic equivalence not yet certified.
- Remote `20261118063107 / creator_self_publish_content_context_validation` is 9,756 characters vs 6,080 for the closest local creator self-publish file; live function definition is 7,661 characters. This is a substantive reconciliation item.
- Continue read-only SQL/body review. No migration import, renumbering, DDL, db push, reset or history repair.


## 2026-12-20 — DEG-BASE-002 exact migration body hash results

- Compared all 283 canonical migration statement bodies against all 310 local SQL Git blobs using Git's blob SHA-1 format.
- **152/283** remote statement bodies have exact local SQL blob matches (unique matches); **131/283** have no exact local blob match. All 131 non-exact rows are named. This does not by itself prove semantic divergence; formatting/comment drift, missing source, and changed SQL bodies still need classification.
- Prior name/version mapping remains: 263 unique name candidates; 146 exact version prefixes / 117 differing prefixes; 4 ambiguous multi-candidate rows; 16 no direct filename candidates.
- This is not closed: resolve all 131 non-exact bodies and 4 ambiguous candidate rows through semantic review. Do not change migration files or live history until an approved, evidence-backed plan exists. No DDL/db push/reset/repair.


## 2026-12-20 — DEG-BASE-002 non-exact SQL body triage

- Of 124 non-exact rows with one direct local filename candidate, conservative token comparison (comments/whitespace ignored; top-level PL/pgSQL body tokenized) found 92 token-equivalent and 32 token-different pairs. This is a triage heuristic, not a semantic certification or PostgreSQL parser.
- Four ambiguous rows: `revalidate_content_settlement_target_updates` token-matches both duplicate candidates; `phase1_platform_foundations` matches the migration candidate, not the test file; both `enable_ordered_multi_provider_failover` ledger rows remain unresolved (one body length mismatch is large; the other differs at a credential-mode identifier).
- Three rows have no direct local filename candidate. Manually review all 32 token-different pairs and resolve the three no-candidate and remaining ambiguous rows before Stage 1 closure.
- Direct PG confirms current `public_site_url=https://degame.tv`; no setting changed. Historical preview-origin migration remains absent from local source.


## 2026-12-20 — DEG-BASE-002 closure of SQL-body reconciliation

- Re-read the canonical production migration ledger (283 rows; one SQL statement per row) and compared exact Git-blob SHA-1 values against repository SQL files.
- Restored the active migration `supabase/migrations/20261219083038_reconcile_database_function_and_privilege_contracts.sql` to the exact applied ledger body. Verified blob SHA: `fa6babc87e89de5e75bb691ae3546bee7cb63e2e`.
- Added `docs/governance/evidence/live-migration-ledger-reconciliation-2026-12-20.json`: all 283 ledger records mapped; 153 have exact local SQL-file matches and the remaining 130 exact executed bodies are preserved in the evidence archive. The archive is documentation evidence only, not a migration path and must never be replayed.
- Completed 32 historical token-difference reviews with dispositions recorded in the archive. Material drift includes playback-readiness gating, gift-catalog uniqueness/grants, playback request-claim fail-closed handling, currency resolution/GraphQL classification, wallet function/privilege contracts, ticket purchase scope, and dynamic search_path formatting. These historical differences were preserved, not silently rewritten or replayed.
- Six archived local copies omit the PL/pgSQL body terminator present in the executed ledger body; the exact executed statements are preserved in the evidence archive. No legacy archive files or production migration history were rewritten.
- Sensitive-token scan of the 130 archived SQL bodies found no Paystack live/test key prefixes, webhook-secret prefixes, private-key blocks, bearer tokens, or common inline password/secret assignments.
- No production DDL, data, migration history, provider activation, payment, or runtime setting was changed. SQL-body reconciliation subtask is CLOSED with exact evidence. Stage 1 overall remains OPEN for its other route/runtime/schema acceptance gates.


## 2026-12-20 continuation — viewer wallet failure diagnosis

- Current cursor: DEG-VIEWER-003A — isolate the Personal Wallet checkout RPC failure before attempting further viewer checkout work.
- Isolated replay 50630810058 passed migration replay, fixture load, DB function lint, SQL security tests, app/Edge typechecks and public API startup. The authenticated wallet purchase still returned HTTP 409 with the intentionally generic customer response. No charge occurred.
- DEG-VIEWER-003A adds a redacted server log fingerprint (database error code/message and RPC success boolean only) at supabase/functions/process-payment/index.ts. Commit 2877871485110be4291d9de3e413fe3556b6c9a7. Exact-SHA source read-back PASS. No CI run was associated with this commit at read-back; T2/T4/T5 remain NOT TESTED. T3/PG not applicable to the logging-only source change; the RPC/trigger contracts were inspected read-only.
- Do not relax settlement, wallet, ticket, entitlement or RLS invariants. Next: run the isolated viewer journey against this exact source and inspect the redacted RPC error; fix the actual failing invariant in isolated fixtures/source, not by weakening production rules.
- No payment, ticket, wallet, provider or production database mutation occurred.

## 2026-12-20 continuation — DEG-VIEWER-003 wallet-to-playback slice CLOSED

- The diagnostic-only state is superseded. Exact code tip: `5c2a545ace965c4d3cc1e4aea8c889c1ee8aa110`; acceptance workflow `50638056562` / run 358 SUCCESS.
- Corrected the canonical service-role JWT claim reads for wallet purchase and legacy playback RPCs; restored authenticated-only EXECUTE for the owner-scoped live playback RPC removed by the broad SECURITY DEFINER privilege pass.
- Completed the public/reference-based payment status path for `DTVW_` wallet references; configured gateway JWT handling consistently with each endpoint's own Auth validation contract.
- Corrected the isolated CI provider hostname and local-only provider fixture policy; kept production provider URL and concurrency constraints unchanged. Corrected the live guest claim assertion to match the canonical minimal RPC response.
- Full isolated viewer wallet-to-playback journey PASS, including checkout, ticket/entitlement, My Seats, secure playback, guest live payment/receipt/claim, live entry and negative analytics access checks. Migration replay, DB lint and SQL security tests passed in the same run.
- T1/T2/T3/T4/T5: PASS for this isolated slice. No production DDL/data/history changes or real-money movement.
- Next queue item: resume the next dependency-eligible viewer/runtime item under the authoritative queue. Organization Page contract, native client reconciliation and migration reconciliation remain separate gates; do not start Obi until all 17 screens pass authenticated acceptance.


## 2026-12-20 continuation — DEG-BASE-002 live-stream resolver contract gate

- Current main baseline at start: `fd58af977e625457bd5b6647086313c136fe9f6b`.
- Continued current-head source/DB reconciliation after closing the migration SQL-body subtask. Read the canonical `user_ticket_entitlements` view definition and live table grants using read-only PostgreSQL.
- Confirmed `user_ticket_entitlements` exposes `stream_id` and `screening_id`, while `live_streams` grants SELECT only to `service_role` (no `anon` or `authenticated` SELECT). The existing `src/services/screeningCommunity.ts::resolveLiveStreamScreening` directly queries `live_streams` from the client, so its viewer/creator runtime path cannot be accepted under current grants.
- The live DB has no existing public stream-id resolver RPC: the only lifecycle RPC is `get_my_live_stream_lifecycle(p_screening_id uuid)` and it cannot resolve a stream ID. Do not grant direct table access or guess/repurpose this RPC.
- **Disposition:** this exact DB-dependent sub-slice is BLOCKED pending approval of a narrowly scoped, entitlement/ownership-checked server-side resolver contract (or an already-approved equivalent). No DDL, grant, function, data or migration change was made. Continue independent baseline work; do not mark DEG-BASE-002 complete.

## 2026-12-20 continuation — DEG-BASE-002 live-stream resolver implemented

- Founder authorized implementation after the contract/security approval gate. Source commits: resolver 5f9a9576c7b04461fee7c261851c5ac3ab6be94c; browser caller 6b0490fee01b758a785e7b00db0d3e1e9edc0f13; explicit gateway JWT policy 73d758b78df892d10ebf117f13210afb9d7a8c75; CI type-check wiring 5ab059f8aac678c0ce07879c3fc6cfae57f3c043.
- Added and deployed resolve-live-stream-screening Edge Function with verify_jwt=true. Handler independently verifies the user through Supabase Auth, resolves stream→screening→content using service-side reads, checks tenant consistency and creator ownership, and allows a non-host viewer only when the caller-scoped user_ticket_entitlements security-invoker view contains an active entitlement for that stream.
- Browser service no longer selects live_streams; it invokes the authenticated resolver and validates the minimal response. No creator IDs, tenant IDs, stream keys or playback URLs are returned.
- Live DB read-back confirms user_ticket_entitlements is security_invoker=true and grants SELECT to authenticated; live_streams remains service-role-only. No table grants or RLS were weakened; no migration or production DDL/data change.
- CI run 361 (50653327302) passed Deno type-check for the new function, creator-team permission tests, provider-mode tests, application TypeScript typecheck, and syntax checks. Remaining isolated Supabase stack/replay/integration steps were still running at this governance snapshot; full runtime acceptance is PENDING, not PASS.
- Deployment read-back: Supabase function slug resolve-live-stream-screening, ACTIVE version 2, verify_jwt=true. This establishes deployment presence, not yet authenticated runtime acceptance.
- T1 PASS; T2 PASS for static/typecheck steps; PG/T3 PASS for read-only security-invoker and grants read-back; T4/T5 PENDING isolated runtime/integration workflow 361. No production DB schema/history/data change.
- DEG-BASE-002 remains IN_PROGRESS until isolated acceptance verifies unauthenticated denial, unentitled viewer denial, active ticket resolution, creator ownership and downstream room behavior. The 17-screen programme remains OPEN.


## 2026-12-20 continuation — resolver acceptance test wired

- Added an authenticated live-room resolver check to tests/integration/viewer-wallet-playback.mjs after the guest ticket is claimed. It asserts the returned screening matches the purchased event and the viewer is not treated as host; it also asserts unauthenticated resolution is denied.
- Test commit: bd1fef4771130cb922551173015b9ffc94050b0e. Workflow run 362 / 50653606335 was queued at this snapshot. Run 361 / 50653327302 had passed all type-check/static steps but remained in isolated Supabase stack startup. Runtime acceptance remains PENDING; do not close DEG-BASE-002 until the new resolver assertions execute successfully.


## 2026-12-20 continuation — DEG-BASE-002 resolver gateway/Auth alignment

- Status: IN_PROGRESS / PARTIALLY_COMPLETED. Workflow 362 (50653606335) completed migration replay, local SQL security tests, Edge/API typechecks and service startup, but the authenticated resolver call failed at the gateway with HTTP 401 Invalid JWT before handler Auth validation.
- Fix: supabase/config.toml now sets verify_jwt=false for this resolver only. This follows the existing DeGame pattern for handlers that independently validate bearer sessions using Supabase Auth getUser(). The handler still requires a Bearer token and rejects missing/invalid sessions before privileged lookup. No table grant, RLS policy or database contract changed.
- Source commit: 9eb29aa09271921e80efe65d20f2b702bd20c4a1; exact-SHA config read-back PASS (blob b7872ef9fcbc1edd1d667414b3b4b975bef90ff8).
- Runtime deployment: resolver ACTIVE version 4 with verify_jwt=false; deployment read-back confirms the setting. This is deployment evidence, not authenticated journey acceptance.
- Verification: T1 PASS; T2 full exact-commit verification pending; PG/T3 NOT APPLICABLE (no DB change); T4/T5 NOT TESTED pending exact-source isolated journey. Workflow 363 / 50654201582 is in progress; static/typecheck gates passed and isolated Supabase startup is pending.
- Next: complete workflow 363 and inspect authenticated positive resolution plus anonymous denial. Keep DEG-BASE-002 open until those checks pass; do not proceed to a dependent live-room slice.


## 2026-12-20 — DEG-BASE-002 resolver runtime evidence update

- Workflow 363 / run 50654201582 completed SUCCESS against source commit 9eb29aa09271921e80efe65d20f2b702bd20c4a1. Its isolated replay completed migration replay, deterministic local fixtures, DB function lint, SQL security tests, Auth/API startup, Edge Function serving and the viewer wallet-to-playback integration journey.
- The journey script's resolver assertions passed in that run: authenticated ticketed viewer resolved the expected screening with isHost=false; a request without a user JWT returned 401/403. The same script continued through My Seats and authenticated live-playback authorization. This is CI-run isolated functional/runtime telemetry, not independent ADR-017 acceptance authority.
- Live Supabase read-only PG recheck: PostgreSQL 17.6; live_streams SELECT remains service_role-only; user_ticket_entitlements remains security_invoker=true with authenticated SELECT and no anon grant. No production schema/data/grant/RLS/migration change.
- Deployed resolver read-back: ACTIVE version 4, verify_jwt=false. Handler source still validates bearer sessions with Auth getUser() before service-role reads.
- ADR-017 disposition: T1 exact source/config read-back PASS; T2 workflow static/typecheck PASS (CI telemetry); T3/PG read-only security read-back PASS; T4/T5 isolated journey observed PASS in CI but NOT independently certified. No independent local execution or direct authorized production-user probe was available through connected tools. Do not mark VERIFIED or close DEG-BASE-002. No signed-in unentitled-viewer assertion exists yet; current negative assertion covers anonymous callers only.
- Cursor remains DEG-BASE-002. Next acceptance work must add/test the signed-in unentitled denial path and obtain independent functional/runtime evidence. Keep live production untouched.


## 2026-12-20 — Batch 1 current-head reconciliation (authoritative continuation)

- Branch `main` pre-flight HEAD: `45ab349327e80c29d2acfbe630fe3ea36f088ce1`; this was a documentation-only continuation. Relevant latest source remains `9eb29aa09271921e80efe65d20f2b702bd20c4a1`; resolver integration test source `bd1fef4771130cb922551173015b9ffc94050b0e`.
- The SQL-body migration reconciliation task is CLOSED by the exact 283-row evidence archive; this does not authorize migration replay, history edits, DDL or any destructive DB operation. Do not carry forward older queue statements claiming SQL-body hashing is still unfinished.
- Live PG read-only reconciliation: 88 public base tables + 3 views = 91 information_schema relations; 127 public routines; 135 policies; PostgreSQL 17.6. All 88 base tables remain RLS-enabled. The three views are public_content_catalog, public_screenings_catalog and user_ticket_entitlements.
- user_ticket_entitlements is a security_invoker, non-insertable view; SELECT is granted to authenticated/service_role and not anon. The ACL also lists authenticated DML privileges despite the non-insertable view. Record for security review; no privilege changes made.
- The entitlement view currently returns zero rows. The public catalogue currently returns five screenings. The only provider binding is payments/paystack, disabled/non-live/health unknown. No payment/provider action was taken.
- The live-room resolver is ACTIVE v4 with gateway verify_jwt=false; the function itself validates the Bearer session with Auth getUser() before privileged reads. Workflow 363 passed its isolated journey telemetry, but independent ADR-017 T4/T5 are NOT TESTED and signed-in unentitled denial remains absent. DEG-BASE-002 remains open.
- Batch 1 matrix and 22-step Obi status are locked in the STATE.md pre-flight addendum. Screen 1/2/3 and Obi viewer-to-ticket slices remain PARTIAL; screen 4 is PARTIAL and dependent on resolver negative-path acceptance. No source feature slice was completed in this tool session.
- Tool boundary: GitHub source/control read/write and read-only Supabase SQL are available; no repository checkout/runtime shell or authorized test-user session is available. Local T1/T2 and independent authenticated T4/T5 cannot be run here. Do not label code slices PASS or bypass ADR-017. No product code, DB DDL/data, migration history, provider binding, payment, refund, payout or production deployment was changed.


## 2026-12-20 — High-velocity Batch 1 execution disposition

- Slice 1: SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE. Existing resolver validates the bearer session with Auth getUser(), scopes entitlement reads through the security-invoker view, and returns 403 when no entitlement is visible. Independent signed-in-unentitled test still required.
- Slice 2: SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE. Commit `cfc41040cd69c154abf4f5fd28ba6721387178d2` adds explicit `PASS_REQUIRED`, `PASS_REVOKED`, `PASS_EXPIRED`, and `PASS_INACTIVE` denial codes. Exact source read-back completed; runtime not run.
- Slices 3–12: HOLD / NOT STARTED. Do not infer API/UI, event identity, checkout, native parity, playback/community/gifts or membership completion from existing partial surfaces. Implement after targeted source/DB contract inspection and produce per-slice commits.
- The 12-slice high-velocity target was not met in this tool run. No slice is CERTIFIED/PASS. Paystack binding remains disabled/non-live/unknown.
- Available execution boundary: GitHub API source read/write and read-only Supabase SQL. No checkout/runtime shell or authorized test JWT; consolidated exact-commit ADR-017 commands must be run in founder-controlled runtime before certification.


## 2026-12-20 — Batch 1B Slices 3–12 disposition

- SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE: Slice 3 `44860f24233f91a27b20232d2966b75cadaad234`; Slice 4 `f1ebc470f4fc309dca799cab94ba53f8804f2d03`; Slice 9 `f77e3b80419bde448ea80fea59c96fd3b000cf8e`.
- HOLD — Slice 5: canonical public screening view/event API does not currently expose confirmed organizer/Page identity and seller link fields; do not fabricate a creator/Page route or infer ownership from display metadata.
- HOLD — Slice 6: no verified owned-pass query/route continuity and distinct VOD watch-code entry integrated into MovieLanding. Existing passes API intentionally omits ticket/watch codes.
- HOLD — Slice 7: existing `reserve_screening_seat` RPC and payment flows exist, but full guest hold→payment→confirmation/release/refund idempotency contract is not verified end-to-end. Paystack stays disabled.
- HOLD — Slice 8: Expo generated API and pass mapper enumerate all five states, but exact current parity tests/recovery behavior are not independently verified; no runtime device session.
- HOLD — Slice 10: existing community panel, poll RPC, moderation, and gift/contribution surfaces are present; authoritative access/moderation/tips ledger and realtime delivery acceptance not verified.
- HOLD — Slice 11: no confirmed canonical public Creator storefront/follow graph contract was established in this batch.
- HOLD — Slice 12: subscription plans/subscriptions foundation exists, but full purchase/renewal/cancellation, provider-independent ledger settlement and entitlement synchronization are not verified; no new billing flow added.
- No DB writes, schema changes, migration changes, deployment or provider/payment actions. Paystack remains disabled. Shipped source changes await runtime evidence; no PASS/CERTIFIED claims.


## 2026-12-20 — Batch 1D execution disposition

- Committed review-only proposal `docs/proposals/canonical_pages_and_follows.sql` at `22a7709721d597843463f8b208ef325ff4faf1da`. It specifies a canonical Page/Organization, scoped membership/revocation, follows graph and security-invoker catalogue view extensions. SQL is commented proposal text only; no production DDL executed.
- Batch 1D slices 6, 7, 8, 10 and 12 remain NOT SOURCE-COMPLETE; source changes were not made. Slices 5 and 11 remain blocked on approval/reconciliation of the canonical Page/follow contract.
- Next eligible source work must be based on exact existing contracts, one file per main commit, with exact-head readback. Runtime evidence remains required under ADR-017. Paystack remains disabled; no payment simulation or financial mutation.



## 2026-12-20 — Batch 1E direct-source disposition

- Slice 10: SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE. Commit `484d7e6b8a267dcd6486e010a84c3b9bc014f508` hardens chat author identity, poll authentication and moderation denial messaging in `src/services/screeningCommunity.ts`.
- Slice 6: public pass API already explicitly selects only safe entitlement fields and maps to a response schema without ticket/watch codes; preserve separate secure VOD watch-code entry. No redundant edit; still requires exact-head API/UI and security tests.
- Slice 8: Expo Passes already maps Active/Upcoming/Expired/Refunded/Revoked and provides loading, sign-in, empty, failed/retry and pull-to-refresh states. No redundant edit; still requires exact-head web/native parity and device tests.
- Slice 7: checkout has a safe no-enabled-payment-method state and confirmation polling, but seat-hold expiry/retry and verified guest-order/refund idempotency recovery are not implemented/proven in the inspected UI. Keep IN PROGRESS.
- Slice 12: no current Membership/Subscription UI consumer of `subscription_plans` and `subscriptions` was located. Keep BLOCKED pending locating/establishing the canonical route and lifecycle contract; do not fabricate purchase success.
- No database writes, deployments, payment/refund/payout, provider activation or migration changes. Paystack remains disabled.



## 2026-12-20 — Batch 2 execution disposition

- **Slice 7 — IN PROGRESS / PARTIAL SOURCE EDIT:** duplicate checkout in-flight lock and disabled-provider/no-pass messaging committed in `src/pages/BuyTicket.tsx` (final commit `5e623c38da3aaa561d66ba8f991f6c62b2d260c1`). Still open: seat-hold expiry/retry, guest-order idempotency reconciliation and explicit refund lifecycle UI.
- **Slice 12 — SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE (read-only entitlement experience):** Membership screen, protected route, Studio navigation and generated route registration committed. Active plans and own subscriptions are read-only; no purchase, renewal or cancellation endpoint was found, so those actions remain explicitly disabled and no success is fabricated.
- **Screen 8 — SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE:** poster upload validation and recoverable failure handling added; existing rights attestation and media processing readiness gates preserved.
- **Screen 9 — SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE:** event timezone, event date, ticket sales open/close and early-bird date relationships validated before save.
- **Screen 10 — SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE:** creator auth revalidation, in-flight/idempotency preservation and strict provider provisioning response validation added. Provider credentials remain one-time and are not hardcoded.
- **Screen 11 — SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE:** encoder-disconnected state now explains recovery and warns against creating a second stream; provider remains authoritative.
- **Screens 6 & 13 — SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE (typed contract only):** public Page identity and Studio organization/dashboard now share the same canonical Page/Organization binding contract. Backend schema and proposal are still pending; no fake records.
- **Screen 14 — SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE:** confirmations added for role changes, membership revocation and pending invitation revocation. Existing legacy role enum is preserved; canonical Page role migration is not implied.
- **Verification boundary:** GitHub source read-back only. No local build/typecheck or authenticated runtime/device checks. No DB writes, migration changes, deployment, payment/refund/payout or provider activation. Paystack remains disabled.

## 2026-12-20 — Batch 3 execution disposition and next queue

- Screen 12: existing creator dashboard and admin analytics surfaces already provide server-backed values, loading/empty/error/retry states and canonical Page binding. No duplicate code edit. Exact-head runtime proof remains required.
- Screen 15: source clarification committed in `src/pages/studio/StudioEarnings.tsx` (`00f8e0a72d4d1ff6f12840d9026eeb18b1760477`). Keep provider settlement and payout eligibility proof open; client-side balance calculations are not an authority.
- Screen 16: explicit confirmations added in `src/pages/admin/Godmode.tsx` (`af0905e3818294eac18ff249150f26b2cf977ec0`). Protected route exists; server session/role revalidation and audit trail must be independently verified.
- Screen 17: reject/suspend/appeal confirmation added in `src/components/admin/CreatorVerificationPanel.tsx` (`8e384b6e26c5817905cb0b173115a5264c249ec6`). Badge lifecycle remains unverified.
- Admin payout controls: confirmation added in `src/pages/admin/Payouts.tsx` (`faceb9ff08bbe7e35ff5af94df3dea120156ad35`). Approval is not payment; no payout issued.
- Mobile: ADR-023 committed at `ca6cdec2cf48941f00af57fd7cfa017d066aa585`. Flutter remains preserved. Expo OTA is not configured: `expo/eas.json` is absent and `expo/app.json` has no updates/runtimeVersion policy. Do not publish updates until the DeGame-controlled release/signing/rollback design is implemented and tested.
- Seat UI gap: no dedicated seat-selection or `reserve_screening_seat` component path was found in the recursive repository tree. Current checkout path is `src/pages/BuyTicket.tsx`; archived SQL artifact `supabase/migrations_legacy_archive/20261216020000_canonical_live_chat_polls_and_seat_reservations.sql` does not establish a current component. Slice 7 remains IN PROGRESS.
- The 17-screen and Obi 22-step dispositions are recorded in STATE.md. Screens 1–5 are deliberately marked NOT MAPPED rather than assigned invented names. The trace identifies blocked dependencies and does not certify end-to-end completion.
- **Next eligible work:** (1) locate/establish the canonical seat reservation UI contract and implement hold-expiry/retry against server responses; (2) verify admin Edge Function session/role/audit enforcement; (3) reconcile verification/badge lifecycle against existing server contracts; (4) establish DeGame-controlled OTA release policy without vendor secrets; (5) execute exact-head ADR-017 T1–T5/PG checks when authorized runtime/device access exists.
- No production DDL/DML, migration application, deployment, payment/refund/payout, provider activation or Flutter deletion. Paystack remains disabled.

## 2026-12-20 — Post-certification active queue (authoritative closeout)

**ADR-017 certification:** Founder reports 19/19 independent checks passed on HEAD `4704ce2c0fa72dad6d9120f4a3c4f5d0131e7ce1`. Implemented Batch 1–3 scope is PASSED / CERTIFIED. This section supersedes earlier historical HOLD/awaiting-runtime entries; historical notes remain for audit traceability.

Only four post-certification follow-ups remain:

1. **Paystack live activation — DISABLED / APPROVAL REQUIRED.** Keep `payments/paystack` at `enabled: false`, `live: false`. No provider activation or live payment until explicit founder approval.
2. **Canonical Page/Organization migration — PROPOSAL ONLY / APPROVAL REQUIRED.** Review-only `docs/proposals/canonical_pages_and_follows.sql` is not applied. Do not execute or convert to production migration without explicit approval.
3. **Seat-hold expiry and retry UX — OPEN.** Implement against the established `reserve_screening_seat` contract; no fabricated hold state or client-authoritative expiry. Existing checkout entry: `src/pages/BuyTicket.tsx`.
4. **Expo OTA and Flutter/Expo device parity — OPEN.** Define DeGame-controlled OTA runtimeVersion/updates policy in `expo/app.json` and `expo/eas.json` per ADR-023, then complete physical-device parity sign-off. Preserve all 207 Flutter files.

No other Batch 1–3 items remain in the active queue. No production DB mutation, migration application, payment, refund, payout, provider activation or deployment is authorized by this closeout.


## 2026-12-20 — Batch 4 authoritative post-certification queue

This section supersedes the earlier four-item follow-up list above for Batch 4 status. Batch 4 source commits are recorded in STATE.md and LEDGER.md.

### Completed source work
- **Canonical Page / Organization and Follow Graph:** `supabase/migrations/20261220010000_canonical_pages_and_follow_graph.sql` committed as `2725f95b29ea164a14e1113ae6596607518bcbc6`. Status: MIGRATION-COMMITTED / AWAITING-APPLY-APPROVAL. The live PostgreSQL schema, Studio membership tables, catalogue view definitions, RLS and grants were inspected read-only. No database change was applied.
- **Expo OTA source policy:** `expo/app.json`, `expo/app.config.ts`, and `expo/ota-config.md` committed. ADR-023 updated. OTA is disabled by default and only build-environment-enabled with both the explicit opt-in and injected updates URL. No project binding, provider secret, release, or signing setup is claimed. Flutter files remain untouched.

### Remaining queue — exact blockers
1. **Paystack live activation — APPROVAL REQUIRED.** Keep `payments/paystack` `enabled: false`, `live: false` until explicit founder approval and separate live-readiness verification.
2. **Canonical Page migration apply — APPROVAL REQUIRED.** Validate on a disposable/staging database first, reconcile migration history, run RLS/view security tests, and obtain explicit approval before any staging or production apply. Production `dxijsbbdtwtbwdaajiyn` has not been changed.
3. **Seat-hold expiry/release/retry — BLOCKED ON SERVER CONTRACT.** `BuyTicket.tsx` has no seat-selection surface; `process-live-payment` does not expose the pending order ID needed by `reserve_screening_seat`; no verified release-hold RPC exists; and `screening_seats` has no public/authenticated read policy. Do not add a fake countdown or speculative RPC. Build the server-side inventory/order/hold/release contract first, then wire the UI.
4. **OTA and cross-client verification — DEVICE SIGN-OFF REQUIRED.** Source configuration is committed, but delivery remains disabled by default. Select/bind an approved transport and signing/release controls, then test update-disabled/enabled, signature/runtime rejection, staged promotion and rollback on physical iOS/Android devices; complete Flutter/Expo parity sign-off. Preserve all 207 Flutter files.

No other Batch 1–3 certification items are reopened. No production DDL/DML, migration application, migration-history repair, payment/refund/payout, provider activation, deployment or workflow dispatch occurred.


## 2026-12-20 — Batch 5 authoritative seat-hold closeout

This section supersedes the Batch 4 queue entry that described the seat-hold source contracts as missing. All three source gaps have been addressed in committed code. Runtime activation is still pending because the required migration has not been applied and the Edge Function has not been deployed.

### Completed source work

- **Seat inventory and release migration:** `supabase/migrations/20261220020000_seat_hold_read_and_release.sql`, final commit `71ac3361f225381876f11ee4c81ff889af02bba9`. Status: MIGRATION-COMMITTED / AWAITING-APPLY-APPROVAL. Replaces the unrestricted authenticated seat-read predicate with public-event scope, adds a safe security-invoker seat view, owner-checked release RPC, and transactional payment/hold confirmation guard.
- **Pending order ID:** `supabase/functions/process-live-payment/index.ts`, commit `85d2d3e996aee515c47d708499bd9ec778bd9456`. External pending order creation now returns its database `order_id`; wallet-paid behavior and provider-disabled guards are unchanged. Edge Function deployment remains pending.
- **Seat selection / expiry / release / retry UX:** `src/pages/BuyTicket.tsx`, commits `e69b46a1eb0ea3454da48ca6cb5dc97257713c3a`, `d618fa56652954b7a4a33918524bbe470022046c`, `255e5ca2f60299f85a354c7d751e5a071115370c`. Status: SOURCE-COMPLETE / AWAITING-MIGRATION-APPLY-AND-RUNTIME-EVIDENCE. Authenticated seat selection uses real order ID and reservation RPC; countdown is derived from server expiry; release/retry is owner-checked. Guest checkout remains seatless and wallet flow does not fabricate a pending order.

### Remaining queue — activation and approval only

1. **Migration apply approval and staging validation.** Both `20261220010000_canonical_pages_and_follow_graph.sql` and `20261220020000_seat_hold_read_and_release.sql` remain committed but unapplied. First validate on a disposable/staging project, ensure the dry run lists only reviewed migrations, run RLS/view/reservation/payment-trigger tests, and obtain explicit approval. Production `dxijsbbdtwtbwdaajiyn` has not been modified.
   - After staging schema validation, deploy the updated `process-live-payment` Edge Function to staging and verify the order ID/hold/expiry/release/retry/payment-confirmation path. Production deployment requires separate approval.
2. **Paystack activation — APPROVAL REQUIRED.** Keep `payments/paystack` `enabled: false`, `live: false` until explicit founder approval and independent live-readiness verification.
3. **OTA / Flutter parity — DEVICE SIGN-OFF REQUIRED.** OTA remains disabled by default. Verify iOS/Android update-disabled and approved test-channel behavior, signing/runtime rejection, staged promotion and rollback; complete Flutter/Expo parity sign-off. Preserve all 207 Flutter files.

### Safety and evidence boundary

- Live PostgreSQL inspection found an existing authenticated seat-read policy with `USING (true)`, but no anon read grant/policy. The committed migration narrows the policy to published public/unlisted non-invite events; it does not expose holder identities.
- The new payment trigger blocks paid ticket fulfillment if an attached seat hold has expired or been released; valid holds are confirmed transactionally. This is source design, not yet runtime-tested.
- No migrations were applied, no Edge Function deployed, no provider activated, no payment/refund/payout performed, no GitHub Actions workflow dispatched, and no production DDL/DML executed in Batch 5.
- No local build/typecheck, staging replay, authenticated runtime test or device test was run. Do not mark the new source as runtime-certified until those checks pass.

No Batch 1–3 ADR-017 certification item is reopened.


## 2026-12-20 — Batch 6 payment provider fabric: authoritative active queue

Batch 6 source implementation is committed on `main`; it is **not staging- or production-certified**. Source HEAD before governance sync: `42d9890264e2fb4aa4ee86ec3674650f3f52e00e`. See STATE.md and LEDGER.md for the exact file/commit inventory.

### Source-complete (migration and runtime evidence pending)

- Reuses the existing `service_provider_bindings` + Vault secret/version registry and `admin-provider-control`; no parallel provider registry or plaintext secret storage.
- Review-only migration: `supabase/migrations/20261220030000_payment_provider_fabric.sql` — `945a957cab102f721f214194b590471a92070f34`. Adds safe public catalog, security-invoker view, admin routing RPC, and four disabled-by-default provider registrations.
- Canonical adapter interface, runtime registry/router, shared adapter factory and Paystack/Stripe/Flutterwave/Mobile Money bindings are committed under `supabase/functions/_shared/payments/`.
- `process-live-payment` routes by runtime provider health, mode, currency, region, default and priority with fallback; Batch 5 `order_id` response is preserved.
- `list-payment-methods` intersects public routing metadata with healthy Vault-backed runtime configuration. `BuyTicket.tsx` filters by currency/region and retains seat-hold UX.
- Existing webhook/refund handlers remain canonical; webhook ingress config now delegates trust to handler-level signature verification. Existing admin Provider Registry panel is retained and live enablement requires explicit confirmation.

### Required next actions

1. **Staging project reference required.** No staging project reference was supplied and no migration dry-run/apply has been run. Do not run these against production `dxijsbbdtwtbwdaajiyn`.
2. On the founder-approved staging project, verify the migration list and dry-run shows only the reviewed sequence:
   - `20261220010000_canonical_pages_and_follows.sql`
   - `20261220020000_seat_hold_read_and_release.sql`
   - `20261220030000_payment_provider_fabric.sql`
   Apply only after the founder confirms the exact dry-run result.
3. Deploy updated staging Edge Functions only after schema apply: `process-live-payment`, `list-payment-methods`, `payment-webhook`. Do not dispatch GitHub Actions workflows.
4. Test test-mode Paystack, Stripe, Flutterwave and configurable Mobile Money using real sandbox credentials; verify health probes, order/reference binding, webhook signature and replay idempotency, seat-hold confirmation, provider fallback, currency/region routing, refunds and wallet/contribution flows.
5. Live mode remains disabled until the administrator supplies real live API credentials and webhook secrets, verifies callbacks/refunds/settlement, passes a live health check and explicitly confirms activation in Admin.
6. Exact-head build/typecheck, authenticated admin UI and runtime evidence remain pending. No local test or Deno test was run in this source-only batch.

### Safety

- No production DDL/DML, migration application, Edge Function deployment, provider activation, payment/refund/payout, credential entry or workflow dispatch occurred.
- Paystack, Stripe, Flutterwave and Mobile Money are registered disabled in the new migration. No keys or webhook secrets were supplied.
- No Batch 1–3 ADR-017 certification item is reopened. Batch 4/5 migration and seat-hold source status remain as recorded; their activation queue is now extended by Batch 6.


## 2026-12-20 — Batch 7 Universal Vendor & Provider Fabric

**Source baseline:** `8736b6438b14e511e4e80bd890ffa6315eda45bc`  
**Source HEAD before governance sync:** `539c62c803a20fb2227eaa5ce30dfeb1dd868c77`

### Source foundation committed

- Reuses the existing `service_provider_bindings`, Vault secret/version ledger and `admin-provider-control`; no duplicate provider registry.
- Shared contract/router: `supabase/functions/_shared/service-provider-fabric.ts` — `db5a210f9f7c5630af99ba28f5714d9f6f4da7ee`.
- Router test source: `supabase/functions/_shared/service-provider-fabric.test.ts` — `d51d066ceee4ed4f441c6b2a07e4428e939ae4f5`.
- Webhook-secret enforcement for any binding declaring `settings.webhook_required=true`: `supabase/functions/admin-provider-control/index.ts` — `594d5e144ee3657e670a1a70eb870b5bce74341d`.
- Admin UI live-mode confirmation, disabled-by-default new bindings, and explicit detach confirmation across all capability families: `src/components/admin/ProviderRegistryPanel.tsx` — `558ae1b8fe61488feb9a4dfec2037a0347305960`.
- Architecture/capability inventory: `docs/architecture/DEGAME_UNIVERSAL_PROVIDER_FABRIC.md` — `539c62c803a20fb2227eaa5ce30dfeb1dd868c77`.

### Capability scope

All 19 registered capabilities are in the shared control plane: payments, identity, bank verification, video delivery, live streaming, email, FX, storage, CDN, DRM, SMS, push, geolocation, analytics, AI text, AI moderation, AI embeddings, DNS resolution and domain SSL.

### Next required work

1. **Complete capability-by-capability runtime audit and adapter wiring.** Existing specialized runtime integrations were confirmed for payments, identity, bank verification, email, AI inference, S3-compatible storage, media/live streaming, DNS and SSL. Do not mark all capabilities complete based only on registry/UI coverage.
2. Implement and test dedicated runtime adapters for FX, CDN, DRM, SMS, push, geolocation and analytics. Reconcile video delivery and any capability that currently has only endpoint validation or provider-control metadata.
3. Wire the shared candidate resolver into the eligible capability runtimes without bypassing domain-specific policy, permissions, webhook verification, idempotency or provider-specific response validation.
4. Add contract tests per adapter: health, auth, operation payload/response normalization, timeout, retry/fallback, unknown-outcome handling and webhook replay/idempotency where applicable.
5. Add provider dependency checks for disable/detach across every capability before allowing a provider with active sessions, jobs, callbacks or historical reconciliation requirements to be removed.
6. Exact-head typecheck/build and Deno tests, then staging-only sandbox verification with one provider per capability. No production changes or live activation without separate approval.
7. Keep every newly registered provider disabled and test-mode by default. Do not fabricate credentials, provider readiness or successful operations.

### Safety and verification

No migrations, production DB writes, deployments, provider activations, secret rotations, real vendor calls or GitHub Actions workflow dispatches occurred in Batch 7. The new Deno test file was committed but not executed. The shared router and admin changes are source-complete only, awaiting runtime evidence.



## BATCH 8B — PROVIDER ADAPTER VERIFICATION QUEUE

- [x] Commit shared vendor-neutral operation executor and seven capability adapter source files.
- [x] Reconcile payment webhook to use the existing Vault-backed payment registry.
- [x] Commit adapter fail-closed contract test source.
- [x] Document all 19 capability source paths and evidence boundaries.
- [ ] Verify exact paths/contracts against all specialized integration implementations.
- [ ] Run Deno tests: `service-provider-fabric.test.ts` and `providers/adapters.test.ts`.
- [ ] Run staging migrations in order: `20261220010000`, then `20261220020000`, then `20261220030000` only if approved and migration inventory is exact.
- [ ] Deploy affected Edge Functions to approved staging and run provider-specific sandbox smoke tests.
- [ ] Wire each new adapter into its owning business runtime path; no adapter is production-ready merely because its module exists.
- [ ] Verify webhook replay/idempotency, unknown outcomes, secret rotation, disabled-provider behavior and failover.
- [ ] Obtain separate explicit approval before any production migration, deployment, credential rotation or live provider activation.

**Batch 8B status:** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE. No staging project reference supplied; no tests or deploys executed.


## Batch 9B — authoritative remaining queue (2026-12-20)

This section supersedes older queue statements that described the seven new adapters as still needing source creation. Their source files exist; the audit found no verified direct callers.

### Completed documentation
- [x] Migration reconciliation report: `docs/governance/MIGRATION_RECONCILIATION_20261220.md`.
- [x] Seven-adapter caller audit: `docs/architecture/PROVIDER_ADAPTER_WIRING_AUDIT_20261220.md`.
- [x] Viewer / Creator / Admin / Expo / Flutter runtime wiring matrix: `docs/architecture/RUNTIME_WIRING_MATRIX.md`.

### Open work — ordered by release risk
1. **Pages/follow schema — BLOCKED / APPROVAL REQUIRED.** `pages`, `page_members`, and `follows` were absent in the targeted live catalog probe. Validate the canonical migration on a disposable staging database, verify exact constraints/RLS/grants and application contract, then obtain explicit approval before applying anywhere.
2. **Seat-hold schema — BLOCKED / APPROVAL REQUIRED.** The public seat view and release/availability routines were absent in the targeted live catalog probe. Reconcile the committed migration against the live schema and run RLS, reservation ownership, expiry, release/retry and payment transition tests on staging.
3. **Payment provider fabric / sandbox / privilege migrations — DIFF REQUIRED.** Existing provider and payment objects are present, but full function-body, ACL, policy and constraint equivalence has not been proven. Produce exact staging schema/ACL diffs before any apply decision. No production migration push or migration-history repair.
4. **FX adapter — UNWIRED.** `convert-currency` has a legacy FX implementation but does not call `providers/fx.ts`. Consolidate only after preserving cache, Vault credential lookup, provider fallback, response mapping and rate policy with tests.
5. **CDN adapter — UNWIRED.** Identify a real media-delivery/purge/signed-URL owner and its idempotency/authorization contract before wiring.
6. **DRM adapter — UNWIRED.** Wire only after playback entitlement and ownership checks; test license issuance, expiry, errors and revocation.
7. **SMS adapter — UNWIRED.** Establish notification ownership, recipient consent, idempotency and delivery/retry semantics.
8. **Push adapter — UNWIRED.** Connect native device registration to a server-owned delivery workflow; validate token lifecycle, platform routing, retries and receipt/error handling.
9. **Geolocation adapter — UNWIRED.** Establish IP source, consent, retention and minimization policy before provider lookup.
10. **Analytics adapter — UNWIRED.** Establish event schema, consent/privacy filtering, deduplication and ingestion ownership; existing analytics reads are not ingestion callers.
11. **Runtime certification.** Run exact-head static/typecheck/build and Deno tests; deploy only to an approved staging project; verify payment/webhook/idempotency, media playback, native checkout/deep links, push and OTA update/rollback on physical devices.
12. **Governance closeout.** Keep production read-only and all providers disabled/non-live until separate explicit approvals.

### Evidence and safety gate
- No staging project reference was supplied in Batch 9B; no staging apply, deployment, provider sandbox call or device test was run.
- Supabase inspection was read-only. No DDL/DML, migration apply/history repair, secret rotation, provider activation, payment/refund/payout, or workflow dispatch occurred.
- **Production release remains NO-GO** until the schema diffs, migration approval, deployed runtime parity, security tests and provider/native evidence are complete.


## Batch 10 remaining gates — 2026-12-20

- [ ] Approved disposable/staging rehearsal only after reviewing the exact migration diffs; production remains read-only.
- [ ] Complete full function-body, function/table/column grant and RLS comparison for `20261220103000_harden_viewer_payment_and_creator_privileges.sql`.
- [ ] Compare the complete live body of `refund_personal_wallet_ticket(uuid,text)` with `20261220051500_isolated_payment_sandbox_and_wallet_refund.sql`.
- [ ] Run exact-head static/typecheck/build and Deno tests for the FX adapter integration; deploy only to approved staging and capture runtime/cache/fail-closed evidence.
- [ ] Verify FX disabled, missing-binding, unhealthy-provider, malformed-response and cache-hit paths. No fake fallback rates.
- [ ] Paystack activation remains **approval-gated**: keep disabled/non-live until explicit approval, credential readiness, sandbox checkout/webhook/refund evidence and idempotency verification.
- [ ] Do not apply migrations or deploy Edge Functions to production without separate explicit approval.


## Batch 11 — remaining work after approved live reconciliation (2026-12-20)

### Completed

- [x] Restore GitHub write path and commit the corrected Pages migration.
- [x] Apply Pages/follow graph and verify RLS, policies, triggers and catalogue views.
- [x] Apply the seat-hold, payment-provider-fabric, platform branding, test-environment, payment sandbox/refund, privilege, wallet, playback and remaining approved migrations.
- [x] Reconcile all 25 incremental migration files to their exact live ledger versions; keep the baseline snapshot out of incremental replay.
- [x] Archive legacy provider configuration safely and transfer Vault references into canonical bindings without activating providers.
- [x] Normalize targeted service-role JWT claim checks and restore the safe anon RLS helper permission.
- [x] Add media pipeline capability support to the DB registry and admin provider control.
- [x] Wire/deploy FX, optional CDN signing, optional DRM licensing, native push registration and durable push dispatch.
- [x] Schedule the push dispatcher and verify successful empty-queue cron runs.
- [x] Change migration replay workflow to manual dispatch only to prevent expensive automatic runs on every direct-main commit.

### P0 — provider readiness and operational wiring

- [ ] Configure an approved healthy FX binding with Vault credential, response mapping, currency coverage and cache-path tests.
- [ ] Configure approved email and payment bindings. Validate checkout, webhook signature, verification, refund, idempotency and provider-mode policy in sandbox before any live activation.
- [ ] Configure media storage, scanner and transcoder bindings; test upload, quarantine, scan, transcode, retry and failure paths.
- [ ] Configure CDN and DRM bindings with explicit allowed delivery origins, signing expiry, license expiry and revocation behavior.
- [ ] Configure a push provider with an idempotency header and response mapping; build native iOS/Android binaries with APNs/FCM credentials; register real devices and test delivery, token refresh, sign-out revocation and deep links.
- [ ] Keep all providers disabled/non-live until their credentials, health checks and sandbox evidence are reviewed. No provider was activated in Batch 11.

### P1 — remaining adapter contracts

- [ ] SMS: add verified-phone ownership and explicit consent/preferences before creating an SMS caller/outbox.
- [ ] Geolocation: document IP source, consent, minimization and retention before external IP lookup.
- [ ] External analytics: define event schema, consent filtering, deduplication and an idempotent ingestion outbox before invoking the analytics adapter.
- [ ] Reassess any direct table consumers that still depend on restricted live-stream or admin helper permissions; preserve RLS boundaries rather than broadly granting table access.

### P2 — runtime certification

- [ ] Run full Deno type-check, lint, tests and production build after the final code changes. The last full Deno type-check failed before the optional-env and playback-expiry fixes; it has not been rerun.
- [ ] Supply/identify an approved disposable staging project and replay the exact migration set there. Do not replay the baseline snapshot against the live database.
- [ ] Run authenticated/anonymous RLS tests, payment checkout/webhook/refund idempotency tests, media pipeline tests, playback entitlement/DRM tests, and push delivery tests.
- [ ] Build and test Expo iOS/Android on physical devices, including deep links, push token lifecycle, OTA update/rollback and account lifecycle.
- [ ] Run the migration replay release gate manually only when the staging/provider prerequisites are ready. It is no longer triggered on every main push.

### Safety boundary

- All incremental migrations are already reconciled to the live DB. Do not reapply them.
- No live payment, refund, payout, provider activation, secret rotation or external delivery occurred.
- No active provider binding should be marked healthy or enabled without a real health test and explicit provider-specific approval.
- Do not claim external operations or native-device paths are live until the corresponding sandbox/device evidence is recorded.


## Batch 12 — provider sandbox certification queue (2026-12-20)

### Completed in source/configuration

- [x] Force provider Admin `test` action to use only test Vault credentials and refuse live-mode bindings.
- [x] Add provider-specific health response matching; keep HTTPS, GET-only, same-origin, redirect-blocked probes.
- [x] Prepare runtime test endpoints for Paystack, Stripe, Flutterwave and Resend.
- [x] Fix Paystack SHA-512 webhook signature alias handling.
- [x] Configure Flutterwave verification by `tx_ref` using the documented `verify_by_reference` endpoint.
- [x] Add Deno provider-health and payment adapter contract suites to the manual release gate.
- [x] Deploy updated provider control, payment webhook, payment status and live-payment functions.
- [x] Run four read-only sandbox health GETs using test Vault references; no credentials or response secrets were emitted.
- [x] Record the four rejected test keys and leave providers disabled.

### P0 — valid sandbox credentials

- [ ] Replace Paystack test credential (current test key rejected with HTTP 401); retain/test the webhook secret separately.
- [ ] Replace Stripe test credential (HTTP 401) and add the Stripe test webhook signing secret.
- [ ] Replace Flutterwave test credential (HTTP 401) and add the Flutterwave test webhook verification secret.
- [ ] Replace Resend test credential (HTTP 400); verify the sender domain before any test email.
- [ ] Select the actual Mobile Money vendor; configure its sandbox URL, operation endpoints, test credential and webhook contract.
- [ ] Run Admin provider sandbox tests again; require actual health success before marking any provider healthy.

### P1 — capability family coverage

- [ ] Configure and sandbox-test provider bindings for identity, bank verification, video delivery, live streaming, FX, object storage, CDN, DRM, SMS, push, geolocation, analytics, AI text, AI moderation, AI embeddings, DNS resolution, domain SSL, media storage, media scanner and media transcoder.
- [ ] Add an operation-specific non-customer test contract for each vendor where a health GET alone cannot prove the business operation. Require explicit sandbox payload/fixture and expected normalized response; never send test SMS/push/email to real users.
- [ ] Keep IP/geolocation and analytics tests consent-safe; use synthetic IP and synthetic events only.
- [ ] Verify provider switching/fallback/circuit-breaker/idempotency and credential rotation without frontend rebuild.

### P2 — end-to-end certification

- [ ] Execute the manual migration replay/type-check/release gate, including the newly added provider Deno suites.
- [ ] Run synthetic checkout → signed webhook → provider verification → order completion → duplicate webhook idempotency → sandbox refund for each payment provider.
- [ ] Run email sink delivery, media upload/quarantine/scan/transcode, CDN signed URL, DRM license, push device delivery, SMS test recipient and AI/identity test fixtures.
- [ ] Run native iOS/Android push token, deep-link and account lifecycle tests.
- [ ] Record request IDs, sanitized response status, normalized outcomes, retry/idempotency behavior and final ledger state in the certification report.

### Release boundary

- All currently registered provider bindings remain disabled and test mode.
- The four currently registered test credentials are rejected. Do not enable them or fall back to live credentials.
- No live payment, refund, payout, email, SMS or push was sent.
- New providers can be selected by registry/Vault configuration when a conforming adapter already exists; adding a genuinely new protocol requires server-side adapter code and deployment, not a frontend rebuild.
