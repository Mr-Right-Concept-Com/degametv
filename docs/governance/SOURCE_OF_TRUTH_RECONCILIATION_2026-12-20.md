# DeGame — Authoritative Source-of-Truth Reconciliation

**Status:** ACTIVE CURRENT-STATE OVERLAY — 2026-12-20  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch:** `main`  
**Last code-source HEAD (later commits are documentation-only):** `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`  
**Product:** DeGame  
**Canonical runtime origin setting:** `https://degame.tv` (read back from the canonical database)  
**Production certification:** NOT GRANTED  
**Current execution:** Baseline/control reconciliation recorded; Stage 2 viewer journey programme activated on independent, non-destructive slices. Migration history remains blocked/unreconciled.

> This overlay supersedes stale current-status claims in earlier snapshots. It does not rewrite historical records. The complete source/route/client/database inventory is `docs/product/DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md`. Existing Constitution, accepted ADRs, Master Product Specification and detailed contracts remain the product authority.

## 1. Authority and operating rules

1. Product Constitution.
2. Accepted ADRs, including ADR-017 verification and ADR-021 live-database-first development.
3. Master Product Specification and detailed domain contracts.
4. Design System and reference acceptance.
5. Verification Protocol.
6. This dated overlay + QUEUE for current status and execution order.
7. STATE for blockers, LEDGER for append-only evidence, NAV_MAP for topology.
8. Master Prompt/AGENTS for execution procedure, subordinate to accepted controls.

No screen, route, commit, migration file, workflow, API, deployed function or provider binding proves a completed feature without the applicable user journey and ADR-017 evidence.

## 2. Exact current source baseline

- Last code-source HEAD: `b585aa2fcb45fe0c382a9e329a98594a3829a0d5` (later commits update governance documents only).
- The 19 December 11-slice batch is closed. Workflow `50532192030` succeeded for TanStack route generation, import inventory, lockfile/clean install, production build, TypeScript, Nitro SSR/PWA smoke and authenticated-navigation Playwright E2E.
- Feature-specific T4/T5 remains open for checkout/payment return, My Seats, content error/not-found, dashboard identity switching, team permissions, payout/refund ownership, accessibility and live encoder journeys.
- The current repository has 82 `src/routes/**` route files and six public API route files. The complete path inventory is in the 2026-12-20 product inventory.
- Existing 17-screen route audit is still source-level and retains PARTIAL/GAP dispositions. None of the 17 screens is certified complete by this overlay.

## 3. Live database — direct read-only evidence

Connected canonical project: `dxijsbbdtwtbwdaajiyn`, status `ACTIVE_HEALTHY`, PostgreSQL 17.6.

| Evidence | Current read-back |
|---|---:|
| Public tables | 88 |
| Public tables with RLS | 88 |
| Public RLS policies | 135 |
| Public SQL functions | 127 |
| Public non-internal triggers | 40 |
| Live migration ledger | 283 records |

- `platform_settings.public_site_url` reads `https://degame.tv`; this is configuration only. DNS, TLS, public reachability, routing and deployment remain unverified.
- The canonical `user_ticket_entitlements` view exists and unions screening-ticket and live-ticket rows. It exposes `source_type`, `screening_id`, `stream_id`, `ticket_type`, `ticket_code`, payment/entitlement status, validity and revocation fields. It does not expose `watch_code`.
- No production DDL, migration repair, history mutation, reset, provider activation, payment, refund, customer communication or financial data mutation was performed.

## 4. Migration state — blocked, not repaired

- Repository contains 286 SQL files: 8 under active `supabase/migrations/` and 278 under `supabase/migrations_legacy_archive/`.
- Live ledger contains 283 records.
- Duplicate local timestamp prefixes: `20261118133000`, `20261118140000`, `20261118150000`.
- Filename/prefix and migration-name comparison shows timestamp/name drift and unmatched candidates. The connected migration-list interface returns only version/name metadata, not remote SQL bodies or content hashes. Exact normalized hash reconciliation therefore remains BLOCKED / NOT RECONCILED.
- Do not infer which historical SQL has or has not been applied from file names alone. Preserve every historical file and the live ledger. No `db push`, repair, reset, rename, reorder, archive mutation or production DDL.
- Under ADR-021, this migration-history blocker does not stop independent, safe viewer work. A database-dependent slice may proceed only after its exact live schema, grants, RLS and canonical contract are read back; any needed migration must be reviewed, forward-only, applied with that slice and immediately verified.

## 5. Edge Functions and provider state

- Supabase reports 51 deployed Edge Functions, all ACTIVE.
- Repository has 51 function source directories (excluding shared helpers); slug counts match. Source/deployed code-hash parity and per-function runtime behavior are not proven.
- The only current non-removed provider binding observed is `payments/paystack`, disabled, non-live, health unknown, priority 10. No provider is certified operational or authorized for activation by this read-back.
- Shared adapters exist for payment checkout/refund/verification, email, storage, provider health and AI inference. Legacy consumers and provider-specific SQL debt still require inventory/reconciliation.
- All provider/hosting/storage/DNS/media/AI/payment vendors remain replaceable behind capability contracts. No hardcoded vendor, endpoint, SDK, wire format, project ID or credential assumptions in domain logic.

## 6. Web and viewer defects confirmed in source

- `GET /api/public/passes` currently reads `screening_tickets` only; it omits live-ticket rows available through the canonical entitlement view.
- The web Viewer Dashboard / My Seats path historically reads `screening_tickets` only; reconcile it with the same canonical entitlement contract.
- Do not substitute `ticket_code` for a missing VOD `watch_code`.
- `GET /api/public/whats-on` and `GET /api/public/events/:id` have current source implementations using `public_screenings_catalog`. A historical `/api/public/whats-on` 500 was observed at an earlier commit; current runtime has not been re-proven. Do not report either the old failure or a fix as current without a fresh runtime test.
- Checkout and payment-return source exists but the complete guest purchase → provider-confirmed payment → idempotent pass → receipt → claim/recovery → entry journey is not certified.
- Guest VOD email delivery, guest live no-login entry, unified live-room chat/moderation, Page storefront, badge/milestone/affiliate systems and provider-backed live/record/replay remain open or unverified.

## 7. Expo and Flutter

- Expo app has 169 files and 10 route/layout files. Main screens include What's On, event detail, sign-in, reset-password, account and passes. The existing Supabase Auth client is used.
- Native event purchase currently hands off to the configured public web checkout; native payment checkout is not complete.
- `expo-notifications` is installed, but remote push registration and delivery are not proven.
- Inherited Lovable naming remains in the generated API client, `expo/lib/lovable-api.ts`, API version file, root layout preview components and `EXPO_PUBLIC_LOVABLE_API_URL`. No Lovable SDK dependency was proven, but DeGame ownership/provider neutrality of the transport is incomplete.
- `expo/eas.json` was not found and `expo-updates` is not in the Expo package dependencies. DeGame-controlled OTA is not implemented/verified.
- A separate Flutter app remains under `native/` (207 files). Reconcile its supported role against Expo before extending both.
- Native build, physical-device, deep-link, remote push, playback, checkout, signing and release acceptance remain NOT TESTED or NOT IMPLEMENTED.

## 8. Execution order

### Stage 1 — Baseline reconciliation
Baseline snapshot and control reconciliation have been recorded in the current inventory and governance documents. The following Stage 1 items remain explicitly open: exact migration-content mapping; full route-component acceptance across all 82 route files; complete Expo source/device audit; runtime/public-domain tests; deployed/source Edge Function content parity; provider adapter behavioral proof. Do not represent these as complete.

### Stage 2 — Viewer journeys (active)
**DEG-VIEWER-001 source implementation:** web My Seats and Expo Passes now read canonical live entitlements from `user_ticket_entitlements`; the Expo response supports active/upcoming/expired/refunded/revoked states and omits ticket/watch codes. Existing VOD watch-code resolution remains separate.

- **T1:** source read-back PASS.
- **T2:** workflow `50571455108` rerun SUCCESS on checkout `ce376dacb8e7338eb3a8cd9f60e6db37a6cae20d`, which contains code-source HEAD `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`. Production build, TypeScript, Nitro SSR/PWA smoke and authenticated-navigation Playwright E2E (1 passed) all PASS.
- **T3/PG:** read-only view check PASS: `security_invoker=true`; authenticated SELECT true; anon SELECT false. No schema/data writes.
- **T4/T5:** NOT TESTED. Entitlement view has zero rows; no real/synthetic ticket was created.
- **Runtime constraints:** public catalogue has five screenings, all past and zero upcoming. Current payments binding is disabled/non-live/health unknown. No test charge or fake success.
- **Guest live claim:** current `LiveGuestClaim` requires sign-in and `authorize-live-playback` requires an authenticated user. Whether accountless live entry is required remains an open product acceptance decision; do not bypass the canonical claim/entitlement contract.

Next: re-prove discovery/event runtime; then guest checkout/payment/receipt/claim/entry and live/replay. These T4/T5 journeys cannot close until upcoming event data and an approved, operational provider capability are available.

### Stage 3 — Creator Studio
Creator onboarding, verification, dashboard, content creation, event creation, publishing, Pages, team permissions, live broadcasting, earnings and withdrawals. Reuse canonical identity, Studio, rights/QC, Page and ledger contracts.

### Stage 4 — Canonical live entertainment
One live-room implementation for discovery, countdown, lobby, ticket/access gate, playback, chat, moderation, polls, gifts, recording, replay and settlement. M06/M07 are one implementation.

### Stage 5 — Native mobile
Continue Expo; remove inherited Lovable assumptions carefully; complete native checkout/passes/playback/live, remote push, deep links, Creator/Partner, OTA and iOS/Android release/device acceptance. Resolve Flutter coexistence.

### Stage 6 — Platform operations
Provider Fabric/Vault, Admin/God Mode, verification queue, financial controls, domain management, notifications, observability and operational security.

### Stage 7 — Acceptance and launch
ADR-017 T1/T2/T3/T4/T5 + PG, accessibility, security, performance, resilience, backup/restore, financial reconciliation and production-domain certification. No production GO while critical journeys/providers remain unverified.

## 9. Verification and safety

- T1 exact source/commit read-back.
- T2 applicable lint/type/dependency/unit/build/security checks.
- T3/PG direct PostgreSQL schema, grants, RLS, policies, constraints, triggers, routines and isolation evidence.
- T4 real functional/API/authenticated positive, denied, failure, retry, idempotency and cross-tenant journeys.
- T5 actual runtime/device execution.
- A skipped check is NOT TESTED; an unavailable dependency is BLOCKED; partial evidence is PARTIAL. Never call these PASS.
- Main-only, focused commits. Inspect workflow triggers and cost impact before code pushes. No duplicate broad CI dispatches.
- Preserve one canonical identity, ticket/pass, entitlement, wallet and immutable ledger.
- No destructive/irreversible database operation, financial test mutation, customer communication, payment/refund or provider activation without specific approval and a documented safe plan.


## 2026-12-20 continuation addendum — Stage 1/2

The following addendum supersedes older statements in this overlay that still describe the unified pass read path as a known unimplemented gap.

- Current source uses `user_ticket_entitlements` for `GET /api/public/passes` and web My Seats. Native Passes uses the generated API contract. This is source-level implementation, not complete ticket lifecycle acceptance; T4/T5 remain untested.
- Added `tests/fixtures/demo-catalogue.ts` with isolated, clearly labelled demo records for premiere, concert, sports, community and live events. Added `tests/e2e/demo-catalogue-journeys.spec.ts` for public discovery and checkout-route navigation. Fixtures are browser-intercepted only; they are not database seed data and cannot be mistaken for production catalogue rows.
- Updated `.github/workflows/tanstack-dependency-preflight.yml` to include the demo spec and fixtures. No workflow run matching these commits was visible at record time; no T1/T2 result is claimed for this new test harness.
- Connected DB read-only recheck: 5 published screenings, 0 upcoming, 0 lifecycle-live. The payment provider binding remains disabled/non-live/health unknown. No production data, migration, provider, payment or communication mutation was performed.
- Stage 1 remains open: full 82-route source-level acceptance, Expo/device audit, deployed/source function behavioral parity, exact remote migration SQL/hash mapping and current runtime/provider proof are incomplete.
- Stage 2 remains partial: catalogue API source exists and demo journey coverage is authored but not run. Real checkout, provider confirmation, idempotent pass issuance, receipt, guest claim/recovery and protected entry remain unverified/blocked.
- Do not proceed to Stage 3/4/5/6/7 under a false completion state. Stage 3+ may be prepared only where independent and explicitly non-dependent; the ordered programme still requires Stage 1/2 closure before declaring the gates passed.
- Current main HEAD at addendum preparation: `e8586cfff453e184870b868b2b37beec98a73196` (governance commit; product source commits listed in LEDGER).


## 2026-12-20 execution continuation — deployment/isolation audit and live recheck

**Repository read-back:** the governance-only updates and workflow cost correction are now on `main`. Latest execution-control commits: `c042ac21dcd7b9eace2b247677423d638bd9e25f` (root AGENTS ADR-021/022 reconciliation) and `016f2b1e015785b1d26607e9f6003dfcf5fa4adf` (remove the TanStack preflight workflow's self-trigger on edits). These are governance/CI changes, not Stage 1/2 product completion evidence.

### Production versus isolation boundary

- The repository currently has two GitHub workflows. `migration-replay-reconciled.yml` starts a local Supabase/PostgreSQL stack, explicitly fails if remote database credentials/URLs are present, replays migrations with `--local`, runs local SQL lint/tests and stops the local stack. This is an isolated test workflow; it is not a production deployment/runtime dependency.
- The root `package.json`, `expo/package.json` and `bun.lock` were inspected: no PGlite package/reference was found in those manifests/lockfile. This is not a claim that every source file has been exhaustively searched; repository code search returned incomplete results. No PGlite runtime dependency was identified in the inspected production manifests or the two workflows.
- The TanStack preflight supplies a placeholder Supabase URL/key only to its Playwright job. It is not production runtime configuration. Its workflow-file self-trigger path has been removed; workflow edits now require manual dispatch rather than triggering a full build automatically.
- No repository-owned production deployment workflow was found in the complete Git tree. DeGame is linked to a Vercel project externally. The current Vercel project reports `live=false`, SSO protection enabled, only generated Vercel aliases, and no `degame.tv` project domain. Its latest production-target deployment is CANCELED with the Vercel ignored-build-step error reference. This is a deployment-path blocker; no deployment or Vercel configuration was changed during this audit.

### Current canonical database read-only evidence

- PostgreSQL 17.6; migration ledger count 283.
- Public catalogue: 5 published rows, 0 future rows, 0 lifecycle-live rows, 0 cancelled rows.
- `user_ticket_entitlements`: 0 rows; view option `security_invoker=true`.
- Provider registry: only `payments/paystack`; disabled, non-live, health `unknown`, not removed.
- No DDL, migration, migration-history, provider, payment, ticket, entitlement, customer or financial data mutation was performed.

### Deployed Edge Function inventory

- Supabase reports 51/51 Edge Functions ACTIVE.
- Canonical `main` contains 51 `supabase/functions/<slug>/index.ts` entrypoints; set comparison found no missing or extra slugs.
- This proves inventory/slug parity only. Deployed bundle SHA-256 versus repository source/dependency hash parity and per-function behavior remain NOT VERIFIED.

### Stage 1/2 disposition

- Stage 1 remains OPEN: full source-level acceptance of all 82 web route components; full Expo source/device acceptance; exact migration SQL/hash mapping; deployed/source Edge Function hash and behavior parity; provider adapter behavior; production deployment/domain/runtime verification.
- Stage 2 remains PARTIAL: web and Expo pass listing source uses the canonical entitlement view; public event/catalogue API source is present; demo catalogue E2E fixtures are isolated browser interceptions only and remain unexecuted. The live catalogue has no upcoming/live events, the entitlement view has no rows, and the only payment binding is disabled. Real checkout, provider confirmation, pass issuance, receipt, claim/recovery, protected live entry and replay cannot be certified without approved test-mode provider readiness and suitable event data.
- Do not advance the stage gate by treating source presence, inventory parity, CI, isolated fixtures or an empty live dataset as journey completion. Continue independent safe work, but do not claim Stage 1/2 closed or production certified.


## 2026-12-20 follow-up — exact Edge Function entrypoint parity and viewer discovery fix

- **Edge Function inventory:** a fresh Supabase list reports 51 deployed functions, all 51 ACTIVE. A recursive Git tree read at current `main` reports 51 `supabase/functions/<slug>/index.ts` entrypoints; deployed and repository slug sets match exactly (no missing/extra slugs).
- **Entrypoint source parity:** each of the 51 deployed function entrypoint contents returned by Supabase `get_edge_function` was compared byte-for-byte as text with its corresponding `main` source file. Result: **51/51 exact entrypoint text matches**. This closes the entrypoint-content mismatch question only. It does not prove compiled bundle hash reproducibility, shared dependency-file parity for every function, provider behavior, or deployed runtime behavior; those remain NOT VERIFIED.
- **Viewer discovery fix:** `src/routes/api/public/whats-on.ts` commit `1172e30449c0fefdb13c03eac9281c7221e5759b` queries live broadcasts independently of the 12-hour recent-premiere window and de-duplicates live rows from upcoming/past results. Exact file read-back blob: `1420c3e7efe8472bb0ce911e7beead41435adaab`.
- **E2E harness correction:** workflow `50583637733` passed build, TypeScript and Nitro SSR/PWA smoke, but its demo-catalogue Playwright spec failed because a text locator matched multiple rendered instances (strict-mode ambiguity). `tests/e2e/demo-catalogue-journeys.spec.ts` was corrected to use the first matching visible text node in commit `7af68d6cfaa78aac78e0b6fa210a86e855121e8b`; exact read-back blob `f4604cb90ca96176859d127ee3e73c45cbbf45aa`. Follow-up workflow `50583853822` was queued at the time of this addendum; no pass is claimed.
- **Canonical DB read-back:** the public catalogue currently has 0 active live rows, 0 upcoming rows, and `user_ticket_entitlements` has 0 visible rows. Payment provider remains disabled/non-live. No production DDL, data, payment, provider or customer mutation.
- **Stage disposition:** Stage 1 remains OPEN: complete 82-route component acceptance, full Expo project/device verification, exact migration SQL/hash mapping, shared deployed bundle dependency parity and function behavior, provider behavior, and production domain/runtime proof remain outstanding. Stage 2 remains PARTIAL: discovery source is corrected and the demo test locator is repaired, but the follow-up E2E is pending; no real checkout, provider confirmation, pass issuance, receipt, guest claim/recovery or protected-entry journey is certified.


## 2026-12-20 follow-up — migration ledger SQL is directly readable (supersedes earlier access limitation)

- A read-only PostgreSQL query confirmed `supabase_migrations.schema_migrations` contains `version`, `statements` (text array), `name`, `created_by`, `idempotency_key` and `rollback` columns. The SQL bodies are therefore accessible through the connected canonical database even though the migration-list API returns only version/name.
- Canonical ledger contains **283 rows; all 283 have non-empty statement arrays**, totalling 283 statements and approximately 851,464 reconstructed SQL characters. 271 rows have non-empty names; 12 names are blank.
- Comparing migration names against the recursive Git tree found 263 unique filename matches, 4 rows with multiple candidate filenames, and 16 rows with no direct filename match (12 unnamed + 4 named). Several matching names have different local/remote version prefixes.
- One inspected example: remote version `20261219094014`, name `fix_release_domain_jsonb_origin_extraction`, maps by name to local `20261219090000_fix_release_domain_jsonb_origin_extraction.sql`, but the stored statement and local file are not byte-identical (comments/formatting and statement layout differ). Do not infer semantic or exact-content equivalence from a filename match.
- **Correction:** the previous statement that the remote SQL bodies were unavailable is superseded. The migration reconciliation is now technically possible using read-only ledger SQL, but the 283-row body-to-file semantic/hash reconciliation is not yet complete. Preserve all migration files and the remote ledger; no DDL, migration repair, `db push`, reset or history mutation was performed.

## 2026-12-20 follow-up — demo discovery E2E rerun

- Workflow `50583853822` completed SUCCESS after the strict-mode locator correction in `tests/e2e/demo-catalogue-journeys.spec.ts`.
- Build, TypeScript, Nitro SSR/PWA smoke and Playwright command completed successfully; Playwright reported 3 passed and 4 skipped. The skipped tests are not PASS. The demo catalogue journey covers browser-intercepted catalogue discovery and a safe route transition to checkout; it does not exercise a real payment, database-backed event, receipt, claim or protected playback journey.
- This workflow is supplementary CI evidence only under ADR-017; it does not replace independent local T1, real API/runtime T4/T5 or PostgreSQL behavioral proof.


## 2026-12-20 follow-up — migration version/name mapping detail

- Against the 283 canonical ledger rows and current SQL tree, 271 remote rows have names. Matching by name yields 263 unique local file candidates, 4 ambiguous multi-candidate rows, and 16 rows without a direct filename candidate (12 blank names and 4 named unmatched rows).
- Of the 263 unique name matches, only **146 share the exact local filename version prefix**; **117 have a different local filename version prefix**. These differences are concentrated in archived migration history and require body-level reconciliation, not timestamp guessing.
- Do not renumber files, choose an arbitrary duplicate, import a remote statement as a new migration, apply DDL, or repair the live ledger. Use the accessible remote `statements` arrays to compare each candidate's actual SQL semantics and classify exact/equivalent/divergent/missing; preserve all evidence and prepare a forward-only correction plan only after review.


## 2026-12-20 follow-up — inspect four named unmatched migration records

Read-only body comparisons of four named remote ledger rows against the closest local SQL candidates:

- `20261118045702 / limit_checkout_to_verified_paystack_adapter`: remote 3,761 characters; local `20261118002200_limit_checkout_to_deployed_paystack_adapter.sql` is 3,761 characters and byte-identical after reconstructing the one stored statement. This is an exact body match with a different remote/local version and name.
- `20261118050057 / configure_canonical_payment_return_origin`: remote 329-character statement inserts `public_site_url` with a Lovable preview origin. No matching local SQL file exists by name or relevant path; the closest `20261118003300_guest_checkout_origin_for_email_fulfillment.sql` is a different 81-character column-add migration. Current live `public_site_url` is separately read as `https://degame.tv`; no setting was changed.
- `20261118061835 / require_verified_email_live_ticket_claim`: closest local `20261118204500_require_verified_email_for_live_ticket_claim.sql` differs by one character/formatting; not yet certified byte-identical or semantically equivalent.
- `20261118063107 / creator_self_publish_content_context_validation`: remote statement is 9,756 characters; closest local `20261118231500_creator_self_publish_content_creation.sql` is 6,080 characters. The live `create_creator_submission(jsonb)` function is 7,661 characters. This is a substantive source/ledger/schema reconciliation item, not a harmless timestamp rename.

No migration was imported, renumbered, applied, rolled back or repaired. No live setting/function/data was changed. These examples demonstrate why the remaining migration rows require statement-level review before any Stage 1 closure.


## 2026-12-20 follow-up — byte-level migration body comparison

- A read-only comparison was performed across all 283 canonical ledger rows and all 310 SQL blobs in the current Git tree. For each remote row, its single stored SQL statement was reconstructed and hashed using Git's blob SHA-1 format (`blob <UTF-8 byte length>\0<statement>`), then compared with every local SQL blob SHA from the recursive Git tree.
- **152/283 remote migration statement bodies have an exact byte-for-byte local SQL blob match** (152 unique local blobs; no duplicate exact-copy matches). This includes all 12 blank-name rows and the exact named `limit_checkout_to_verified_paystack_adapter` body match.
- **131/283 remote statement bodies have no exact local SQL blob match.** All 131 are named ledger rows. This is an exact-content mismatch classification, not by itself proof that all 131 SQL semantics differ: comments/formatting, changed source bodies, missing source files and candidate ambiguity must be separated by semantic review.
- Existing name/version classification remains: 263 unique name candidates; 146 exact local/remote version prefixes and 117 different prefixes; 4 ambiguous multi-candidate rows; 16 no direct filename candidates.
- This is the strongest read-only baseline comparison so far, but Stage 1 migration reconciliation remains OPEN until all 131 non-exact bodies are classified and the four ambiguous rows resolved. No migration files or live ledger rows were changed; no DDL, db push, reset or repair.


## 2026-12-20 follow-up — non-exact migration token comparison and runtime-origin read-back

- For the 124 non-exact ledger rows with one direct filename candidate, a conservative SQL token scan that ignores comments/whitespace and tokenizes top-level PL/pgSQL bodies found **92 token-equivalent pairs** and **32 token-different pairs**. This is a triage signal only, not a PostgreSQL parser or semantic proof. Token-different pairs require manual SQL review; some token differences may still be harmless identifier/formatting changes.
- Four multi-candidate rows were checked: `revalidate_content_settlement_target_updates` token-matches both candidate copies; `phase1_platform_foundations` token-matches the migration file but not the test file; the two `enable_ordered_multi_provider_failover` records remain unresolved (one remote body is much shorter than both candidates; the other differs at a credential-mode identifier).
- Three non-exact ledger rows have no direct local filename candidate. Together with the 32 token-different pairs, these remain migration reconciliation work; do not infer semantic equivalence.
- Fresh direct PG read-back confirms `platform_settings.public_site_url = https://degame.tv`. No setting changed. The historical migration that seeded a Lovable preview origin remains absent from the current local migration tree; the current runtime setting is canonical and correct.
- No migration file, DB function, setting, DDL or ledger history was changed.


## 2026-12-20 — DEG-BASE-002 closure of SQL-body reconciliation

- Re-read the canonical production migration ledger (283 rows; one SQL statement per row) and compared exact Git-blob SHA-1 values against repository SQL files.
- Restored the active migration `supabase/migrations/20261219083038_reconcile_database_function_and_privilege_contracts.sql` to the exact applied ledger body. Verified blob SHA: `fa6babc87e89de5e75bb691ae3546bee7cb63e2e`.
- Added `docs/governance/evidence/live-migration-ledger-reconciliation-2026-12-20.json`: all 283 ledger records mapped; 153 have exact local SQL-file matches and the remaining 130 exact executed bodies are preserved in the evidence archive. The archive is documentation evidence only, not a migration path and must never be replayed.
- Completed 32 historical token-difference reviews with dispositions recorded in the archive. Material drift includes playback-readiness gating, gift-catalog uniqueness/grants, playback request-claim fail-closed handling, currency resolution/GraphQL classification, wallet function/privilege contracts, ticket purchase scope, and dynamic search_path formatting. These historical differences were preserved, not silently rewritten or replayed.
- Six archived local copies omit the PL/pgSQL body terminator present in the executed ledger body; the exact executed statements are preserved in the evidence archive. No legacy archive files or production migration history were rewritten.
- Sensitive-token scan of the 130 archived SQL bodies found no Paystack live/test key prefixes, webhook-secret prefixes, private-key blocks, bearer tokens, or common inline password/secret assignments.
- No production DDL, data, migration history, provider activation, payment, or runtime setting was changed. SQL-body reconciliation subtask is CLOSED with exact evidence. Stage 1 overall remains OPEN for its other route/runtime/schema acceptance gates.


## 2026-12-20 continuation addendum — live-room resolver gateway correction and isolated acceptance

- Source commit `9eb29aa09271921e80efe65d20f2b702bd20c4a1` sets only `resolve-live-stream-screening` to gateway `verify_jwt=false` because the local gateway previously rejected the Auth-issued session before the handler ran. The handler itself requires a Bearer token and validates it with Auth `getUser()` before privileged reads. No caller-supplied identity is trusted.
- Supabase deployment read-back: function ACTIVE version 4, `verify_jwt=false`.
- Workflow 363 / `50654201582` completed its isolated migration replay, SQL security tests, Auth/API startup, Edge Function serving and viewer wallet-to-playback journey. The journey asserts authenticated entitled viewer resolution returns the expected screening and non-host role, and anonymous access is denied; downstream My Seats/live-playback checks also pass in that isolated run.
- Direct live PG read-only recheck: PostgreSQL 17.6; `live_streams` SELECT remains service_role-only; `user_ticket_entitlements` remains `security_invoker=true`, with authenticated SELECT and no anon grant. No production DB mutation.
- Important ADR-017 qualification: workflow and isolated runtime evidence are supplementary CI telemetry, not independent acceptance authority. T1 and direct PG checks are recorded; independent T4/T5 are NOT TESTED. Signed-in unentitled-viewer denial is also not asserted. DEG-BASE-002 and the 17-screen baseline remain open.


## 2026-12-20 — Batch 1 current-head reconciliation (authoritative continuation)

- Branch `main` pre-flight HEAD: `45ab349327e80c29d2acfbe630fe3ea36f088ce1`; this was a documentation-only continuation. Relevant latest source remains `9eb29aa09271921e80efe65d20f2b702bd20c4a1`; resolver integration test source `bd1fef4771130cb922551173015b9ffc94050b0e`.
- The SQL-body migration reconciliation task is CLOSED by the exact 283-row evidence archive; this does not authorize migration replay, history edits, DDL or any destructive DB operation. Do not carry forward older queue statements claiming SQL-body hashing is still unfinished.
- Live PG read-only reconciliation: 88 public base tables + 3 views = 91 information_schema relations; 127 public routines; 135 policies; PostgreSQL 17.6. All 88 base tables remain RLS-enabled. The three views are public_content_catalog, public_screenings_catalog and user_ticket_entitlements.
- user_ticket_entitlements is a security_invoker, non-insertable view; SELECT is granted to authenticated/service_role and not anon. The ACL also lists authenticated DML privileges despite the non-insertable view. Record for security review; no privilege changes made.
- The entitlement view currently returns zero rows. The public catalogue currently returns five screenings. The only provider binding is payments/paystack, disabled/non-live/health unknown. No payment/provider action was taken.
- The live-room resolver is ACTIVE v4 with gateway verify_jwt=false; the function itself validates the Bearer session with Auth getUser() before privileged reads. Workflow 363 passed its isolated journey telemetry, but independent ADR-017 T4/T5 are NOT TESTED and signed-in unentitled denial remains absent. DEG-BASE-002 remains open.
- Batch 1 matrix and 22-step Obi status are locked in the STATE.md pre-flight addendum. Screen 1/2/3 and Obi viewer-to-ticket slices remain PARTIAL; screen 4 is PARTIAL and dependent on resolver negative-path acceptance. No source feature slice was completed in this tool session.
- Tool boundary: GitHub source/control read/write and read-only Supabase SQL are available; no repository checkout/runtime shell or authorized test-user session is available. Local T1/T2 and independent authenticated T4/T5 cannot be run here. Do not label code slices PASS or bypass ADR-017. No product code, DB DDL/data, migration history, provider binding, payment, refund, payout or production deployment was changed.
