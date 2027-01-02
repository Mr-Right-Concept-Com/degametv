# DeGame Development and Evidence Ledger

**Status:** Product and design baseline documented; implementation compliance and production readiness not certified.  
**Updated:** 2026-12-15

## GOV-001 — Governance baseline
- **Status:** Documentation baseline created.
- **Artifacts:** Control index, product constitution, ADR register, verification protocol, roadmap, ordered queue, state and ledger.
- **Limit:** This entry does not prove application implementation, provider activation, tests or production readiness.

## BASE-001 — Repository audit
- **Status:** IN_PROGRESS; initial connected GitHub/Supabase/Vercel/CI baseline recorded in `docs/audits/2026-12-15-degame-baseline-audit.md`.
- **Required:** Inventory source, schemas, migrations, authorization, services, providers, secrets, tests, CI and deployment; reconcile existing documentation.
- **Exit:** Evidence-backed findings with severity, exact paths, dependencies and prioritized remediation.

## SPEC-001 — Founder-approved DeGame master product specification
- **Status:** DOCUMENTED; implementation NOT VERIFIED.
- **Artifact:** `docs/product/MASTER_PRODUCT_SPEC.md`
- **Commit:** `235c7b16966aca641b9ce7215a6d8c8c3b156d37`
- **Scope:** Product identity, mission, USP, public and authenticated IA, guest checkout, tickets, verification, Studio, broadcasting, community, discovery, monetisation, integrations, God Mode, provider architecture, security, mobile, acceptance journeys and release rules.
- **Limit:** Product target only; no source/database/runtime verification.

## DESIGN-001 — The Premiere Night design system
- **Status:** DOCUMENTED; UI conformance NOT VERIFIED.
- **Artifact:** `docs/product/DESIGN_SYSTEM_PREMIERE_NIGHT.md`
- **Commit:** `8d2d094cd5ecff25612b49033384b40c64f4fa94`
- **Decision:** Afro-modern cinematic premium; cinematic first, Afro-modern identity second, restrained electric-live energy third; adaptive homepage; one ticket everywhere; guest-first access; one app shell with Watching/Studio/Admin.
- **Limit:** Design baseline only; current UI has not been audited against it.

## BENCH-001 — Competitor capability benchmark
- **Status:** DOCUMENTED; parity NOT VERIFIED.
- **Artifact:** `docs/product/COMPETITOR_BENCHMARK.md`
- **Commit:** `4d6b0cdd87389885e737abcc60a5e9ac4bbb319f`
- **Scope:** Netflix/VOD, Twitch, Kick, Spixie and YouTube Live capability benchmarks, DeGame differentiation and evidence-based parity measurement.
- **Limit:** No blanket competitor-parity claim.

## ARCH-001 — DeGame architecture and domain contracts
- **Status:** DOCUMENTED; current architecture conformance NOT VERIFIED.
- **Artifact:** `docs/product/ARCHITECTURE_DOMAIN_CONTRACTS.md`
- **Commit:** `8ee2da7c0f5263b441e1a21b8a099746d24f19d1`
- **Scope:** Canonical domain boundaries, checkout/ticket/playback/lifecycle/provider/ledger contracts, consolidation hypotheses and security rules.
- **Limit:** Named code/schema leads are hypotheses to revalidate, not confirmed current implementation.

## GOV-002 — Governance and execution controls expanded
- **Status:** DOCUMENTATION COMMITS WRITTEN AND READ BACK; implementation NOT VERIFIED.
- **Artifacts and commits:**
  - `README.md`: `915383d0c5f5a7538fe09688409ba6b72ea6bc9b`
  - `docs/MASTER_PROMPT.md`: `90fabc363e67fb35be748af5ec28f4ab67debc34`
  - `docs/governance/CONTROL_INDEX.md`: `5b22df50edb6353d16a399e8df2368875f7bef1d`
  - `docs/governance/PRODUCT_CONSTITUTION.md`: `962a82efc118533db0171074e8ee42251c8fe39a`
  - `docs/governance/ADR_REGISTER.md`: `54c1321271fc402efad8d0ae6078cdb8677a785a`
  - `docs/governance/ROADMAP.md`: `0de6c0a93ad4c49b2adea13b129fbb3206eca3e7`
  - `docs/governance/QUEUE.md`: `d5effd6150dbd2dd742cbd48502b818f634201bb`
  - `docs/governance/STATE.md`: `33c626c2d7c05a67b8e9905718ebcb681a87725a`
  - `docs/governance/NAV_MAP.md`: `cb20c8b5782313bd517f1fbd9739deed744198c9`
  - `docs/governance/VERIFICATION_PROTOCOL.md`: `97064651cc63f4a65d68e8c40d8b656fc1d8b73b`
- **Readback:** All 15 target/control files were fetched from `main` after writes. Product/domain markers and expected file contents were present. The fetched blob SHAs were inspected.
- **Limit:** This was documentation readback, not a full code audit, build, test, migration, provider or deployment verification.

## Final state readback
- `docs/governance/STATE.md` was refreshed after the initial ledger entry to record the documentation readback and current baseline cursor; state update commit: `e69d5b65299e5e8bb1e1803fab93d742eccbff35`.
- The final state and ledger files were fetched again from `main` after that update; their returned blob SHAs were inspected.

## Ledger rules

1. Append new entries; do not erase historical evidence.
2. Every completion cites exact commit SHA and reproducible T1/T2 results.
3. Distinguish documented policy, implemented control and verified production behavior.
4. Record failed, skipped, blocked and unrun checks honestly.
5. Never infer external provider or legal approval from local code.
6. Record exact file readback after writes; do not claim verification until fetched at the resulting commit.


## BASE-001-PROGRESS — Connected repository and Supabase baseline
- **Status:** PARTIALLY COMPLETED; baseline audit remains in progress.
- **Audit report:** `docs/audits/2026-12-15-degame-baseline-audit.md`.
- **Audited source SHA:** `ece5b9cdea569512a845c126fc0145dcf655e74f`.
- **Connected Supabase:** project `dxijsbbdtwtbwdaajiyn`, ACTIVE_HEALTHY.
- **Evidence:** 919 Git tree entries; 274 local migration SQL files; 272 remote migration records; 48 source Edge Functions and 48 deployed ACTIVE functions; 82 public tables all RLS-enabled; 65 tables with policies and 17 no-policy tables with client table grants denied.
- **Provider state:** payment providers disabled/non-live; Resend disabled/non-live; no enabled video storage/scanner/transcoder/delivery binding.
- **Security:** zero critical Supabase advisor findings at audit time; warning findings and access details are recorded in the audit report.
- **Open blockers:** migration version/name reconciliation and three duplicate local migration version prefixes; CI database/E2E credentials absent; PR #2 stale/non-mergeable; guest live access, canonical financial journal and provider-backed runtime remain unverified.
- **No remote database mutation or provider activation performed.**

## DEG-BASE-CI-001 — Media worker nullable session guard
- **Status:** IMPLEMENTED; exact-commit CI T1 passed; real runtime T2 UNVERIFIED.
- **File:** `supabase/functions/media-ingest-worker/index.ts`.
- **Commit:** `ece5b9cdea569512a845c126fc0145dcf655e74f`.
- **Change:** check media upload-session lookup error and owner before content metadata update; narrow session owner in the update branch.
- **T1:** Quality Gate exact-commit run `49551516779` SUCCESS. Lint, app typecheck, production build, accessibility, shared Deno test and all Edge Function Deno checks passed.
- **T2:** Playwright suite had 1 passed and 5 skipped due missing Supabase/E2E secrets. DB SQL tests skipped due missing DB credentials. The deployed Edge Function version remained 109 in the connected inventory; no redeploy or real callback test was performed.
- **Limit:** Do not claim media pipeline runtime fixed or production deployed until provider-backed callback E2E passes.

## BASE-PR-002 — Draft Creator OS PR reconciliation
- **Status:** IN_PROGRESS.
- **PR:** #2, head `7a001b0e12d8d4e5cb74257db00b739c1c1a9f51`, base `dde28fcd8c05974e819a98e3dca1596082c3a8c5`, draft and mergeable=false.
- **Evidence:** 144 commits, 55 changed files; main advanced 996 commits from the base. 28 changed paths are absent on main and 27 paths already exist but differ.
- **Decision:** do not bulk merge. Reconcile each feature/migration against current main source and remote DB; port only still-valid capabilities after migration mapping.

## Evidence ledger rules (continued)

7. Record exact connected project identity and current status before database work.
8. A green CI job with skipped database/E2E suites is not full E2E verification.
9. Never run migration push/repair while local and remote migration history is not reconciled.
10. Do not activate providers or deploy Edge Functions as a side effect of source changes; require explicit capability readiness and exact verification.


## DEG-BRAND-001 — Canonical DeGame public identity in source
- **Status:** SOURCE IMPLEMENTED; exact-commit CI passed; DEPLOYMENT NOT VERIFIED.
- **Commits (one file per commit):**
  - `index.html`: `7b30ca0f095ff795a2bd25c5569237c05d0ef6e9`
  - `public/manifest.webmanifest`: `d5bcdc2e4099da1e140ecba4a4723509d1f90f10`
  - `src/hooks/usePageTitle.ts`: `c01f242e265bffb036954ff3980181e20cd2d243`
  - `src/pages/Auth.tsx`: `ad011fcaad75f420f1793803a6d284286b8eef27`
  - `src/components/layout/Navbar.tsx`: `5abe15f8ba4233942987ccdf6dd1defc620287dc`
  - `src/components/branding/BrandingProvider.tsx`: `c38b675734c41d07ff50f1c156740297b0449ac3`
- **Change:** public metadata/canonical URL, PWA name/theme, page title suffix, auth display name, Navbar fallback and runtime legacy-name normalization now use DeGame.
- **CI:** Quality Gate run `49553388068` at `c38b675734c41d07ff50f1c156740297b0449ac3` SUCCESS. Lint, app typecheck, production build, all Edge Function Deno checks and 13-route accessibility audit passed (0 serious/critical findings).
- **E2E:** Playwright 6 tests; 1 passed, 5 skipped because Supabase and creator/admin/identity/storefront E2E variables were empty. SQL security tests skipped because DB URL/access token/password were empty. This is not full E2E.
- **Deployment:** Vercel deployment for frontend commit `c38b675` was CANCELED by the project's ignored-build-step configuration. No live site update is claimed.
- **Limit:** Connected public branding registry still contains legacy name (normalized by frontend); old SVG lockup/social handle remain pending. `degame.tv` is not attached to Vercel and no runtime DB/domain setting was changed.

## BASE-DEPLOY-001 — Vercel and canonical-domain audit
- **Status:** AUDITED; launch blocker remains.
- **Project:** `degametv` in team `Mr-Right-Concept-Com`, Vite, Node 22.
- **Evidence:** Latest READY production deployment found was commit `5dc0c53354ca490d510bc50b2837c5346b65fda8` (2026-11-18). New commits were canceled by ignored-build-step configuration. Only generated Vercel domain is verified and SSO-protected; `degame.tv` is not attached to the project.
- **Supabase config:** `platform_settings.public_site_url` points to a private Lovable preview origin (`is_public=false)); Resend is disabled/non-live. Guest ticket and invitation emails fail closed until canonical URL, domain and email provider are ready.
- **No Vercel deployment, DNS mutation, Supabase setting update or email provider activation performed.**

## BASE-PR-002-RECON — PR #2 feature-level reconciliation
- **Status:** PARTIALLY RECONCILED; do not merge wholesale.
- **Existing equivalents on main:** invitation UI/route/function (`EventInvitations`, `EventInviteAccept`, `manage-event-invites`); delivery confirmation RPC `confirm_event_delivery`; settlement holds and notification outbox; contribution feed RPC/components; canonical `screening_playback_sessions` and entitlement view.
- **Candidate gaps:** general event capacity reservations (`event_ticket_reservations` and `ticket_capacity` absent; only early-bird reservation table exists), automatic complimentary pass on invite acceptance, notification claim lease timestamp, event lifecycle status notification coverage, legacy screening-ticket revocation, and dedicated event-commerce E2E.
- **Current main has evolved replacements for several PR migrations.** Port only after migration-history reconciliation and semantic comparison.

## Updated control-document commits
- Audit report (latest): `4252a9d0f437a901afb7d2a037bc29cb6f0d1a26`.
- Queue: `bdd62a0f14fc161a8a15582387e0e1a3ea133097`.
- State: `2d662a8a63c27990743ede37c050b9f81704c388`.
- Navigation map: `5d3a8ce8a48d044e1562995958e56181a25fb73c`.
- Control index audit link: `ebf2324a9838bc744d73597f84ea0abc4e04207b`.


## BASE-001-EXTENDED — Migration, ticket projection and provider path reconciliation
- **Status:** PARTIAL; exact migration map still open.
- **Migration evidence:** 257 local migration filenames match remote names after normalizing embedded timestamp prefixes. 12 legacy UUID-named local migrations plus one timestamp-prefixed UUID migration were compared to remote `schema_migrations.statements`; all 13 matched exactly after SQL comment/whitespace normalization. Three duplicate local version prefixes map to distinct remote versions. Three renamed/combined migration mismatches were investigated (two exact SQL matches, one partial/combined match). Two local migrations have no direct remote record: one stale/superseded provider-secret migration and one whose Realtime publication effect is already present. One remote-only migration configures the canonical payment return origin. Remaining name-matched migrations still require content-hash certification.
- **Hard stop:** no `supabase db push`, migration repair, remote DDL or rewriting of applied migration history until the full 274-file mapping and safe directory strategy are complete.
- **Ticket projection:** `user_ticket_entitlements` exists as `security_invoker=true`, authenticated SELECT-only view, unioning `screening_tickets` and canonical `tickets`. `UserDashboard` still queries only `screening_tickets`; the view omits `watch_code), and all 10 current screening-ticket rows have different `ticket_code` and `watch_code` values. My Seats requires a source-specific secure lookup or reviewed view extension.
- **Provider path correction:** current Admin `ProviderRegistryPanel` and checkout/webhook/status/refund functions use `service_provider_bindings` + Vault. `payment_provider_configs` and `payment_gateways` are legacy/compatibility stores; do not collapse distinct provider account, routing and tenant-config responsibilities.

## DEG-BRAND-001 — Guest ticket email copy
- **Status:** SOURCE UPDATED; runtime delivery BLOCKED.
- **File:** `supabase/functions/send-watch-email/index.ts`.
- **Commit:** `a84abd0ea3fb7e89995559f877f9608254a75b5c`.
- **Change:** legacy DeGameTV strings in guest watch email copy changed to DeGame.
- **Verification:** Quality Gate run `49554334881` and Phase 2 Certification run `49554334978` both SUCCESS at this commit. Playwright 1/6 passed, 5 skipped; database SQL tests skipped because required secrets are absent.
- **Limit:** email provider Resend disabled/non-live and canonical public origin not configured; source copy change does not enable delivery.

## Final 2026-12-15 control-document readback references
- Baseline audit latest commit: `706bd065bf3100da4bc1c53c27db4e846806c3ab`.
- Queue latest commit: `fe2fd9e96a5c2b0a36dd9542496ab34158da08ae`.
- State latest commit before this ledger update: `3f03cd9c25bb6d01c6863e7d6d7309bec769f3c0`.
- Navigation map latest commit: `131d373abe27718f869639666efd03f46287a323`.
- Control index audit link commit: `ebf2324a9838bc744d73597f84ea0abc4e04207b`.


## BASE-001-MIGRATION-EXCEPTIONS — Exact mappings added
- **Status:** PARTIAL; 257 normalized-name mappings still need content-hash certification.
- Local duplicate-prefix mapping:
  - `persist_creator_industry_metadata` → remote `20261118122139`; `service_provider_registry_v1` → `20261118053327`.
  - `creator_os_lifecycle_entitlements_and_provider_events` → `20261118225453`; `secure_business_verification_runtime_material` → `20261118053512`.
  - `qualify_pgcrypto_random_bytes` → `20261118230054`; `secure_studio_account_self_status_rpc` → `20261118124053`.
- Renamed migration mappings:
  - `limit_checkout_to_deployed_paystack_adapter` → `20261118045702_limit_checkout_to_verified_paystack_adapter` (exact SQL match).
  - `require_verified_email_for_live_ticket_claim` → `20261118061835_require_verified_email_live_ticket_claim` (exact SQL match).
  - `creator_self_publish_content_creation` → `20261118063107_creator_self_publish_content_context_validation` (remote combined migration; both relevant DB functions exist).
- Local stale/superseded migration: `move_payment_gateway_secrets_to_vault`; do not apply because remote Vault migration `20261118045419_migrate_legacy_payment_credentials_into_vault` supersedes it.
- Local realtime migration `enable_screenings_realtime_for_native_clients` has no remote migration record, but `screenings` is already in `supabase_realtime`; do not blindly apply.
- Remote-only migration: `20261118050057_configure_canonical_payment_return_origin`; its setting currently remains a private Lovable preview URL.
- Full exact content mapping and migration directory strategy remain mandatory before any schema deployment.

## Latest control-document commit pointers
- Baseline audit: `167bf6386022bf643d127223f5d26db132eaf81f`.
- Queue: `fe2fd9e96a5c2b0a36dd9542496ab34158da08ae`.
- State: `4a1a6ecadcac510b38a3941d043dc6d4d638e7ee`.
- Navigation map: `131d373abe27718f869639666efd03f46287a323`.
- Control index: `ebf2324a9838bc744d73597f84ea0abc4e04207b`.


## FINAL-READBACK-2026-12-15
- Current `main` HEAD after the state pointer update: `011c74c4cbf584a311d2f06fd335cb05adaaa9ae`.
- Fetched from `main` and checked: baseline audit, queue, state, ledger, navigation map, control index, `index.html`, PWA manifest, page-title hook, BrandingProvider and guest watch email function.
- Expected DeGame identity/domain/migration guard markers were present in the relevant files.
- Readback verifies GitHub file contents only. It does not verify Vercel deployment, live DNS, Supabase runtime configuration, provider delivery or end-to-end customer journeys.


## DEG-DESIGN-HOME-001 — Premiere Week Home slice
- **Status:** Public UI T1 verified; real backend/T2 remains unverified.
- **Source commit:** `src/pages/Index.tsx` — `1c033bab215dadd46ddabfc502a6486a81907341`.
- **Test commit:** `tests/e2e/premiere-week.spec.ts` — `16f25c8bbb191bdaff46d8a0d3431462e493b3c4`.
- **Behavior:** real published future screenings only; seven-day horizontal timeline grouped by local day; real countdown labels; price-aware ticket/details actions; explicit loading and empty states; no invented live status; past events removed from Coming Up; fixed 90-day replay claim removed; “Tonight on DeGame” home signature.
- **Verification:** Quality Gate run `49558241902` passed lint, typecheck, production build, Edge Function checks, CLI setup, accessibility and Playwright. Axe covered 13 routes with zero serious/critical violations (two non-blocking findings on `/cinema`). Playwright: 4 passed, 4 skipped; both new public desktop/mobile schedule tests passed. The run used a local placeholder backend; real catalogue data, checkout and authenticated flows remain unverified.

## DEG-CI-001 — Supabase CLI setup rate-limit fix
- **Status:** Setup verified.
- **Workflow commit:** `ce50165d72afe59fc1b6bb024c2a750b5f6b1fe2`.
- **Change:** use `supabase/setup-cli@v3` with `version: v2.stable`; CLI `2.122.1` installed successfully, avoiding the GitHub API rate-limited `latest` lookup.
- **Limit:** DB SQL tests skip without `SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`.

## DEG-CI-002 — Isolated public-shell E2E fallback
- **Status:** Implemented; public UI tests verified.
- **Workflow commit:** `41b9d8e21cf77ec3cf0b616aba7a84e9122a5692`.
- **Change:** Playwright job falls back to `http://127.0.0.1:54321` and a non-secret placeholder public key only when public Supabase secrets are absent. It is test-only and not used for deployment.
- **Verification:** Quality Gate run `49558241902`: 4 E2E passed, 4 credential-dependent tests skipped; axe 13 routes with zero serious/critical violations.
- **Limit:** This enables public shell rendering only; authenticated journeys still require real test credentials and real DB/provider integration evidence.
- **Limit:** This enables public shell rendering only; authenticated journeys still require real test credentials and real DB/provider integration evidence.

## Latest control updates
- Baseline audit: `227419b3aec0bfe5d8820d91cef1552eea684746`.
- Queue: `cd01e8927cfe3fe530088602bd57d7eb1d051eb3`.
- State: `6d7fbc852a432952af320a8438210cf136d413e4`.
- Navigation map: `087d6565861adc179a1b89596bcf9f244d50a1a4`.


## DEG-A11Y-001 — Brand-aware WCAG foreground contrast
- **Status:** Implemented; accessibility T1 verified.
- **Commits:**
  - `src/components/branding/BrandingProvider.tsx`: `b568c249e80ab387dcc638ba0665357f3a1a6ef7`.
  - `src/index.css`: `aa8ed7a2a15497200188ec8b500e2c3c471fd8d9`.
- **Finding:** Once the public shell was rendered in CI, axe reported 11 serious contrast violations across 11 routes from white text on the default red primary color. The provider now computes relative luminance and selects the higher-contrast black/white foreground for admin-configured primary/accent colors; CSS fallback tokens are also corrected.
- **Verification:** Quality Gate run `49558241902`: axe covered 13 routes with zero serious/critical violations; Playwright passed 4 and skipped 4 credential-dependent tests.



## DEG-CI-006 — Phase 2 workflow E2E parity
- **Status:** Verified.
- **Workflow:** `.github/workflows/phase2-certification.yml`.
- **Commit:** `a395ef7e4ab3488f8185a69a00406e52ec5f5852`.
- **Reason:** Phase 2 Certification run `49558241785` failed because its workflow still supplied empty Vite Supabase variables, while Quality Gate already had the isolated public-shell fallback. The workflow now uses the same test-only fallback.
- **Verification:** replacement run `49558837668` passed; Playwright 4 passed, 4 credential-dependent tests skipped.
- **No production backend:** fallback uses a local placeholder only; no Supabase credentials or data are supplied.



## DEG-A11Y-004 — Non-blocking axe reporting
- **Status:** Implemented; current audit run pending.
- **File:** `scripts/a11y-audit.mjs`.
- **Commit:** `53bce5be27aa09980fb411c0436a35e535c2a5b6`.
- **Change:** the audit now logs all non-blocking violations with impact, rule ID, help URL and target selectors while continuing to fail only on serious/critical findings. This makes the two existing non-blocking `/cinema` findings actionable.
- **Latest Quality Gate run:** `49559112229` was in progress at last check.



## DEG-CI-006 — Phase 2 Certification E2E parity verified
- **Status:** Verified.
- **Workflow commit:** `a395ef7e4ab3488f8185a69a00406e52ec5f5852`.
- **Run:** `49558837668` — success.
- **Result:** Playwright 4 passed, 4 credential-dependent tests skipped. The two Premiere Week desktop/mobile smoke tests passed.
- **Reason:** Phase 2 workflow now uses the same local placeholder backend fallback as Quality Gate; no production Supabase data is used.

## DEG-A11Y-004 — Non-blocking axe diagnostics
- **Status:** Implemented; latest run pending.
- **File/commit:** `scripts/a11y-audit.mjs` — `53bce5be27aa09980fb411c0436a35e535c2a5b6`.
- **Change:** logs impact, rule ID, help URL and selectors for all findings while still failing only on serious/critical.
- **Latest Quality Gate:** `49559112229` was in progress at last check; expected to identify two non-blocking `/cinema` findings.

## Latest governance pointers
- Audit report: `06e9924458495e48ba138dd9f95a719c715cfc47`.
- Queue: `c2672a4cea984765c1e497f2ca9c1dc6a10d4fe8`.
- State: `1e5c80016225288b932fc0c567b35a186ccbaf0d`.
- Navigation map: `386056c35a63218b6bfe1f95d40cd9b16e1caa80`.


## DEG-A11Y-005 — Cinema semantic feature fallback
- **Status:** Implemented; one moderate heading-order issue remains under investigation.
- **Files:** `src/pages/Cinema.tsx` (refactor commits `71ed61ae...` and `e9075659...`); `src/App.tsx` route commit `3af64672...`.
- **Change:** Cinema now owns its FeatureGate inside MainLayout, so gated states retain the shared shell, main landmark and h1; `/cinema/:id` redirects to the canonical `/cinema` route.
- **Verification:** Quality Gate run `49559788124` removed the previous missing-main and missing-h1 findings; it reports one moderate `heading-order` finding on `/cinema`.

## DEG-A11Y-006 — Generic FeatureGate semantic fallback
- **Status:** Implemented; latest expanded route audit pending.
- **File/commit:** `src/components/auth/FeatureGate.tsx` — `8b34de185f8f394e44f70e4ec17e2f3e153549a8`.
- **Change:** Route-level loading/unavailable states now expose a main landmark, h1, clear status text and return-to-DeGame link.

## DEG-A11Y-007 — Expanded public route audit
- **Status:** Implemented; latest expanded route audit pending.
- **File/commit:** `scripts/a11y-audit.mjs` — `aded94a4d91ce36831b88e9a6b6b288471bb7b3f`.
- **Change:** Expand automated axe coverage from 13 to 20 public routes, including movie/content detail, checkout, VOD watch, live watch, guest claim and ticket routes.

## DEG-A11Y-008 — Non-blocking violation diagnostics
- **Status:** Implemented; latest expanded route audit pending.
- **File/commit:** `scripts/a11y-audit.mjs` — `002d53506859d28b4a409abc2d3ce37a80b5aecd`.
- **Change:** Include violating HTML and failure summaries for non-blocking axe findings.
- **Latest runs:** Quality Gate `49560274459`; Phase 2 `49560274371`; both pending at last check.

## Latest governance pointers
- Audit report: `ccff9f07faee4108c177a99a0cd33e47b6ccfebf`.
- Queue: `2e33b0981a80acb20ae9203b06356f34d5e4d90b`.
- State: `6bbbae82f9c32d9489fbdbd4c78ef8b95856a6d3`.
- Navigation map: `386056c35a63218b6bfe1f95d40cd9b16e1caa80`.



## DEG-A11Y-009 — Footer heading hierarchy and DeGame brand
- **Status:** Verified.
- **File/commit:** `src/components/layout/Footer.tsx` — `60d573cfb4f7aaeb304f6913c460a3d9ba3576bd`.
- **Finding:** The remaining moderate `heading-order` finding on `/cinema` was traced to the footer's `Browse` h3 after the fallback h1. Footer section headings are now h2. Footer image alt text, description, links and copyright are updated to the canonical DeGame brand.
- **Verification:** Quality Gate `49560996964` passed: all 20 public routes had zero axe findings; Playwright 4 passed and 4 credential-dependent tests skipped. Phase 2 `49560997139` was in progress at last check.

## Latest governance pointers
- Audit report: `cebc212b426142ccfc467c55d211e556f3d33c74`.
- Queue: `4f8daa4476644aa7c8a6a2418a9de0160c1a9c19`.
- State: `d912832db62918a139a7e8aff1d61b30a95e779e`.
- Navigation map: `386056c35a63218b6bfe1f95d40cd9b16e1caa80`.



## DEG-A11Y-017 — 20-route accessibility verification
- **Status:** Verified.
- **Quality Gate run:** `49560996964` — success.
- **Axe result:** 20 public routes audited; zero total findings, zero serious/critical findings, including `/cinema`, movie/content, checkout, VOD, live watch, guest claim and tickets.
- **Playwright:** 4 passed, 4 skipped because authenticated test credentials were not configured. The two new Premiere Week desktop/mobile public tests passed.
- **Database SQL tests:** workflow step completed but skipped the linked tests because `SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` are absent.
- **Edge Functions:** shared contract tests and type-check of all Edge Functions passed.

## Latest governance pointers
- Audit report: `8e470ad1509c8a317cf10bb1c1452bf3d2f08e35`.
- Queue: `5aa10256e3d85e72c9df02acd48237102affd6d1`.
- State: `2c3688b4bdfddc1880faa14147e8f2141a6bf922`.
- Navigation map: `386056c35a63218b6bfe1f95d40cd9b16e1caa80`.



## Final paired CI certification after footer fix
- **Quality Gate:** run `49560996964` — success. Lint, typecheck, production build, Edge Function checks and pinned Supabase CLI passed; axe reported zero findings across all 20 public routes; Playwright 4 passed, 4 credential-dependent tests skipped.
- **Phase 2 Certification:** run `49560997139` — success. Lint, typecheck, production build and Playwright passed; 4 tests passed, 4 credential-dependent tests skipped.
- **Important limit:** Database SQL tests were skipped because linked DB credentials are absent. Public E2E used the local placeholder backend, so no real checkout, identity, playback or provider integration was certified.

## Latest governance pointers
- Audit report: `21a98dd5f83b07adf3eaa956e350318bf2fd415a`.
- Queue: `8f13034c397d28c93df9d5b586ab75f8f6066a7a`.
- Navigation map: `386056c35a63218b6bfe1f95d40cd9b16e1caa80`.



## DEG-BASE-PR2-001 — PR #2 feature reconciliation and closure
- **Status:** Reconciled as a legacy integration input; closed without merge. This does not certify PR-specific features.
- **PR/head:** #2, `7a001b0e12d8d4e5cb74257db00b739c1c1a9f51`.
- **Main reviewed:** `a2715e0ccb5ea298f8d70407726b8034eefae261`; merge base `dde28fcd8c05974e819a98e3dca1596082c3a8c5`.
- **Comparison:** diverged; 144 commits ahead and 1,117 behind; 55 changed paths; draft and non-mergeable.
- **Disposition evidence:** 27 paths already exist on current main and were retained; 28 absent paths were classified and not imported. Full report: `docs/audits/2026-12-15-pr-2-reconciliation.md` (commit `6fe76c1e6f61b1d9f9c49c34f15599b14a864538`).
- **Governance updates:** QUEUE commit `d61b2865e2181fc241e092074f9923d6eb674051`; STATE commit `6cac20c12d68694784f3c4b91f23bbf11f3ca8ba`.
- **T1:** source path existence checked for the changed frontend/backend files and migration candidates. Existing current-main implementations were inspected for event contribution UI/service, Studio event settings/invitations, earnings/payout, payment, notification dispatcher, playback and media-provider entry points. No local test suite was run because no source code was changed in this reconciliation.
- **T2:** NOT VERIFIED for PR-specific capabilities. PR head CI, authenticated invitation/checkout tests, database migration tests, real provider tests and runtime deployment were not established by this review. Existing historical CI runs on earlier main commits are not evidence for PR head or latest main.
- **Database:** no SQL copied or applied; known 274-local/272-remote migration drift remains a hard stop. Twenty PR migrations require exact content/version and schema/RLS dependency reconciliation before any new migration is authored.
- **Safety:** no production data, providers, secrets, DNS or deployment changed. No force-push, branch deletion or wholesale merge.
- **Next:** retain atomic event reservation, invitation idempotency/revocation, delivery-backed settlement, notification lease/retry, advance-ticket/session controls and E2E as requirements under existing domain queue IDs. Implement only the smallest missing behavior on main with single-file commits and T1/T2 evidence.


## DEG-BASE-001 — Connected provider and migration reconciliation continuation
- **Status:** PARTIALLY_COMPLETED; baseline remains open.
- **Reviewed main commit:** `7368aaa010ad54925f03f025ecb96823b4f9306b`.
- **Connected Supabase:** `dxijsbbdtwtbwdaajiyn`, ACTIVE_HEALTHY, Postgres 17.6.1. Remote migration list: 272 records. Public table inventory: 82/82 RLS enabled. Deployed Edge Function inventory: 48/48 reported ACTIVE.
- **Migration T1:** prior baseline has 274 local files, 3 duplicate local version prefixes, 257 normalized filename matches (not all content-hash verified), 13 exact normalized statement matches for UUID/timestamp-offset files, 3 renamed/combined cases, 2 local-only exceptions and 1 remote-only migration. Current continuation reconfirmed 272 remote records. Full local tree/content-hash reconciliation remains incomplete because recursive migration-directory enumeration was unavailable through the connected GitHub file interface. No CLI db push, repair, remote DDL or migration history change.
- **Provider source T1:** inspected all 48 connected Edge Function entrypoint paths against current main in batches. Inline provider-specific branches confirmed in `process-payment`, `process-live-payment`, `process-event-contribution`, `personal-wallet-topup`, `payment-status`, `payment-webhook`, `process-refund`, `dispatch-email`, `media-ingest-control`, `media-ingest-worker`, `ai-concierge` and `admin-provider-control`. Source paths are not yet adapter-compliant; central registry/Vault does not remove inline protocol logic.
- **Database T1:** read-only `pg_proc` and routine privilege inspection found provider hardcoding in `admin_configure_email_provider`, `admin_configure_payment_provider`, `create_guest_payment_order` and `get_email_provider_runtime_config`. The privilege snapshot returned postgres/service_role EXECUTE only. The current `process-payment` path calls `create_guest_payment_order`, making the fixed vendor allowlist an active coupling.
- **Provider data snapshot:** one disabled/non-live Paystack capability binding with unknown health; legacy payment config rows disabled/non-live with test refs only; Resend disabled/non-live with test ref only; legacy `payment_gateways` rows have enabled flags but no inspected plaintext credentials. No provider activation.
- **Security advisory T1:** zero critical; warnings include 5 anon-executable and 46 authenticated-executable SECURITY DEFINER functions, leaked-password protection disabled, 3 auth initplan findings, 67 multiple permissive policy findings, 17 anon GraphQL-visible objects and 59 authenticated GraphQL-visible objects. No DB changes.
- **CI/T2:** Quality Gate and Phase 2 Certification both succeeded on exact commit `7368aaa010ad54925f03f025ecb96823b4f9306b`. Vercel combined status reports build-rate-limit failure. CI's historical public UI tests passed with credential-dependent tests skipped; SQL DB tests and authenticated/provider E2E remain blocked/unverified. No deployed/source byte parity proof.
- **Architecture decisions/docs:** ADR-016 accepted (commit `9309d75f495d110eefac919ef66e78da693f4f28`); Provider Fabric database/persistence adapter requirements (commit `ab07a43e672b7c6315ec1f9e957351ca9fe382d3`); audit report (commit `8cb0d1eeac81f3adf11d56fb200dac17c6aa686a`); Queue (commit `1e46f697b295a0ee9d1691bd1ed2ebe3a1673cd0`); State (commit `5f0fdac68f1c570e87ff6f15d244a7661855b90b`).
- **T2:** NOT VERIFIED for full migration parity, provider swaps, real payment/email/media/AI operations, authenticated user journeys or database policy regression. This continuation performed read-only checks and documentation commits; no code provider refactor or production mutation is claimed.
- **Next:** obtain exact recursive main-tree inventory, complete all migration content hashes and DB routine/frontend consumer maps; provision disposable CI DB and authenticated E2E; then migrate each provider family behind DeGame adapters with one-file commits and T1/T2 evidence.


## DEG-ADAPTER-001 — Payment and email provider protocol extraction
- **Status:** Implemented in source; T2 pending. Not full Provider Fabric completion.
- **Main implementation commits:**
  - Payment checkout adapter: `11af11830d57745f147c2e323cc8fab19682da7e`; tests `62149816c09c64375e992c6e9c7cf37c3df5a0f6`; migrated cinema checkout `fcd08fc7e09fb4dd424912b69c9fb47a60e58ab6`, live checkout `28c9392b66a676c9a541982649b5dc9280fa85ca`, contribution checkout `ca6b0a3c5cd32f727e3308bb45ba3acecb43a006`, wallet top-up `00352960f362989ddc7eded1f1f3ec369b54a415`; adapter metadata/callback corrections `e12f850f95b2bf0982dcd174aa25cc2d436eb57e`, `cdfe93275e2af49780a78caf48b43bab1528e8ef`.
  - Email adapter: `e10565d0fb50751f7abea43e008ad38d95a38c97`; tests `39afe5d05e2bca2b31347f7bc509f82b1ffe6997`; dispatcher `778e9691ccf60423c81673fd3aabe6b7eb252fbb`.
  - Verification/webhook adapter: `a1cb0f0c85e997233e065f406cb4f80353acc578`; tests `1d7455a373fb2cae9f6101cd48df528b7b6786a0`; payment status `51c53c951cbce826e4ebd9036fc825ee34d35bef`; webhook `6bd8d4d35f4430468ef06a95056f3bb5707018ae`.
  - Refund adapter: `cbcc5597cb2de53e5c7db877234bdb62bd07fd12`; tests `fa48e80fafce2692b99706e4a465e779a513cbb1`; process refund `ffe901cd7c6acc45c84af96ef8f4ffc46e15f67e`.
  - CI test registration: `e54fbdefadbe6da1b50022faf66416f3a6e5d71f`, `87f9d6faddc637ad187b446ed42fa2401113e26f`, `84514c13272400d3aad537a0a8b7d7ce3bda3ce5`.
- **T1:** GitHub readback of eight business workflow files confirms they import the adapter modules and no longer contain provider-name tokens or inline Paystack/Stripe/Flutterwave/SendGrid/Postmark/Resend branches. Deno contract tests exist for each adapter family and are registered in Quality Gate.
- **T2:** NOT VERIFIED. No completed exact-current-main Quality Gate result was returned for `84514c13272400d3aad537a0a8b7d7ce3bda3ce5`; Deno is unavailable in the local container. No test pass is claimed.
- **Still open:** media/storage, AI, admin adapter conformance, payout adapter, database routine/vendor hardcoding, Supabase persistence/Auth/Storage/Realtime decoupling, frontend API migration, static architecture guard and full provider swap E2E.
- **Production:** no provider activated, no secrets changed, no Edge Function deployed, no DB migration applied.
- **Full report:** `docs/audits/2026-12-15-provider-migration-reconciliation.md`, section 9.


## DEG-BASE-002 — Exact migration content-hash reconciliation
- **Status:** Hash comparison completed for current 274-local/272-remote snapshot; migration mismatch disposition remains IN_PROGRESS.
- **Local manifest:** `scripts/migration-content-inventory.mjs`; emitted in Quality Gate. CI run `49578809543`, source snapshot `5e18cf71087d4ca74cd887576992b211fc2bd041`.
- **Remote evidence:** read-only SHA-256 query against `supabase_migrations.schema_migrations.statements` in project `dxijsbbdtwtbwdaajiyn`; no database writes.
- **Result:** 245 local files have exact normalized SQL hashes matching 243 unique remote versions; 29 local and 29 remote records remain unmatched; 26 same-name pairs have different SQL content. Three local timestamp prefixes are duplicated. Two local duplicate-content pairs map to one remote version each.
- **Artifact:** `docs/audits/2026-12-15-migration-content-hash-reconciliation.md`.
- **Correction:** 257 prior filename-level matches were not exact-content proof and are superseded by this audit.
- **T1:** Local file hash manifest and remote SQL hash query compared across all 274/272 records; unmatched local/remote lists and same-name pairs recorded.
- **T2:** No migration replay or schema mutation performed. This is inventory evidence, not migration application certification. No `db push`, repair or history rewrite.

## DEG-DB-ADAPTER-001 — Database provider hardcoding audit
- **Status:** Audit and forward migration plan recorded; database remediation NOT COMPLETE.
- **Artifact:** `docs/architecture/DATABASE_PROVIDER_ADAPTER_BOUNDARY.md`.
- **Live scan:** exactly four public routines contain provider-specific logic: `create_guest_payment_order`, `admin_configure_payment_provider`, `admin_configure_email_provider`, `get_email_provider_runtime_config`. Exactly two legacy table constraints contain vendor allowlists. Public views and enum labels had no vendor identifiers. Generic runtime/secret RPCs are vendor-neutral.
- **Provider state:** canonical registry has one disabled/non-live/health-unknown `payments/paystack` binding; no active email/AI/storage binding. Legacy `payment_gateways` rows marked enabled are non-live and not authoritative.
- **Regression guard:** `supabase/tests/provider_boundary_baseline.sql` temporarily allowlists only those four routines and two constraints and fails if new DB provider hardcoding appears.
- **T2:** SQL baseline test not executed; GitHub Actions lacks `SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`. No DDL, migration, provider activation or secret rotation performed.
- **Prepared proposal:** `docs/architecture/sql/DB-ADAPTER-001-create-guest-payment-order.sql` removes the fixed provider allowlist in favor of an enabled/healthy/non-removed `payments` binding with configured currency support. It is a review-only SQL artifact, not a migration, and was not applied.

## DEG-ADAPTER-002 — AI, object storage, provider health and webhook adapter completion
- **Status:** Implemented in source; exact-commit code verification passed. External provider operations remain unverified.
- **AI:** `ai-inference-adapter.ts` is used by `platform-ai` and `ai-concierge`; direct Lovable/Gemini endpoint/key logic removed. Concierge remains fail-closed until a public policy and enabled binding exist.
- **Object storage:** `media-ingest-control` and `media-ingest-worker` use a DeGame-owned protocol-neutral object-storage port. Multipart signing, completion parsing, object copy/head/delete, read/write URLs, CORS and limits are isolated in the storage adapter.
- **Provider health/control:** `provider-health-adapter.ts` owns the external health probe. `admin-provider-control` imports adapter-owned key/protocol validators and no longer contains vendor allowlists or direct health fetches.
- **Webhook envelope:** payment verification adapter now owns Paystack/Flutterwave/Stripe reference, event and transaction field extraction; workflow only consumes normalized fields.
- **Static guard:** `scripts/check-provider-boundaries.mjs` is registered in Quality Gate and scans direct provider endpoints, SDK imports, provider wire formats and vendor identifiers outside adapters.
- **Verification:** Quality Gate `49581267364` and Phase 2 Certification `49581267290` succeeded on source commit `9a9726e285cbdc0ba7b81536191455530a55d3ee`. Provider guard passed; 33 shared Deno tests passed, 0 failed; all Edge Functions type-checked; lint/typecheck/build/accessibility passed; Playwright 4 passed, 4 skipped.
- **Limit:** authenticated E2E, real payment/email/AI/media transactions and SQL DB tests remain unverified. No provider activation, secret rotation, deployment or production DB mutation.


## DEG-ADAPTER-004 / DEG-DB-001 — Provider boundary enforcement continuation
- **Status:** IN_PROGRESS; T1 source changes committed, T2 pending CI/DB credentials.
- **Commits:** `810ebf6ba39d3a360976e190aeaee2d6f6f4b197`, `4f00e3b7aaaad671a0e211494a2174d2c98cd50f`, `6efb3d02c57079d1a98623efce76c03a4dda0066` — provider boundary script now scans SQL migrations changed by the current commit and rejects new vendor identifiers/protocol markers outside the approved historical evidence set.
- **DB guard:** `793dffa27de7c5ebc6ed08095b8add62eddb6b33` changes `supabase/tests/provider_boundary_baseline.sql` to zero-tolerance for provider-specific public routines/constraints/views/enums. Current legacy DB debt is intentionally expected to fail until a forward migration removes it.
- **Proposal:** `b2b2f0bdf1f7dd9dddd1b7c3bdde01c6f828a42a` adds email provider compatibility SQL design against the generic registry. Proposal only; not a migration and not applied.
- **Migration evidence:** 274 local / 272 remote; 245 exact normalized content matches to 243 unique remote versions; 29 local and 29 remote unmatched content records classified. No migration repair/push/DDL performed.
- **T1:** file read-back performed for changed source/test/proposal files. Full runtime tests not run locally because repository is accessed through GitHub connector rather than a checked-out working tree.
- **T2:** prior exact-main Quality Gate/Phase 2 success remains valid for commit `7368aaa010ad54925f03f025ecb96823b4f9306b`; latest hardening commits require new CI runs. SQL DB tests/authenticated E2E remain blocked by missing credentials. DeGame Supabase project is not exposed through the currently connected Supabase management integration.
- **Safety:** no production DB/provider/secret/DNS/deployment mutation.


## DEG-DESIGN-RED-001 — DeGame dark red design tokens
- **Status:** IN_PROGRESS; code committed, verification blocked by existing repository gates.
- **File:** `src/index.css`.
- **Commit:** `1b6ca1365227dd3f6ef9a2a49fff333c11d4d0a2`.
- **Change:** default and `.dark` semantic tokens now use near-black/charcoal surfaces, DeGame red primary actions and restrained gold accent; preserves semantic success/warning/destructive tokens and focus ring.
- **T1:** NOT VERIFIED. Quality Gate run `49628004311` failed before lint/typecheck/build because the existing brand identity guard reports eight legacy display-name literals; Edge Function typecheck also fails because `npm:jose@5` is unavailable in the Deno node_modules directory.
- **T2:** BLOCKED. No authenticated E2E/database target; CI OIDC bootstrap variables are absent. No runtime visual check performed.
- **Next:** resolve the named static/CI blockers, run T1, then implement the Home reference slice and proceed through domain dependencies.

## DEG-DESIGN-REF-001 — Founder 17-screen benchmark
- **Status:** IN_PROGRESS.
- **Specification:** `docs/product/DEGAME_17_SCREEN_REFERENCE_BENCHMARK.md`.
- **Commit:** `e1372c3b67db0ee1bf713915d0bdbd790f90db21`.
- **Scope:** 10 mobile references and 7 desktop references; duplicated live-room mobile image is treated as a confirmation of the same composition, not a duplicate feature.
- **T1/T2:** Specification recorded; no visual or functional acceptance claim.


## DEG-P0-1 — Live room action and recovery controls (2026-12-16)

- **Status:** PARTIAL; not a complete live community implementation.
- **Source commit:** `31c022ecc7455e8435455c5d512b981a256991eb`.
- **Changed file:** `src/pages/LiveWatch.tsx`.
- **Changes:** native share with clipboard fallback; real player mute/unmute control; playback recovery retry; clipping visibly disabled with an accurate missing DVR/clip-adapter explanation; live chat, polls and seat reservation accurately disclosed as unavailable rather than presenting fake controls or inventory.
- **Static evidence:** connected read-only schema/policy inspection confirms canonical screening comments, reactions, contribution feed/checkout, ticket and playback-session objects. No dedicated broadcast-chat, poll, seat-map or seat-reservation schema/RPC was found in the inspected public schema. Screening comments were not repurposed as chat.
- **Verification:** [STATIC-VERIFIED] source read-back and database schema/RLS policy inspection. [UNVERIFIED] local build/lint/typecheck, browser runtime and authenticated E2E not executed. GitHub combined status returned a Vercel success context only; no Actions workflow run was returned. This is not a quality-gate PASS.
- **Safety:** no DB DDL/migration, provider activation, production deployment or branch/PR created.

## DEG-P0-TRACKER — 17-screen P0 status update (2026-12-16)

- **Tracker commit:** `602c152d4942de6330983d81433e13602cb2c5cb`.
- **Changed file:** `docs/product/DEGAME_17_SCREEN_REFERENCE_BENCHMARK.md`.
- Records exact source commit, current partial status of M03/M06/M07/M08/D02/D05/D06, schema capability inspection and unexecuted verification.
- **[STATIC-VERIFIED]** tracker reflects inspected source/schema only. **[UNVERIFIED]** visual regression and full P0 E2E.
\n\n## DEG-P0-1-LIVE-COMMUNITY — canonical live room wiring (2026-12-16)\n\n- **Status:** PARTIAL implementation; runtime acceptance NOT TESTED.\n- **Schema migration commit:** `d1f1c3a8a7700ebdf6128184ada76fbe70fe8110`. Applied to connected Supabase project `dxijsbbdtwtbwdaajiyn`; read-back verified tables, RLS, function grants, seat reservation FK columns and no anon/authenticated TRUNCATE/TRIGGER/REFERENCES grants. [SUPABASE-VERIFIED]\n- **Service commit:** `282743bccc6dd40e61abf5b85d1503aaa346eeaf` — `src/services/screeningCommunity.ts`. [STATIC-VERIFIED]\n- **Component commit:** `b1486c942e34778f71a307b202a88be80bcfc5aa` — `src/components/events/LiveCommunityPanel.tsx`. [STATIC-VERIFIED]\n- **Route commit:** `af840a122674cabb00a479fefa9a905306939600` — `src/pages/LiveWatch.tsx`. [STATIC-VERIFIED]\n- **Behavior wired:** chat insert/list, host pin/hide, poll creation/options/voting through `cast_screening_poll_vote`, realtime subscriptions plus 12-second polling fallback, and seat reservation through `reserve_screening_seat` bound to a user's active screening ticket.\n- **Ownership:** route derives host status from live_streams.creator_id and the required screening ownership path `screenings.content_id → content.creator_id`; database RLS remains authoritative.\n- **Known limitations:** no explicit stream-to-screening metadata association has yet been verified from production rows; host/moderator role matrix and delete moderation are not implemented; vote counts/seat availability need authoritative aggregation/visibility treatment; seat checkout holds are not integrated into BuyTicket. These are not certified complete.\n- **P0 screens:** M06/M07/D06 PARTIAL; M03/D02/M08/D05 PARTIAL.\n- **NOT TESTED:** local build, lint, typecheck, unit tests, browser runtime, visual regression and authenticated E2E. No runtime PASS claimed.\n

- Follow-up hardening commit `58ed5c3c577f3f684df1ac240d3b8cd52ec3cfe9` (`src/components/events/LiveCommunityPanel.tsx`): poll vote totals are shown only to the host under current RLS visibility; seat UI explicitly states that availability is server-validated and other viewers' reservations are not exposed by the current read policy. [STATIC-VERIFIED]
\n\n## DEG-P0-LINK — canonical broadcast screening FK (2026-12-16)\n\n- `1b3dafd56439091271f35a5515741d95a93566f7`: nullable `live_streams.screening_id` FK to `screenings.id ON DELETE SET NULL`; applied and read back exact FK + UUID nullable column. [SUPABASE-VERIFIED]\n- `f149acabc4979bd22aa75baea862cd0a546d643a`: deterministic resolver in `src/services/screeningCommunity.ts` follows `live_streams.screening_id → screenings.id → content.creator_id` and checks owner equality against `live_streams.creator_id`. [STATIC-VERIFIED]\n- `d009abd4e20a607f2a8c5a187fa07251fd61a34c`: LiveWatch route uses resolver; unlinked/missing/mismatched room fails closed. [STATIC-VERIFIED]\n- Existing `live_payment_orders` contains both `screening_id` and `stream_id` FKs, but is an order relationship, not a guaranteed broadcast relationship before checkout. The new FK is the canonical association.\n- Screens M06/M07/D06 PARTIAL; M08/D05 PARTIAL; M03/D02 PARTIAL. No screen certified complete.\n- NOT TESTED: local build/lint/typecheck/tests/browser/visual/authenticated E2E.\n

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

## 2026-12-16 — Founder blueprint continuation: creator entry, accessibility and next-build ledger

- Execution branch: main; no branch or PR created.
- Source commits:
  - 1a1ad290176589a7dad2bcb4823e49c344c260d4 — legacy /apply-filmmaker and /filmmaker routes redirect to canonical /creator/onboarding; removed redundant lazy route import.
  - b031b6f24553e030c49c38a01d4c2cb96a55c35e — corrected low-contrast homepage premiere empty-state link.
  - a2bcfdcacef65b75729bb5f69608e391e6af9685 — corrected low-contrast cinema catalogue price text.
- T1 evidence: exact-commit Quality Gate run 49795052990 and Phase 2 run 49795052994 both FAILED. Accessibility audit completed with no serious/critical violations after the contrast fixes. Authenticated E2E was blocked before execution by missing DEGAME_CI_CONTROL_URL, DEGAME_CI_CONTROL_PUBLISHABLE_KEY and DEGAME_CI_OIDC_AUDIENCE. Edge Function type checks passed in Quality Gate run 49795052990.
- Migration replay blocker: local Supabase replay fails at 20261118121500_persist_live_event_format_metadata.sql. Its guarded replacement expects an obsolete create_creator_submission(jsonb) function-body fragment and correctly aborts rather than rewriting an unexpected definition. Do not weaken the guard or rewrite historical applied migrations. Prepare forward-only reconciliation after comparing canonical function definition and migration history.
- Protected DB test blocker: OIDC disposable DB target cannot load because the three non-secret bootstrap repository variables are empty. No production DB mutation was made.
- Architecture readback: Creator onboarding already reuses identity verification, business verification, Vault-backed payout submission, creator verification cases, studio accounts, team memberships/invitations and audit logs. Preserve these; do not create parallel identity, team, wallet or ledger systems.
- Not implemented / not certified: first-class Page entity and public storefront; Page KYB/settlement isolation; Page team roles mapped to existing memberships; badge registry and lifecycle; configurable milestone tracks and plaque fulfilment; creator levels and referral attribution; full 17-screen responsive benchmark; complete Studio readiness/publish transaction; seat-aware guest checkout and canonical ticket QR; live moderation roles and aggregate occupancy/polls; real payment/refund/webhook and authenticated multi-role E2E.
- Production status: no new production migration, provider activation, external integration activation or production deployment was performed in this slice.
- Next execution order: complete Creator/Studio consumer and authorization map; specify Page as a canonical sell-side entity and determine reuse/extension of tenant/studio and ledger models; prepare forward-only schema/API contracts for Pages, badge/achievement and referral domains; implement one end-to-end Page slice after schema approval; proceed to achievements/referrals and 17-screen UI integration. Keep all money movements in the existing canonical ledger and append-only reversal model.

## 2026-12-16 — Creator route authorization smoke coverage

- `7d021d9a300d4da04b19f2bf81ab1d5055afbb00` — extended `tests/e2e/premiere-week.spec.ts` with public-browser checks that `/apply-filmmaker` and `/filmmaker` converge on the protected canonical onboarding route, and that `/studio` redirects unauthenticated visitors to `/auth`. [SOURCE-COMMITTED; E2E NOT RUN]
- The test assertions cover routing/authentication only. They do not prove application submission, approval, creator entitlement, team-role authorization or authenticated Studio operations.
- Latest CI lookup for this exact push commit returned no workflow runs. Do not infer pass/fail or claim runtime execution.
- Creator permission audit confirmed current Studio route gate uses `user_roles` plus `get_my_studio_account()` approval. Studio team mutation is separately owner/ADMIN-gated in `creator-onboarding`; member roles are limited by request schema and OWNER cannot be changed. Full role-to-feature matrix and membership-based authorization remain open.
- Next: map every Studio route/action to required creator entitlement and team role, test the server-side enforcement, then implement the canonical Page model only after its ownership/legal-seller/settlement boundaries are mapped to existing identity/team/ledger contracts.


## 2026-12-16 — Studio team privilege boundary hardening

- `a890a1125fa7fc23cf2e7da35d6d3509649abdf2` tightened `creator-onboarding` team mutations: only the Studio account owner may grant, demote or revoke an ADMIN membership; only the owner may create or revoke ADMIN invitations. Existing OWNER membership remains immutable. `4b238758b5c4d3a660073744d94d975497e7ade6` ensures invitation role is loaded for revoke authorization.
- `be567ec5055fb7cc4799771cec53986a0eca82af` adds shared `creator-team-permissions.ts`; `38112ae4e5683ff65c274293b67113c9f179fd49` adds Deno contract tests for owner/admin/member boundaries. `bc4d08c772b606e4b4255a5db885b7c8391a093a` wires the shared policy into the Edge Function.
- CI for `bc4d08c772b606e4b4255a5db885b7c8391a093a`: Edge Function type checks and shared contract tests PASSED; lint, typecheck, production build, public Playwright (4 tests), and accessibility PASSED. Full workflow remains FAILED because protected OIDC test-environment bootstrap variables are empty; authenticated E2E was skipped. Local Supabase replay still safely aborts at historical guarded migration `20261118121500_persist_live_event_format_metadata.sql`. No production DB change.
- Schema discovery confirms there is no first-class Page table. Existing `studio_accounts`, `studio_memberships`, `studio_invitations`, `channels`, `content`, `wallet_ledger`, `personal_wallet_accounts` and `personal_wallet_ledger` are distinct existing contracts. Do not assume `channels` is the Page model or use personal wallet as a Page wallet. Canonical Page schema must be designed as an additive, tenant-scoped extension with legal seller and settlement ownership explicitly modelled; financial posting must still reconcile through the canonical creator revenue/settlement ledger.
- Next: finish route/action capability map and authenticated authorization matrix; prepare a forward-only Page migration proposal and contract tests; keep migration unapplied pending explicit approval and replay proof.


## 2026-12-16 — Accepted Studio member route access

- `7d5bd13374eebad49808694c97d2eb00bc6fb1af` adds authenticated `list_my_studios` to the existing `creator-onboarding` Edge Function. It returns only the caller's owned Studio accounts and active accepted memberships, with a constrained safe field projection and resolved caller role.
- `d7d489b76f458ec322b6a9ded02085f3fb460cb1` updates `ProtectedCreatorRoute`: an approved owner remains authorised through `get_my_studio_account`; an accepted member can also enter when their own active membership resolves to an approved Studio. It does not grant a global creator role or create duplicate identity records.
- `82d4388f1e929708227cdb6edcc25ad7318667bd` updates Team & Promotion to load the caller's owner/member Studio context and only request the roster when the caller is Owner or ADMIN. `648c3cc2d532ccdebddb7ffc714eb5b37e754acb` removes the obsolete paid Business-tier gate for approved Studio team seats.
- These latest commits have not yet produced a confirmed CI run at time of documentation. Do not mark route/member access certified until exact-commit lint/typecheck/build and authenticated multi-role E2E pass. The rest of Studio pages still need a full capability-by-route/action audit; membership-based route entry alone is not feature-level authorisation.


## 2026-12-16 — DEG-ADR-017 — founder verification constitution

- **Status:** Governance rule recorded; documentation acceptance pending exact-commit read-back.
- **Decision:** ADR-017 makes independent T1–T5 + PostgreSQL verification mandatory after every slice and before starting the next, until founder-declared launch or a superseding accepted ADR.
- **Non-authoritative telemetry:** GitHub Actions/OIDC, Vercel and third-party CI/deployment status cannot certify or reject a slice; report separately as context.
- **Evidence required:** exact commit and changed-file read-back; independently run static/release checks; direct PostgreSQL schema/migration/role/grant/RLS/behaviour read-back when relevant; functional/authenticated/negative-path tests; actual runtime execution. Record commands, exit codes, test IDs, logs, query results, environment and blockers.
- **Safety:** no production DB mutation; no security/migration guard weakening. Existing implementation is not retroactively verified by this governance change.
- **Source commits:** AGENTS.md `e340342b43f3b20ac69cc40fd107f002f012345b`; Master Prompt `bdcf9395d365418fcb8eb602173ab578641274e6`; Verification Protocol `948fb16874fffdeec8188911045289e519c85763`; Control Index `1ad6ed6e885b5cfbc8f77c865689f287838f092f`; README `61c9b11df03b5ec94181ada096188173b1fe3676`; Queue `6a16798a3fbf242815d000e2651123ce409209b5`.


## 2026-12-16 — DEG-ADR-017 governance propagation read-back

- **Disposition:** [STATIC-VERIFIED] governance text read back from the current `main` branch after writes. This verifies documentation propagation only; no application/runtime or database behaviour is certified by this change.
- **Commit sequence (one file per commit, main-only):** `e340342b43f3b20ac69cc40fd107f002f012345b` AGENTS.md; `bdcf9395d365418fcb8eb602173ab578641274e6` Master Prompt; `948fb16874fffdeec8188911045289e519c85763` Verification Protocol; `1ad6ed6e885b5cfbc8f77c865689f287838f092f` Control Index; `61c9b11df03b5ec94181ada096188173b1fe3676` README; `6a16798a3fbf242815d000e2651123ce409209b5` Queue; `0d822db2da643624e0959be1061d10054c29b0b2` ADR Register; `40c6752f98a654418d3d877453e2dd2562b4b646` State; `5d1a5b049a41f008e1f6659c4783d9be8766d425` Ledger; `feea06bec20e13a01d1efdedd6a004bb072a159d` agent.md; `edc3c8dc52dcb3bccdba09166b76048e23a501be` standalone ADR; `33eeddd8729096fdace12dc64ec4c8ed269a2e55` Navigation Map; `06c6272841c80fedd240e3453871a964eb95d0ce` Product Constitution; `b9f3e9b983930b9049c6f48d9af135d06d057c55` final Control Index link.
- **Read-back:** ADR-017, standalone ADR, root AGENTS.md, lowercase agent.md, Master Prompt, Verification Protocol, Control Index, Product Constitution, README, Queue, State, Ledger and NAV_MAP were fetched again from `main`; all contain the intended ADR-017 propagation (NAV_MAP updated in its subsequent dedicated commit).
- **Gate:** Exact source read-back PASS for the governance documents. Static Markdown/link validation, app build, PG checks and runtime are NOT APPLICABLE to this documentation-only change; no application source/schema was changed. No DB mutation, CI/deployment acceptance claim or product runtime certification.


## 2026-12-16 — DEG-START-VERIFY-001 — verification evidence and stop-line

- Exact commit inspected: `1b3a6ba550d99ea0db4140e0c9a321fd8163d365`; source read-back: Start `aad6c38dc00fec0443ebba786352e7076b63496f`, App `2db90f9feaf78b6a5dd3ff9b3e666fb2b1c73df3`, Auth `ada8c92186cf3f794a4b4730a95bf5efba071fcf`, CreatorOnboarding `5d43867f392d7b111f21a1731a42ac95b8cf0578`. Also inspected BrandingProvider, useAuth, ProtectedRoute and package scripts.
- Exact-SHA workflow evidence: Phase 2 run `49909826615`; Quality Gate run `49909826551`. Lint/typecheck/build, credential-free public Playwright 4/4, accessibility and Edge Function checks succeeded. Overall runs failed because the three DEGAME_CI_CONTROL_* / OIDC bootstrap variables were unset; authenticated tests and protected DB tests were skipped. External CI is supplementary only.
- T1 PASS for exact source inspection; T2 PARTIAL PASS; T3/PG N/A (no DB contract changed); T4 BLOCKED (no authenticated /start/signup/login/role-path E2E); T5 BLOCKED (no independent authenticated runtime test of /start). Public smoke tests do not cover the new start hub.
- Source limitation: journey query values affect heading and organization entity-type default only. Filmmaker, broadcaster and events currently submit through the same individual creator application; they are not separate provisioned roles. This is recorded as a scope limitation, not a failing security assertion.
- **Stop-line:** onboarding slice remains BLOCKED/PARTIAL. Do not begin Creator/Studio permission-matrix implementation until the approved disposable environment is configured and the missing authenticated /start tests/runtime checks are completed. No app code, production DB or provider configuration changed in this checkpoint.


## Founder mandate — canonical Supabase runtime, replaceable provider adapter

- DeGame already has its canonical Supabase project and authentication. Reuse the existing project and existing Supabase Auth; do not create a second cloud Supabase project, paid branch, duplicate identity store, or replacement auth system as a prerequisite for development or ordinary authenticated verification.
- Current canonical runtime project is `dxijsbbdtwtbwdaajiyn` (Supabase project `degametv`, ACTIVE_HEALTHY, PostgreSQL 17). Treat this identifier as deployment/configuration metadata only; never hardcode project IDs, URLs, keys, vendor names or credentials in product/domain logic.
- Supabase is the current configured implementation behind the database/auth provider boundary. Keep provider-specific SDKs and configuration confined to the adapter/integration layer; domain features consume stable application ports/contracts. Preserve the existing Supabase Auth user/session lifecycle and existing database/RLS contracts. A future self-hosted PostgreSQL or another provider must be swappable by replacing adapter/configuration, not rewriting product modules.
- Runtime app configuration must be injected through environment/configuration and secret adapters. Public publishable keys may be client-side; service-role/database credentials remain server-side only. Never commit secrets or place privileged credentials in browser bundles.
- Verification policy: use the existing canonical Supabase project for read-only schema/auth/config inspection and explicitly non-destructive integration smoke tests. Run migration replay, SQL security suites and destructive/lifecycle fixtures against the repository's ephemeral local Supabase/PostgreSQL stack (the same Supabase engine and migration contracts), not against production and not against a newly provisioned paid cloud project. Authenticated browser fixtures should use Supabase Auth in that isolated local stack unless a separately approved non-production fixture on the canonical project is available. Do not mutate real user, wallet, payment, ticket, identity or creator data to satisfy tests.
- The GitHub OIDC remote-test-environment control plane and `DEGAME_CI_CONTROL_*` variables are not prerequisites for the normal local-Supabase verification path. Do not configure them to point tests at the canonical production project: the existing `ci-test-environment` function explicitly rejects using its own project as the disposable test target. Reconcile/remove that unnecessary remote-target dependency only after local migration replay and equivalent verification are working; do not weaken safety checks.
- No new Supabase project/branch, database migration, production setting change, or auth mutation is authorized by this mandate. This is an architecture and verification direction, not permission to alter production data.


## 2026-12-16 — Supabase verification-path correction (founder mandate)

- Connected Supabase organization htedyycgxdfxgnqflofb lists the existing degametv project dxijsbbdtwtbwdaajiyn as ACTIVE_HEALTHY, region eu-west-1, PostgreSQL 17.6.1. This is the established canonical runtime DB/Auth project; no new project or branch was created.
- Project inspection confirms existing Supabase Auth schema and an existing authenticated user record; the repository's generated Supabase client already reads VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY and persists/refreshes sessions. Existing provider registries/bindings are present. Publishable key material was not copied into repository or echoed into governance files. No service-role key or database password was accessed or exposed.
- Supabase read-only inventory confirms the remote CI test-environment table/RPCs are absent. The repo's DEG-CI-ENV-001-platform-test-environments.sql is explicitly marked PROPOSAL ONLY, and its deployed ci-test-environment Edge Function rejects using its own project as the disposable target. Therefore the three GitHub variables are for an unnecessary second-project control-plane path, not requirements for using DeGame's established Supabase Auth/runtime.
- Exact-SHA workflow logs show local Supabase stack startup reached migration replay but failed at historical migration 20261118121500_persist_live_event_format_metadata.sql with create_creator_submission metadata contract changed; refusing unsafe replacement. This is the actual immediate engineering blocker. The remote database-security job also stops at the missing CI control variables. Existing workflow already contains a local ephemeral Supabase job; it is the correct no-new-cloud-project target once immutable migration replay is safely reconciled.
- Founder direction recorded: canonical Supabase project/Auth remains the current configured provider behind replaceable DB/Auth adapters; remote canonical project is read-only/non-destructive for verification; migration/security/destructive fixtures run against ephemeral local Supabase/PostgreSQL. Do not provision a second cloud project/branch, do not run destructive tests on production, do not duplicate Auth, and do not weaken migration/RLS guards.
- No production DB mutation, migration application, Auth-user creation/deletion, secret change, or project/branch provisioning was performed.
- Disposition: the previous onboarding slice remains BLOCKED/PARTIAL under ADR-017. The next action is migration-replay reconciliation at the historical guard, then run targeted /start authenticated tests against isolated Supabase Auth and a non-destructive integration smoke against the established project. Only after T1–T5/PG evidence passes may Creator/Studio permissions begin.


## 2026-12-16 — Founder product-first reprioritization and route audit

- Founder changed the immediate execution order to P0 17 screens → P1 Organization Pages → P2 Trust/Paid/Merit badges → P3 independent Audience/Tickets/Live/Watch milestones and physical plaques → P4 Creator/Affiliate/Partner progression → P5 fan/promoter referrals → P6 integration → P7 verification.
- Migration reconciliation is deferred to Lovable after credits refresh. Preserve all prior findings and the guarded replay blocker at `20261118121500_persist_live_event_format_metadata.sql`; no bypass, historical migration rewrite, remote migration-history edit or production DDL.
- Created `docs/product/DEGAME_17_SCREEN_ROUTE_AUDIT.md` at `e83b84e8982733553d6bc372fc501cdbbe6841d1`. This is a source-level route/component inventory only. It does not claim any screen visually, functionally, securely or end-to-end complete.
- No application source code, database schema/data, Auth users, secrets, provider settings or deployment configuration changed in this audit slice.
- ADR-017 applies unchanged. Next source slice must be P0, backend-contract-backed, isolated from unreconciled schema dependencies and independently verified before advancing.



## 2026-12-16 — P0 Home hero truthfulness correction

- Source commit: `3ad94eb5681bf24bfd4e4fcffe979755f6176fcd` on `main`.
- File: `src/pages/Index.tsx`; changed the generic hero badge from “TONIGHT ON DEGAME” to “FEATURED ON DEGAME”. The homepage selects the earliest upcoming published screening, which may not occur tonight; the old copy could misstate the actual event timing.
- T1: exact commit readback passed; blob `a5509db2cc37cf685222716694fefbed56941bcd`; exact diff contains only the badge-copy correction.
- T2: NOT RUN in this connector session (no local checkout/runtime command execution).
- T3/PG: NOT APPLICABLE; no database contract/schema changed.
- T4/T5: NOT RUN; no browser journey or runtime session executed.
- Disposition: source correction committed, but slice remains UNVERIFIED under ADR-017 until applicable static, browser and runtime checks are executed. Do not count the Home screen complete.



## 2026-12-16 — P0 Home: canonical Live Now discovery

- **Commit:** `77bd10148b74b8e06897c6eb8480f002066d2a3d` on `main`.
- **File:** `src/pages/Index.tsx`.
- Added a responsive Live Now section with loading, truthful empty and real-event states. It reads `lifecycle` from the existing `public_screenings_catalog` view and only labels a screening LIVE when the canonical lifecycle projection equals `live`; it does not infer live status from client time, fabricate stream identifiers or display viewer metrics that are not available from the public contract.
- Live cards navigate to the existing event detail route (`/movie/:slug`), where the existing lifecycle banner and ticket/entry flow remain authoritative. This does not claim direct playback authorization or a stream-room link.
- **T1:** exact commit readback passed; blob `7b3dba0feaf3fdcde7ded805f54a9b589e33b3ba`; diff limited to Home query/schema/section/import changes.
- **T3 / PostgreSQL:** read-only inspection of canonical project `dxijsbbdtwtbwdaajiyn` confirmed `public_screenings_catalog` exposes `lifecycle`, `event_type`, and the event detail/price fields used by the page. View definition is a published, public/unlisted, non-invite-only projection of `screenings`. `live_streams` had no rows at inspection time; its RLS policies are owner/admin management policies, so the browser does not query it for public discovery. No DB writes or schema changes.
- **T2:** NOT RUN in this connector session; no local checkout/runtime command execution. No workflow run was returned for this commit at audit time.
- **T4/T5:** NOT RUN; no browser journey or independent runtime session.
- **Disposition:** source and backend read-contract alignment [STATIC-VERIFIED] / [SUPABASE-READ-VERIFIED]. Visual, functional, authenticated and runtime acceptance remains UNVERIFIED. Home screen is not complete.



## 2026-12-16 — P0 discovery live-filter alignment

- **Commit:** `a4d30b97fbbefeb66269188d4935d4d1254bc1fc` — `src/pages/Cinema.tsx`.
- The `/cinema?type=live` filter now includes either existing live event type or the canonical public catalogue lifecycle value `live`, so it agrees with the Home Live Now projection.
- Query adds the already-existing `lifecycle` column from `public_screenings_catalog`; no schema change.
- T1 exact commit readback passed; blob `bd03d177378e761d02c664feadcf02b7533751f5`; diff limited to the screening schema, selected column and client filter.
- T2/T4/T5 NOT RUN in this connector session; no build/browser/runtime claim. T3 contract compatibility is covered by the previous read-only Supabase inspection confirming the public view exposes `lifecycle`.
- Disposition: [STATIC-VERIFIED] only; Cinema discovery remains UNVERIFIED and not complete.



## 2026-12-16 — P0 viewer discovery and event-detail resilience

- `77bd10148b74b8e06897c6eb8480f002066d2a3d` — `src/pages/Index.tsx`: adds responsive Live Now cards sourced only from the existing public catalogue lifecycle projection. Cards open existing event details; no fabricated playback stream ID or viewer count.
- `a4d30b97fbbefeb66269188d4935d4d1254bc1fc` — `src/pages/Cinema.tsx`: Live filter now includes canonical `lifecycle='live'` as well as the existing live event type.
- `e91708b53126047cd475554c1f5a712e819aa0a1` and `d7ad68b28a7bbe505f528a826fa85767ba755940` — `src/pages/Index.tsx`: catalogue fetch failure now renders an explicit retry state rather than falsely presenting the no-upcoming-events empty state.
- `e4c9f01a977eae378ccc502e37363bf678598ab5` — `src/pages/MovieLanding.tsx`: event catalogue fetch errors are separated from genuine not-found results and have a retry action; route parameter changes reset stale event state.
- T1: exact source readbacks and diffs passed for each commit. Latest MovieLanding blob: `aa2396e0ef8cac124032fbfc631002c9ab9c8db2`.
- T3: canonical Supabase read-only inspection confirmed the existing public screening view exposes lifecycle and event_type. No schema changes or writes.
- T2: NOT VERIFIED. GitHub Phase 2 Certification run `49919970488` was queued at the time of inspection; no final job result yet. Vercel status for the latest checked commit was `failure` with target indicating build-rate-limit/plan limit, not a source build result.
- T4/T5: NOT RUN. No authenticated browser or independent runtime session in this connector session.
- Disposition: source-level improvements only; Home, Cinema and Event Details remain PARTIAL/UNVERIFIED, not complete.



## 2026-12-16 — P0 checkout catalogue adapter unification

- **Commit:** `ec46cfe2129c71906fb48863527f8f543b24eea7` — `src/pages/BuyTicket.tsx`.
- Removed the route-local casted `screeningCatalog` PostgREST client wrapper and reused the existing shared `fetchCatalogRows` integration adapter with the same canonical `public_screenings_catalog` fields and `slug/status` filters.
- Added AbortController cancellation on route unmount and retained Zod validation of the public screening and pricing contracts. Payment initialization, provider discovery, server-authoritative pricing and payment verification remain untouched.
- T1 exact source readback passed; blob `4ab52e6a2a411d1065a1b957ce83f112ea4ae75b`; diff confirms the local query wrapper is removed and shared catalogue adapter is used.
- T2/T4/T5 NOT RUN; no local build or checkout browser session in this connector context. T3: no schema change; uses the already-inspected public catalogue view.
- Disposition: [STATIC-VERIFIED] adapter reuse only. Checkout remains PARTIAL/UNVERIFIED; verified seller identity and seat hold/payment binding are not claimed complete.



## 2026-12-16 — P0 checkout catalogue failure/retry state

- **Commit:** `c12045aabb1cd653aa93d0805c1f4d86ca7162a6` — `src/pages/BuyTicket.tsx`.
- Checkout now distinguishes an unavailable/invalid catalogue or pricing contract from a genuinely missing/unpublished event. It offers retry and explicitly states that no payment has been started while event details are unavailable.
- Retry repeats the shared `fetchCatalogRows` adapter request; payment provider initialization and all payment mutations remain downstream and are not invoked by this retry.
- T1 exact source readback passed; blob `68b1b63947c466e7c953b2632ddbf2e2b1075fd6`.
- T2/T4/T5 NOT RUN at this exact commit; its GitHub quality/certification runs must be checked before considering the slice statically validated. No schema changes.
- Disposition: [STATIC-VERIFIED] only; checkout still PARTIAL/UNVERIFIED. Public verified seller identity and seat reservation/payment linkage remain unresolved backend contract requirements.



## 2026-12-16 — Checkout route state reset and seller-identity contract boundary

- **Commit:** 8bfe6b98434f34351b115770a47fa070a7201e13 — src/pages/BuyTicket.tsx. Route changes now clear the previous screening/error state and return to loading before resolving the new slug, preventing stale event data from remaining visible during navigation. T1 exact readback passed; blob 25b569d9a0f460fe13e68dfa335fbb2df704fba7.
- **Read-only PostgreSQL inspection:** no public creator/profile/organization/seller view exists in the inspected public schema. profiles is owner/admin-readable, creator_verification_cases is owner-readable, and studio_accounts is owner/admin-readable. These contain KYC/KYB, legal, banking and verification details and must not be exposed through a client-side workaround.
- Therefore P0 checkout's verified seller identity panel is BLOCKED pending a safe public seller-identity contract/projection that exposes only approved public fields and a verified state, not raw identity evidence. Do not query private profiles, verification cases or studio account financial/legal columns from public checkout.
- T2: Phase 2 Certification run 49920513670 for checkout changes has reported lint, typecheck and production build SUCCESS; browser E2E remains in progress at last check. Quality Gate run 49920513773: Edge Function contract/type checks SUCCESS; remote disposable DB job blocked by missing OIDC test environment; local migration replay still running at last check and is known to fail at the guarded metadata mismatch. Do not count those DB jobs as passing.
- T4/T5: authenticated checkout/seat lifecycle and independent runtime acceptance remain NOT VERIFIED.



## 2026-12-16 — P0 Cinema catalogue retry and truthful empty state

- **Commit:** 2e842f22a27d84ed5a380977a4b6218059442161 — src/pages/Cinema.tsx.
- Added a retry action for catalogue load failures. Retry clears stale rows, restores loading and reuses the same public catalogue queries.
- The page no longer displays “No published titles” or “No matching events” as if the catalogue were genuinely empty when the backend query failed.
- T1 exact source readback passed; blob e890a14a7c4a668dfb4785f4aa685c49e4df86db.
- T2/T4/T5 NOT RUN at this exact commit; GitHub Actions for the latest source commit must be checked. No schema change; same canonical public views.



## 2026-12-16 — Public discovery view security readback

- Read-only PostgreSQL inspection confirmed both public_screenings_catalog and public_content_catalog have reloptions security_invoker=true and security_barrier=true.
- The underlying screenings RLS SELECT policy for anon/authenticated permits only status=published, event_visibility public/unlisted, and invite_only=false. The content RLS SELECT policy permits only published content. Creator writes remain authenticated and creator-owned.
- This confirms the Home/Cinema Live Now and catalogue additions are using the existing intentionally public, RLS-filtered read surface rather than bypassing RLS through a view. No DDL or data writes were performed.
- This is a T3 contract/security readback only; it does not replace browser or authenticated user journey tests.



## 2026-12-16 — CI evidence for P0 checkout route reset

- Phase 2 Certification run 49920646615 checked out main at the checkout route reset commit 8bfe6b98434f34351b115770a47fa070a7201e13.
- Passed: lint, typecheck, production build, Playwright browser installation and credential-free public browser E2E.
- Failed only at the protected authenticated-test environment bootstrap step, “Load admin-managed test environment using GitHub OIDC”, because the DEGAME_CI_CONTROL_* test-control variables are empty. This is not evidence of an application-code failure, but it means authenticated E2E did not run.
- The workflow conclusion is therefore FAILURE / BLOCKED for full certification; do not report the checkout screen as fully tested or complete. Remote disposable DB and local migration replay jobs are tracked separately and remain blocked by the deferred migration/test-environment issues.



## 2026-12-16 — P0 Studio publishing truthful partial-success handling

- **Commits:** 2dfba809e6b7d62d7628a6030b3931f38da532ef and aea581d8e53c5df1bf48eb18223f10a22962dbe0 — src/pages/studio/StudioSubmit.tsx.
- Fixed a false-success path: when the canonical base-currency price update or manage-live-pricing operation fails after create_creator_screening has already created/published the screening, the UI now preserves the created screening identity, records an explicit setup warning, suppresses the generic success toast, and displays an amber warning state. It does not invite the user to resubmit and accidentally create a duplicate screening.
- This is honest partial-success reporting, not a fix to the underlying backend transaction boundary. The current RPC publishes before subsequent pricing/provider configuration; the public event may therefore exist while pricing is incomplete. A server-side atomic readiness/publish gate remains a Lovable migration/backend handoff blocker. Do not apply a schema workaround here.
- T1 exact readback passed for the source changes; latest blob 3a1caea500b528090953a7e30eec7dd2172b001f.
- T2/T4/T5 NOT RUN at this exact commit; CI must be checked. No database/schema changes.



- Follow-up commit 7e19aeccd048d897a2e62eaacc9c7d2324d7a7c8 clarifies that the existing server workflow has already published the event and instructs creators not to promote or sell it until pricing setup is corrected. Exact source readback passed (blob 72024faf6f8a65654163990879678ef6a171c5ab). No schema changes; CI run 49921412828 queued at last check.



## 2026-12-16 — P0 Studio screening pricing write boundary corrected

- **Commit:** 96888eb454b769a1e291323ba4132ea029f19ce3 — src/pages/studio/StudioSubmit.tsx.
- Removed the post-create client-side UPDATE against screenings.price_amount/price_currency/replay_price_amount/replay_price_currency. The existing SECURITY DEFINER create_creator_screening RPC already validates the authenticated approved creator and atomically inserts the canonical base_price/base_currency from p_location_pricing in the same screening creation transaction. Checkout Edge Functions and public catalogue consume base_price/base_currency.
- Read-only Supabase evidence: screenings has no creator UPDATE RLS policy; the existing RPC is the authorized create boundary. No public SQL functions or public views reference the legacy price_amount field. No DB writes or schema changes were made.
- Live-only manage-live-pricing remains in place for access model/replay settings, and its failure is still surfaced as a published-but-incomplete warning. This avoids an unauthorized/ineffective client update and removes a false legacy-price failure path.
- T1 exact source readback passed; blob 89c3827e1cbcbb06e733baf4ff1cbe070c119d57. T2/T4/T5 NOT RUN at this exact commit; check Actions. T3 read-only contract/security inspection passed.



## 2026-12-16 — P0 event creation preview

- **Commit:** 666036f14a472344183c66adcdbc150b4cb83499 — src/pages/studio/StudioSubmit.tsx.
- Added a responsive event page/pass preview to the existing creation step for live events and ticketed premieres. It derives artwork, title, description, date/time, device timezone and price from the creator's current form inputs and clearly labels itself as a preview, not a published event or valid ticket.
- No fake event data, backend calls, schema changes or new provider dependencies were added. Existing creator-screening RPC and pricing adapters remain authoritative.
- T1 exact source readback passed; blob 675e30eef073be47f69d0e860b8593a29db095f4. T2/T4/T5 NOT RUN at this exact commit; check CI. The underlying event creation flow remains PARTIAL pending authenticated lifecycle, timezone persistence and runtime testing.



## 2026-12-16 — CI evidence for Studio pricing boundary correction

- Phase 2 Certification run 49921677287 checked out the creator screening pricing boundary correction commit 96888eb454b769a1e291323ba4132ea029f19ce3.
- Passed: lint, typecheck, production build, Playwright browser installation and credential-free public browser E2E.
- Protected authenticated E2E setup failed at “Load admin-managed test environment using GitHub OIDC”; authenticated journeys did not run. This remains BLOCKED by the currently empty DEGAME_CI_CONTROL_* test-control environment and is not an application pass.
- DB replay/security verification remains separately blocked by the deferred migration replay guard and missing remote disposable test environment.



## 2026-12-16 — P0 accessibility audit fixes from real CI evidence

- The DeGame Quality Gate accessibility audit (run 49920513773, job 153857566943) identified one blocking color-contrast issue on Home Live Now: the “Happening now” label and “Explore live events” link used low-contrast primary/alpha text. Commit bd09d91c9d8c3fbb55c8826261f47a8f4285a88b changes these to high-contrast white text.
- The same audit reported moderate page-has-heading-one findings on the invalid Movie and Checkout test routes. Commits 2ddcce0d0ae9d9b67c6b1bcf05f517eeebaf09a8 and a6d8df551884c925f1edd901b02ec251f7a8de13 promote the unavailable/not-found page headings to h1.
- The invalid secure watch-link route reported missing main landmark, missing h1 and content outside landmarks. Commits e6f8791a9e2df5b0b0b526d0ccd3dba1b4c73f0a and 2c2bbd7dc6a824ea26e49e6684de3c34c6c07f55 add a page-level main landmark to loading/error/success states and an h1 to Access Denied.
- T1 exact source readbacks passed. Re-run accessibility is queued in Quality Gate run 49922402656 at last check; these changes are not yet certified until that run completes.
- No schema changes. Public browser E2E/authenticated test state remains separately tracked.



## 2026-12-16 — P0 Creator dashboard truthful data/error states

- **Commits:** 0d341885131f2ddae8a5bf3141420974c3c0d9ab and 6763497917a44355cef2874eaf7c6794dfc035ce — src/pages/studio/StudioDashboard.tsx.
- Content, screening and wallet-ledger query errors are now tracked independently. The dashboard distinguishes unavailable data from a genuinely empty creator catalogue or no scheduled events, marks affected metrics “Unavailable” rather than showing misleading zeroes, and provides a retry action. A failed request no longer looks like a new creator account with no titles or no earnings.
- Existing content ownership filter and the existing wallet_ledger source remain unchanged; no new ledger or wallet was introduced.
- T1 exact source readback passed; latest blob aab543dbabf5ac53f1e86c9cefadb23e534c1293. T2/T4/T5 NOT RUN at this exact commit; CI pending. No schema changes.



## 2026-12-16 — P0 Creator dashboard/catalogue scope and RLS gap

- **Commits:** 0d341885131f2ddae8a5bf3141420974c3c0d9ab / 6763497917a44355cef2874eaf7c6794dfc035ce / 038e17c731475f8481ef1dfe2d4d4f2d9b7ebbc1 — src/pages/studio/StudioDashboard.tsx; 33b3063e5c02587a6994fc01b3deea5476160396 — src/pages/studio/StudioMovies.tsx.
- Dashboard metrics now describe the actual published catalogue and screenings read scope, not an unverified total of all creator drafts. Query failures show unavailable states and retry rather than false empty data/zero earnings. Catalogue screen now explicitly states that it lists published titles only and that drafts/pending submissions are not exposed by the current creator read contract.
- T3 read-only PostgreSQL evidence: content SELECT policies for anon/authenticated expose published content only; there is no creator-owned SELECT policy for draft content. screenings has creator-owned SELECT via content ownership and public published-event SELECT. wallet_ledger has authenticated SELECT limited to auth.uid() = user_id or super admin. No policy or schema was changed.
- This means the existing browser queries cannot list unpublished creator drafts. Do not bypass RLS with client credentials or expose service-role data. Lovable's deferred migration/security work must add/reconcile an owner-scoped content read contract (or an approved authenticated Edge Function backed by service role) before drafts can be included. Current UI truthfully presents only the data actually available.
- T1 exact source readbacks passed; latest StudioDashboard blob fab01c35a8d0eb7ee2c8722c92d654666aa832fa; StudioMovies blob 39e52c5fa5c6a03bf2c074090ae45fa94f7b5ddd. T2/T4/T5 not yet verified for these commits; Actions queued.



## 2026-12-16 — P0 Wallet & Earnings truthful failure states

- **Commit:** 8703a35c2f7b218512a865e6596d8a8ec73939dd — src/pages/studio/StudioEarnings.tsx.
- Wallet balance RPC, withdrawal history and tip/gift ledger reads now report their errors independently. The page shows retry and “unavailable” states instead of treating failed reads as no earnings/no withdrawals/no contributions. Existing withdrawal RPC and creator-request-refund provider path are unchanged.
- The canonical wallet_balance_by_currency RPC and wallet_ledger remain the sole financial source; no duplicate wallet or ledger introduced.
- T3 read-only RLS inspection confirmed wallet_ledger SELECT is restricted to the authenticated user's own user_id (or super admin). No database changes.
- T1 exact source readback passed; blob 540231e1bcf0438a645c3dc96abccb0a9bc106ce. T2/T4/T5 not yet verified for this commit; CI pending.



## 2026-12-16 — P0 Team & Promotion workspace error and approval states

- **Commits:** ff6235cb2be5b48c0415ead2741c4da681b94f06 and 749a5953cf631b411d6489776bd83fa23ab451c3 — src/pages/studio/StudioTeam.tsx.
- Team workspace now tracks failures from Studio account discovery, invitations, team roster, event catalogue and banner requests; displays a retry action and does not silently interpret failed reads as zero seats or no members. Pending Studio approval is distinguished from a missing Studio account; team management remains locked until approval.
- Existing creator-onboarding Edge Function and stored role vocabulary remain unchanged. No role records, memberships, schema or provider configuration changed. Requested Page capability roles still require a future mapping to the existing Studio role contracts.
- T1 exact source readback passed; latest blob 4c0814873513337f4e2cbecf4909357274f60f90 (prior to the small pending-approval copy follow-up; follow-up commit 749a5953cf631b411d6489776bd83fa23ab451c3). T2/T4/T5 not yet verified; CI pending.



## 2026-12-16 — P0 Admin Mission Control dashboard currency and error integrity

- **Commits:** d52f95b6b3344f9406712e90781b2a78354f7ef1 and 819f643966d47d0e48ff1ba6f3a08a4907510abd — src/pages/admin/Dashboard.tsx.
- Replaced the hardcoded NGN/USD formatting with Intl currency formatting using each ticket's stored currency. Gross ticket sales are grouped and displayed by transaction currency rather than incorrectly summing NGN, USD and other currencies into one number. The label is explicitly “Gross ticket sales”; Creator net earnings remain in the canonical wallet/ledger surface.
- Ticket, screening, recent-ticket and submission query failures now produce unavailable states with retry instead of fabricated zero/empty dashboard data. “Non-completed tickets” replaces the inaccurate “Pending Tickets” count.
- T1 exact readback passed; latest blob ac4a5c329f6907c6208d6a3b44e05fe8a96e9e25. T2/T4/T5 not yet verified for these commits; CI pending. No schema changes.



## 2026-12-16 — P0 God Mode and Admin dashboard data integrity

- **Commit:** 13bfd49778a3b3587b1b03fb61bf6e45d2fc2b74 — src/pages/admin/Godmode.tsx. Privileged settings, profiles, roles, Studio accounts, screenings, audit trail, currency configuration and banners now track query errors and provide a retry action rather than silently showing empty control panels.
- **Commits:** d52f95b6b3344f9406712e90781b2a78354f7ef1, 819f643966d47d0e48ff1ba6f3a08a4907510abd and 500a8b0c9eebe17dd3f74a01fb751dfad175d170 — src/pages/admin/Dashboard.tsx. Admin ticket revenue is grouped by stored currency, formatted with Intl.NumberFormat, and clearly labeled gross ticket sales; query errors are unavailable/retry states, and snapshot metrics are no longer described as real-time.
- Existing privileged routes, AdminLayout authorization, settings mutation functions, and wallet adjustment Edge Function remain unchanged. No new role grants or schema changes.
- T1 exact source readbacks passed. T2/T4/T5 pending CI and authenticated admin journeys.



## 2026-12-16 — P0 verification and moderation queue integrity

- **Commit:** 3548fea1ea804e24c5238a42204d9b4515ad66b9 — src/components/admin/CreatorVerificationPanel.tsx.
- Verification queue loading now has explicit loading, failure and retry states; a failed queue read can no longer masquerade as “No cases in this queue.”
- Approve, reject, request-information, suspend and appeal-resolution actions now require an explicit reviewer reason of at least three characters. The previous implicit generic default reasons were removed, ensuring the authenticated admin's decision rationale is intentionally supplied and can be recorded by the existing admin-creator-verification Edge Function.
- Existing verification provider evidence, decision Edge Function, status lifecycle and audit persistence remain unchanged. No schema or role changes.
- T1 exact source readback passed; blob b564e6c81e748185cf05ddd635425b93f3ef2ec3. T2/T4/T5 pending CI and authenticated admin verification journeys.



## 2026-12-16 — Admin dashboard typecheck correction

- Earlier Phase 2 Certification runs 49923963375, 49923999553 and 49924142081 failed typecheck on the same Admin Dashboard issue: the ticket currency column is nullable but was passed directly to Intl.NumberFormat.
- Commit 70169b98f55eab2eaac34a6baa82d42e54085591 now renders “Currency unavailable” when a ticket has no stored currency rather than inventing a fallback. Exact readback passed (blob c4a2519fd328f2edfb731a1e7d36882bbdcd114a).
- New Quality Gate run 49924327592 is queued at last check; typecheck/build/accessibility are not yet re-certified after this correction.



## 2026-12-16 — P0 Live broadcasting/control-room reliability

- **Commits:** 5d9ce659ffc453f68599044a75606ecc3fdbd75d / bc9946df833a57fd792aa999aa1b54e2ae00d309 / f0faea51bd891e97e6972589d2880cf8887eba5c / 3073e8ebc74978fffef957e70e35d0d22410e4ce / 534b61a7da89f317cb205b56293b954ad17dda1c — src/pages/studio/StudioLive.tsx.
- Added explicit event-list loading/error/retry states and provider lifecycle loading/error states. Encoder provisioning is disabled until the selected event's provider-controlled lifecycle is successfully read.
- Status labels now derive from the existing broadcast_lifecycle_status enum (DRAFT, SCHEDULED, WAITING_FOR_ENCODER, ENCODER_CONNECTED, LIVE, ENCODER_DISCONNECTED, ENDING, PROCESSING_REPLAY, REPLAY_AVAILABLE, PUBLISHED_VOD, ARCHIVED, PROVISIONING_FAILED, REPLAY_FAILED, CANCELLED), rather than presenting local browser state as provider truth.
- Event selection is locked while encoder credentials are active so the control room cannot accidentally switch away from the stream it must end. Recovered already-provisioned streams no longer produce a false “credentials issued” success toast; the one-time key limitation is explicit. Successfully saved pricing is reflected in the current event state only after the backend confirms success.
- Existing media-provider-control, manage-live-pricing and get_my_live_stream_lifecycle contracts are reused. No streaming provider hardcoded, no schema changes, no credentials exposed.
- T3 read-only PostgreSQL enum inspection confirmed the lifecycle values above. T1 exact source readback passed; latest StudioLive blob 41c4c6217869e9108a0797c62a8a3ffd63d816e3. T2/T4/T5 pending CI and authenticated provider/encoder journeys.



## 2026-12-16 — P0 Creator screening schedule resilience

- **Commit:** bc236bd708780d72582740a294e57506b2bf8c1e — src/pages/studio/StudioScreenings.tsx.
- Screening and owned-content reads now distinguish query failures from a genuinely empty published screening list. Added retry, cancellation on unmount and truthful empty-state wording scoped to published approved content.
- Existing creator ownership filters, screening lifecycle controls, EventCommerceSettings and EventInvitations are unchanged. No schema or provider changes.
- T1 exact source readback passed; blob 3fff4db3327f2e05667e504d37c4f311b14b202e. T2/T4/T5 pending CI and authenticated creator lifecycle tests.



## 2026-12-16 — P0 Checkout seat-selection backend boundary

- Read-only PostgreSQL inspection of the existing seat system: reserve_screening_seat is SECURITY DEFINER but requires auth.uid(), exactly one ticket/order binding, and a 1–20 minute hold. Pending guest/live payment order references are validated before a held reservation is inserted. Active held/confirmed seats are protected by the partial unique index on (screening_id, seat_id).
- screening_seats SELECT is authenticated-only; screening_seat_reservations SELECT is owner/host-only. Anonymous checkout cannot read a seat map or reservation occupancy under the current RLS policies.
- No confirm/release/expiry SQL functions or reservation/payment-order triggers were found in the inspected public schema. The only relevant payment-order trigger found synchronizes early-bird reservation state; it does not finalize seat reservations.
- Therefore seat selection cannot safely be bolted onto BuyTicket as a client-only UI: there is no public seat availability projection, and the current payment lifecycle does not expose a complete hold→payment→confirm/release contract. Do not create held seats that can remain unconfirmed or expose other users' reservation rows. Lovable's deferred migration/backend work must reconcile a safe public availability projection plus idempotent payment finalization/reversal before checkout seat selection is enabled.
- No schema or data changes were made.



## 2026-12-16 — P0 Creator/Studio upgrade fee configuration

- **Commits:** 0ec8528bdb11e74350fcd6656919f89a76765af7 and 048abdb58fa0c03a73643fe7f2e38d64a957c0be — src/components/studio/TierUpgradeCard.tsx.
- Removed hardcoded Creator 10% / Business 7.5% fee copy and now read the existing public platform_settings.commission_rates configuration through the existing Supabase integration. Values are schema-validated and formatted with Intl.NumberFormat; tier submission is disabled if the current configuration cannot be verified, with retry available.
- Removed hardcoded NG registration/bank-country defaults; applicants must enter the actual registration and bank country rather than inheriting an assumption.
- Read-only PostgreSQL confirmed commission_rates is marked public and currently contains the configured creator/business fractions. No settings were changed.
- Existing Studio account RPC, KYB upload, verification provider adapter and account submission lifecycle remain unchanged. No duplicate commission registry or provider.
- T1 exact source readback passed; latest blob 6dfafbd1dfd99b0fd498e37f32c8f23c0c03027c. T2/T4/T5 pending CI and authenticated upgrade journeys.



- Follow-up commit 456ce8c94e41fd75e5f387c176be36cb6724748a distinguishes automated business-provider verification failure from successful activation and ordinary pending review. If the provider call fails or returns an invalid contract, the UI now warns that verification was not granted instead of displaying a success toast. Exact source readback passed (blob 2d1ea0e099d1550dd4116fecc3e613294c2399ce).



## 2026-12-16 — Creator dashboard financial source unification

- **Commit:** 9ec144e2c1736b98f70acdd77bc5ec9e5e844094 — src/pages/studio/StudioDashboard.tsx.
- Replaced the dashboard's direct wallet_ledger sales-only aggregation (which omitted refund/reversal/withdrawal effects) with the existing wallet_balance_by_currency RPC, and renamed the metric to “Available balance” using the RPC's withdrawable amount grouped by transaction currency.
- T3 read-only PostgreSQL inspection confirmed the RPC filters wallet_ledger by the requested user_id and enforces _user_id = auth.uid() or super-admin; it subtracts non-rejected/non-failed withdrawals and separates escrow from withdrawable balance. No new wallet, ledger or balance calculation introduced.
- T1 exact source readback passed; blob 1663114c0970c7133ad816d60567068001465b16. T2/T4/T5 pending CI and authenticated dashboard journeys.



## 2026-12-16 — P1–P5 backend contract inventory (read-only)

- Read-only public-schema inventory found no base tables with names/contracts for organization Pages, Page followers/sub-Pages/ownership claims, badge registry, achievement/milestone tracks, plaques/fulfilment, referrals or affiliate attribution.
- Read-only function inventory found no public Creator storefront/profile, organization Page or achievement/referral RPC contract. Existing studio_accounts and creator verification are the current Studio onboarding/identity foundation, not a canonical multi-type organization Page model.
- Therefore P1–P5 cannot be delivered as connected, secure functionality on the current deployed schema without additive backend contracts. A frontend-only implementation would be disconnected/fake and violates the founder's completion standard. Do not create client-side mock registries, localStorage-based achievements, or a second wallet/commission ledger.
- The founder has explicitly deferred migration reconciliation and final schema work to Lovable. Keep P1–P5 queued behind Lovable's certified additive schema/backend contract work. Source-level UI/contract design can be prepared later, but must not be presented as functional until the deployed contract exists and passes ADR-017.
- No DDL, data writes, migration edits or project changes were performed.



## 2026-12-16 — Lovable deferred-work handoff artifact

- Created docs/governance/LOVABLE_DEFERRED_WORK_HANDOFF.md at commit 297e0c40739527f531dcfb9a013da1888441c536.
- Consolidates the 277-file migration reconciliation blocker, guarded local replay mismatch, existing canonical Supabase project strategy, read-only RLS/financial/seat/seller findings, and required additive backend contracts for creator drafts, seller identity, seat lifecycle, Pages, badges, milestones/plaques, progression and referrals.
- This artifact is documentation only. No migration, schema, production data, Auth user, secret or provider configuration was changed.



## 2026-12-16 — Latest product-source CI evidence

- Phase 2 Certification run 49925919618 checked out the Creator dashboard canonical-balance commit 9ec144e2c1736b98f70acdd77bc5ec9e5e844094, which includes the preceding Studio, Admin, Team, Earnings, Live control-room, TierUpgradeCard and verification-queue source changes.
- Passed: lint, TypeScript typecheck, production build, Playwright browser installation and credential-free public browser E2E.
- Failed at the protected test fixture bootstrap step “Load admin-managed test environment using GitHub OIDC”; authenticated E2E was skipped. This remains a CI fixture/control-plane blocker, not an application-code pass.
- DeGame Quality Gate run 49925919727 is queued for accessibility and database/local migration checks at last check. No accessibility or DB certification is inferred from the Phase 2 run.



## 2026-12-16 — Client preview deployment status

- Latest main commit at this check: 34441960deb3661c0b9fd4b2958b72ea9494409a.
- GitHub combined status reports Vercel = FAILURE with target `upgradeToPro=build-rate-limit`. This is a Vercel build quota/plan limit, not a source build result. Phase 2 Certification separately passed lint/typecheck/build/public browser E2E for code at 9ec144e2c1736b98f70acdd77bc5ec9e5e844094.
- No deployment was forced and no hosting plan/billing changes were made. Client preview is source-buildable but the latest Vercel preview deployment is BLOCKED by the current Vercel build-rate limit.


## 2026-12-17 — DEG-BASELINE-001 — production-derived local schema baseline

- **Disposition:** PARTIALLY_COMPLETED. The local baseline reset and requested function read-back passed; the applicable SQL lint and security-test gates did not. No user-facing feature slice was included: the active request was to finish the founder-authorized migration-baseline operation, and no unrelated feature work was added while database security checks were failing.
- **Repository/commit:** `main`; baseline commit `cdc90b8c42f7545d59bb4f9fb1847032da7da117`. Exact committed file: [20261217135129_production_schema_baseline.sql](../../supabase/migrations/20261217135129_production_schema_baseline.sql). Final file SHA-256: `42b631c1ecf5bfc3760ab7b8de2d373c5cedd2bc761b5ff1c79cfa6ba80f5f53`.
- **Archive:** [migrations_legacy_archive/](../../supabase/migrations_legacy_archive/) contains 278 SQL files; prior SHA-256 comparison confirmed all archived files byte-identical. The committed active migration directory contains exactly one SQL file.
- **Read-only remote extraction:** `supabase link --project-ref dxijsbbdtwtbwdaajiyn` succeeded. `supabase db pull --linked` stopped on remote/local migration-history mismatch and generated no baseline; no `supabase migration repair` was run. `supabase db dump --linked --schema public --file /tmp/degametv-production-public-baseline.sql` succeeded read-only. The unformatted dump SHA-256 was `dd3bb9de0d540cf4dc2bbff7e4f56ded8000dcd5d11b7d19beb53cd0fefeac0e`; only whitespace/terminal blank lines were normalized before commit. No production DDL, data writes, migration-history changes or `db push`.
- **T1:** `git show cdc90b8c42f7545d59bb4f9fb1847032da7da117:supabase/migrations/20261217135129_production_schema_baseline.sql | sha256sum` matched the worktree file. `git diff --cached --check` passed. The baseline was read back from that exact commit.
- **T2:** `supabase db reset --local` passed on the exact commit (exit 0; CLI warned no `supabase/seed.sql` matched). `supabase db diff --local --schema public` passed with “No schema changes found.” `supabase db lint --local --level warning --fail-on error --schema public` failed (exit 1) on five existing function errors: `get_my_wallet_activity` missing `activity_type`; `claim_free_live_ticket` uses enum value `starting`; `get_event_contribution_feed` has ambiguous `id`; `refund_personal_wallet_ticket` and `register_release_domain` each have an `ON CONFLICT` without a matching unique/exclusion constraint. Unused-variable warnings were also reported.
- **T3 / PG:** Direct local PostgreSQL read-back found one migration row (`20261217135129`), 88 public tables with RLS enabled, 10 FORCE RLS tables, 135 policies, 40 public triggers, 127 public functions and 464 constraints. `public.create_creator_submission(_application jsonb)` exists, returns `jsonb`, is owned by `postgres`, and is `SECURITY DEFINER`; its definition contains `live_event_format`, `release_strategy`, `dynamic_metadata` and `industry_metadata`. Its current ACL includes EXECUTE for `anon`, `authenticated` and `service_role`; this slice did not change those grants or run a behavioral anonymous-call probe.
- **T4:** `supabase test db --local` failed (exit 1). All 18 SQL files reported zero TAP subtests; 16 aborted on assertions and two exited without tests. Failures include personal-wallet mutation grants, client table-wide privileges, anonymous financial-table reads, playback RPC grants, provider credential exposure, Studio account reads, missing FORCE RLS, and missing admin/config seed fixtures. This is not a passing security suite; causes need separate local triage.
- **T5:** `[RUNTIME-LOCAL]` The disposable Supabase PostgreSQL container started healthy, reset successfully from the committed migration, and passed direct SQL read-back. The application/browser runtime was not exercised.
- **CI/next action:** The main-branch migration-replay workflow is configured but its post-push result is pending and is supplementary only. Do not use this baseline for production deployment. Triage the lint/security failures and required local fixtures without weakening guards or mutating production, then resume the queued product journey. Full slice acceptance remains UNVERIFIED.


## 2026-12-17 — DEG-BASELINE-001 — publication outcome

- `git push origin main` succeeded. `git ls-remote origin refs/heads/main` confirmed `6cd2ce4f855777e3ad4ad8ce8e61bcc7b738001d`, including the baseline and initial governance records.
- GitHub Actions migration replay run [50071512143](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50071512143) for that exact SHA completed FAILURE. `gh run view --json` returned no job details and `gh run view --log-failed` returned “log not found”; the cause is unavailable. This is supplementary telemetry, not acceptance authority.
- The push changed repository `main` only; no production database command was run.



## 2026-12-17 — DEG-TANSTACK-001 — TanStack Start SSR and file-route migration increment

- **Source:** `main`, exact tested SHA `da2dd93a762e3e617c9a22ef873478d2825a5bba`. Direct commits only; no branch or PR.
- **Runtime:** Vite 8, TanStack Start, TanStack Router, Nitro 3, Node `>=22.22.0`. Added Vercel TanStack Start framework configuration; removed the old SPA rewrite and `index.html`/React createRoot entry. Root document, metadata and CSS now live in `src/routes/__root.tsx`; every existing route is represented by TanStack file routes.
- **Route compatibility:** Existing pages, feature gates, ProtectedRoute/ProtectedAdminRoute/ProtectedCreatorRoute, AuthProvider, RuntimeConfigProvider, BrandingProvider, TenantProvider, QueryClient and Supabase client were retained. Page-level React Router APIs are isolated behind `LegacyRouteBridge` while those components are migrated. Do not describe React Router as fully removed.
- **PWA:** Replaced the SPA PWA navigation fallback with the TanStack/Nitro PWA integration, Workbox service worker and generated manifest. Existing Unsplash image caching is retained. The server build prerenders only `/`; link crawling and automatic static-route discovery are disabled.
- **Security verification:** The smoke script fails if protected `/admin`, `/dashboard` or `/studio` pages are emitted as public static HTML. Build logs confirm exactly one prerendered route, the homepage.
- **Exact-SHA CI evidence:** TanStack dependency preflight run [50181023561](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50181023561) passed: lockfile regeneration, `npm ci`, production build, TypeScript typecheck, Nitro server startup, 64 SSR route requests, service-worker and manifest HTTP checks, and protected-route static-output assertions.
- **Limitations:** Authenticated browser E2E, full React Router removal, production Vercel deployment and complete ADR-017 T1–T5 acceptance remain open. The workflow's npm install uses `--legacy-peer-deps` for the documented optional Nitro v3 prerelease peer mismatch in `@vite-pwa/tanstack`; exact lockfile installation and production build passed.
- **Database/provider safety:** No production Supabase calls, schema/DDL/data changes, migration edits, Auth changes, wallet/ledger changes, provider activation or deployment were performed.


### 2026-12-17 — DEG-TANSTACK-001 — route inventory follow-up

- Added the explicit /admin/settings not-found index route to preserve the previous unknown-route behavior under the new TanStack parent layout.
- Exact source SHA `3ebdd5c23ca94f7388d7730d2c8e2a7720ccde8d`; TanStack preflight run [50181534993](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50181534993) passed build, typecheck, 65 SSR route requests, PWA asset checks and protected static-prerender assertions.


## 2026-12-18 — DEG-TANSTACK-001 — native route generation and CI evidence

- **Committed output:** `790f647e8f6129aaf6a2cf8ecceb5d7d4cb9da85`, direct on `main`. CI generated 62 native TanStack file-route components, replacing the shared page-key registry/renderer with direct lazy page imports and route-local authorization/feature wrappers.
- **Removed:** `src/components/routing/LegacyRouteBridge.tsx`, `src/components/routing/legacy-route-registry.tsx`, `src/components/routing/RoutePage.tsx`, `src/components/routing/route-page-elements.tsx`, and direct `react-router-dom` dependency. The npm lockfile was regenerated from `package.json`.
- **Audit:** Exact CI output: 0 direct React Router imports; 0 LegacyRouteBridge references; 0 RoutePage catalog references. The page-level navigation adapter is implemented with TanStack Router APIs and remains only to preserve existing component call signatures.
- **CI run:** [50187859135](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50187859135) passed all executed steps: route generation, audit, lockfile regeneration, npm ci, production build, TypeScript typecheck, Nitro SSR smoke (65 route URLs, PWA assets and protected static-output assertions), Chromium installation and focused E2E. Playwright: 1 passed, 4 skipped.
- **Skipped tests:** Viewer/creator/admin authenticated journeys require `DEGAMETV_E2E_VIEWER_EMAIL/PASSWORD`, `DEGAMETV_E2E_CREATOR_EMAIL/PASSWORD`, and `DEGAMETV_E2E_ADMIN_EMAIL/PASSWORD` GitHub secrets. Anonymous guard checks require `DEGAMETV_E2E_BASE_URL` for a dedicated Supabase-backed test deployment. These were not available in the run; authenticated behavior is not certified.
- **Vercel:** The latest main production deployment inspected was CANCELED because the project's Ignored Build Step command skipped the build (`dpl_CmET9uRigrJ22i7W1DWcdNUUTxhe`). No READY deployment for the current main SHA was found. The setting was not changed and no deployment was forced.
- **Scope guard:** No production Supabase operation, DDL, migration edit, Auth change, wallet/ledger change or provider configuration change was made.
- **Disposition:** Implementation of the TanStack runtime/file-route migration is materially complete at source/CI level. Queue item remains IN PROGRESS pending authenticated role E2E, a READY Vercel deployment for current main, production-domain smoke and ADR-017 T1–T5 acceptance.


### 2026-12-18 — DEG-TANSTACK-001 — post-generation idempotence verification

- Follow-up TanStack preflight [50188528511](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50188528511) passed on the committed native file-route tree. The generator correctly no-oped after the catalog had been removed; the audit again reported zero direct React Router imports, zero LegacyRouteBridge references and zero RoutePage catalog references.
- Lockfile regeneration, npm ci, production build, TypeScript typecheck, Nitro SSR/PWA smoke, Playwright installation, focused navigation E2E and the now-idempotent generated-route commit step all passed.
- Playwright again reported 1 passed and 4 skipped; authenticated viewer/creator/admin journeys remain unexecuted without the dedicated GitHub Secrets and Supabase-backed test URL.


## 2026-12-18 — Hosting portability and Supabase Auth reuse

- Founder clarified that hosting/deployment must be vendor-agnostic, swappable and removable; Vercel is not required. ADR-018 was corrected and ADR-019 added to define the portable TanStack Start/Nitro Node runtime and isolated optional host adapters.
- Removed `vercel.json`; no hosting-provider deployment status remains a product release gate. The portable start entry is `node .output/server/index.mjs` after `npm run build`.
- The existing shared Supabase client remains the sole auth client. Removed the Lovable/editor preview session broker and returned to Supabase Auth's standard browser persistence; existing AuthProvider, authorization guards, Supabase project, users, sessions, roles and RLS remain canonical.
- Main commits: `c802db154e54d3405f4c2235a9b87256b0ebfa51`, `508fd6e767403ade73022046aebb9a949e0b3ff7`, `71479e6204cabe4d09349ae7a0e48c9414426ce6`, `776b16b83d712c77354d1590f0a74934d1e19719`, `c7e1292a4f82759cbd8d2d28e29ea7eaa02a4563`.
- Verification: repository search returned no references to `brokeredPreviewStorage`, `vercel.json`, `Vercel deployment` or `vercel deploy`. TanStack preflight run `50197424895` was pending at the time of this entry; no pass is claimed. No production Supabase or hosting account settings were changed.


## 2026-12-18 — Canonical application origin host-independence

- Updated `platform_settings.public_site_url` to `https://degame.tv` and its description to the product-owned canonical HTTPS origin independent of hosting/deployment. Read-back verified.
- Read-only inspection of deployed `process-payment` confirms it requires a public, valid HTTPS origin from this setting and uses it for provider callback construction. Payment adapters remain resolved through the provider registry. `runtime-config` publishes the origin only when the setting is public and valid HTTPS.
- Updated the Runtime Control panel copy. Recovered and committed the deployed `admin-godmode` source and its CORS dependency, declared its existing JWT verification mode in Supabase config, changed its legacy brand-specific setting description to generic wording, and redeployed `admin-godmode`. Supabase Auth user validation and super-admin authorization in the function remain intact.
- Source commits: `e73353cc72a8f3f829997a2de2d42441dfd33796`, `985529c7aa6c45bbc54fce54ee8b339da38484dd`, `6d0aceac1639b884fb3e51c605172b97e3407968`, `bc45537a313588d31639b5432b7393c6ff51c451`, `a385b5c1cfef133010502ca7a781d9db8226b0e4`, `24b9c4f348f5c0654250faeb2bc8f1eed7eaa7c4`.
- Supabase function redeploy succeeded; read-back confirmed generic description. Database read-back confirmed the canonical origin value. DNS/TLS/reachability remains unverified. No schema/migration, auth, wallet/ledger, provider binding or provider credential change was made.
- A read-only settings inventory surfaced legacy/stale runtime records requiring separate consumer tracing: `email_provider`, `domain_settings`, `media_ingest_worker_endpoint`, `supabase_project_url`, deprecated `currency_rates` and legacy branding. These were not bulk-modified; each must be reconciled against active consumers and adapter contracts before cleanup.


## Follow-up portability audit — remaining domain/provider coupling

- Read-only inspection of deployed `domain-control` found residual domain/vendor coupling: the DNS lookup URL is hardcoded to a Cloudflare DoH endpoint; the platform subdomain root and custom-domain exclusion use `degametv.com`; the TXT verification label and environment variable names are brand-specific. This is outside the `public_site_url` change and means the domain-control capability is not yet fully provider/domain agnostic.
- The existing `domain_settings` runtime record currently has `controlDomain` and `releaseDomain` set to `degametv.com`. It was not changed because those values govern release-subdomain ownership/routing, not the public application origin, and DNS/domain ownership has not been verified. The `service_provider_bindings` inventory showed no active `domain_ssl` or DNS-resolution binding; the only retained binding capability was disabled payments. A neutral DNS resolver adapter and runtime domain contract must be configured before safely removing the current resolver dependency.
- Deployed `dispatch-email` already resolves email delivery through `get_service_provider_runtime_config` for the `email` capability. The legacy `platform_settings.email_provider` row still names `resend`, but it is not the provider-selection path in that function. Do not activate or copy its legacy credentials; reconcile/remove it only after all consumers are audited.
- The runtime settings inventory also includes `media_ingest_worker_endpoint` and `supabase_project_url`. They are environment-specific Supabase infrastructure values, not public application origins; their database/cron consumers need a separate exit-path audit before changing them.
- Audit event for the canonical origin change: `e29867eb-c100-4d94-a149-cff6f2c9e634` (`system.runtime_config.public_site_url_updated`). Actor UUID is null because this configuration update was performed through the connected integration rather than an authenticated admin browser session; the audit metadata records that explicitly.


- Follow-up source verification: TanStack dependency preflight run `50199555286` passed after the Supabase function/config path filter was broadened to include all `supabase/functions/**` and `supabase/config.toml`. The migration-replay workflow also ran and failed independently; that existing migration-replay blocker is not evidence of a failure in the canonical-origin change. Current main after governance reconciliation: `61413e7f9979feb31594d5daf6fee70261413b55`.

## DEG-MOBILE-001 — Expo client compatibility proof (2026-12-18) — PARTIALLY IMPLEMENTED

- Scope: add one Expo/React Native client under `expo/` beside the TanStack Start web app; no webview, no second backend, no database change. Base commit `586b5cd4c07779efb766fe93de2ba765e5f45b49`; slice commits are the `DEG-MOBILE-001:` commits that follow it on `main`.
- Changed paths: `vite.config.ts` (PWA manifest literal types), `tsconfig.app.json` (`types: ["node"]` for generated server Supabase modules), `expo/**` (scaffold, DeGame dark palette in `global.css`/`lib/theme.ts`, `app.json` name/dark, API gate in `app/_layout.tsx`, launch screen), `src/lib/api-route.ts`, `src/lib/api-auth.server.ts`, `src/routes/api/public/version.ts`, `src/routes/api/public/whats-on.ts`, `src/lib/api-schemas/whats-on.ts`, `scripts/api-contract.ts`, `scripts/gen-api.ts`, `tests/whats-on.test.ts`, `docs/mobile/whats-on-screen.tsx.txt`, `package.json`, lockfiles.
- T1 [STATIC-VERIFIED]: diff read back; phone holds no secret; phone listing contract omits prices (server-side pricing rule preserved); provider SDK use confined to the adapter files.
- T2 [STATIC-VERIFIED]: `tsgo -b --noEmit` exit 0 (web); `npm run typecheck` exit 0; `tsgo --noEmit` in `expo/` exit 0; `oxlint` 0 findings; `bun test ./tests/whats-on.test.ts` 3 pass / 0 fail; platform build log `build OK` (2026-12-18T01:59:10Z). Full `npm run build` NOT TESTED locally.
- T3/PG: not applicable — no schema, migration, grant, policy or data change. The new route only reads the existing `public_screenings_catalog` view as the caller.
- T4: `GET /api/public/version` 200 `{"allowed":true,"updateAvailable":false}`; `GET /api/public/whats-on` 500 `Internal error` — server log: missing `src/lib/supabase-auth-api.server.ts`. Authenticated journeys NOT TESTED.
- T5 [RUNTIME-LOCAL]: web home `http://localhost:8080/` 200, title "DeGame — Virtual Cinema", no page errors; phone web render `http://localhost:8081` shows the launch screen. iOS/Android device runtime NOT TESTED.
- BLOCKED (1): the phone's generated Supabase client `expo/integrations/supabase/client.ts` is produced by the platform at the start of the next run; the Supabase Auth phone/server binding installer refuses to run without it, so every phone operation answers 500 and sign-in is not built.
- BLOCKED (2): the phone API contract generator (`scripts/gen-api.ts`, `apiContractPlugin`) cannot load route modules under this repository's Vite 8 + Nitro configuration (bun: `findPackageJSON` missing from `node:module`; node: `outsideEmitter` undefined in `createServerModuleRunner`; dev host: untransformed `import.meta.glob`). `expo/lib/api.gen.ts` therefore does not exist, the plugin is NOT registered in `vite.config.ts`, and the written "What's on" screen is parked at `docs/mobile/whats-on-screen.tsx.txt`.
- Next action: after the phone Supabase client exists, run the Supabase Auth Expo binding install, resolve contract generation, restore the parked screen to `expo/app/index.tsx`, then verify `listWhatsOn` with and without a bearer.

## DEG-BUILD-002 — Portable server artifact written to dist/ (2026-12-18)

- Scope: the build check rejected the build because no `dist/` directory was produced. Nitro output root moved from `.output` to `dist` (`vite.config.ts`); `start`/`preview` scripts, `scripts/tanstack-start-smoke.mjs` and the ADR-018/ADR-019 start-entry wording now name `dist/server/index.mjs`. Runtime stays the same hosting-neutral Nitro Node server; no vendor preset, database or auth change.
- Base SHA: 7ac8de67db54eae7aaa621bf748505bb2e070d0c.
- [RUNTIME-LOCAL] `npm run build` exit 0; `dist/server/index.mjs`, `dist/public/index.html`, `sw.js`, `manifest.webmanifest` present; `.output` no longer produced.
- [RUNTIME-LOCAL] `npm run test:start:smoke` exit 0: "TanStack Start SSR routes and PWA assets passed smoke checks."
- [UNVERIFIED] Whether the hosted publish step serves this Node server artifact; only the dist-check precondition was addressed. PG: not applicable (no database change).


---

## 2026-12-18 — Governance source-of-truth reconciliation

- Added [SOURCE_OF_TRUTH_RECONCILIATION_2026-12-18.md](./SOURCE_OF_TRUTH_RECONCILIATION_2026-12-18.md) as the authoritative current-state overlay and updated CONTROL_INDEX to establish a single implementation authority.
- Audited repository tree at `main` HEAD `1eef0750f441442b23ac9674a1ac00e72c546b3c`.
- Recent Expo commits prove source changes for account/pass access, checkout entry/CTA, notification capability configuration, password recovery/deep links and creator onboarding connection. They do not prove full functional/runtime/device acceptance.
- Reconciled stale mobile task statuses, old build artifact path, hosting-specific historical statements, canonical public-origin status and migration recovery conflicts. Historical evidence is retained; no historical migration files or production schema were changed.
- Current mobile state remains PARTIAL; authenticated role E2E, API/auth binding, playback, push delivery, OTA and release certification remain unproven/open.
- No application code, database, provider binding, credential, DNS, hosting account, production deployment or GitHub Actions workflow was changed or triggered by this documentation-only reconciliation.
- Commit introducing overlay: `30f5054be381a5763f40736d728c761ba252e055`.
- Commit updating Control Index: `57811cbbbd0a3d10f2631e28e3edc103a0ede333`.
- This governance reconciliation is documentation-only; it is not an implementation slice acceptance and does not certify product readiness.


## GOV-2026-12-18-B — Founder requirements and current-source correction

- **Status:** DOCUMENTATION RECONCILIATION ONLY; no application or database changes.
- **Current main HEAD before this update:** c9df10dc3467f9d127df8feb644476d3b83866e7; audited application-source baseline remains 1eef0750f441442b23ac9674a1ac00e72c546b3c.
- **Current-tree read-back:** 1 active SQL migration; 278 SQL files in supabase/migrations_legacy_archive/; Expo generated client expo/lib/api.gen.ts and contract expo/lib/api-contract.json; native routes include What's On, event detail, sign-in, reset-password, account and passes.
- **Workflow evidence:** run 50282356803 (push, main) replayed the active local baseline successfully. Database function lint and SQL security tests failed. Failure diagnostics were not retrieved; do not invent causes. This is not a production DB test and does not prove remote migration-history consistency.
- **CI trigger evidence:** .github/workflows/migration-replay-reconciled.yml has an unfiltered push: branches: [main] trigger, so documentation-only commits invoke the database replay workflow. Existing PR path filters do not constrain push events. New queue item DEG-CI-007 records the narrow fix.
- **Expo source evidence:** current API client uses existing Supabase Auth helpers; event detail routes purchase to the configured public web checkout; local notification scheduling is present. Remote push delivery, native checkout, secure playback/live, OTA and iOS/Android release acceptance remain unproven.
- **Lovable coupling evidence:** current Expo source includes Lovable-named API transport, environment variables and preview components. Founder direction is to complete DeGame independently. New queue item DEG-MOBILE-008 records decoupling; no source was changed in this reconciliation.
- **New founder requirements artifact:** docs/product/FOUNDER_REQUIREMENTS_REGISTER_2026-12-18.md; linked from CONTROL_INDEX and Master Product Specification. It records product identity/experience, canonical domain invariants, mobile parallel workstreams, no Lovable dependency, creator/partner systems, test-data recovery intent, verification and CI cost rules.
- **No source code, migration SQL, live database, provider binding, credential, DNS, hosting account, workflow definition or deployment was changed.** Only control/product documentation is changed by this reconciliation commit.
- **Verification:** repository read-back before commit; after commit, read back every changed document and verify exact main HEAD. Workflow may trigger because its current push filter is broad; this known cost issue is queued for a separate fix.

## FOUNDER-LIVE-001 — Unified live entertainment / paid VOD requirements
- **Input:** Founder-supplied three-journey platform brief, unified navigation, event lifecycle, ticket tiers, guest magic links, protected playback, simulcast, live control room, VOD/replay, session concurrency and illustrative schema/Redis design.
- **Disposition:** Canonical target contract: `docs/product/UNIFIED_LIVE_ENTERTAINMENT_CONTRACT.md`; queue/state/navigation/roadmap/verification/ADR register updated.
- **Accepted:** Product journeys, Free/PPV/Hybrid modes, four navigation zones, server-authoritative access, provider-neutral simulcast, replay lifecycle, creator engagement and ledger-backed split settlement.
- **Not adopted:** Sample SQL DDL, table/status names, UUIDv7, Redis implementation/thresholds, DRM promises, provider/rail choices, stablecoin availability, custom-domain behavior and example split percentages.
- **Safety:** Reuse canonical screening/event/ticket/payment/entitlement/wallet/ledger/media/provider contracts. No duplicate models, raw secrets/tokens, production DDL, migration repair or `db push`.
- **Verification:** Documentation only; no app/schema/provider/device/runtime/payment/media changes or tests. NOT CERTIFIED.

## MOBILE-REVIEW-002 — Founder-supplied Expo status review
- **Source snapshot:** `1eef0750f441442b23ac9674a1ac00e72c546b3c` (not current Git HEAD).
- **Disposition:** Requirements and status distinctions recorded in State and Queue. Web checkout ≠ native checkout; local notification ≠ remote push; backend auth ≠ native playback; onboarding handoff ≠ native Creator product; route config ≠ full deep links; OTA design ≠ signed update/device acceptance.
- **Verification:** No source/runtime changes; exact current-source and device re-test required.


## 2026-12-18 — DEG-OBI-001 — canonical viewer-first creator case study reconciled

- Added docs/product/OBI_END_TO_END_CREATOR_CASE_STUDY.md as the single detailed scenario and acceptance composition for Obi.
- Synchronized the Master Product Specification, Founder Requirements Register, Unified Live Entertainment Contract, Control Index, Roadmap, Queue, State and Navigation Map with the new case study.
- Founder clarifications captured: viewer-first single identity with progressive creator/organisation capabilities; music performance/concerts in scope but music publishing out; rights-managed creator music-library capability only; vlogging and paid VOD in scope; live shopping/physical product sales out of current scope; gifts, tips and live subscriptions distinct but using canonical payment/wallet/ledger/entitlement infrastructure.
- Personality/platform references are capability benchmarks, not copied formats, endorsements or provider selections.
- No application source, migration, database, provider, secret, deployment or workflow was changed. No T1–T5/PG implementation verification was run because this commit set is documentation/control reconciliation only.
- Status: SCOPE RECONCILED; IMPLEMENTATION NOT STARTED; NOT A PRODUCTION READINESS CLAIM.


## 2026-12-18 — DEG-BASE-002 current-HEAD reconciliation checkpoint

- **Disposition:** PARTIALLY COMPLETED / BLOCKED; baseline not closed.
- **Repository:** Mr-Right-Concept-Com/degametv, main. Pre-control-update HEAD 574db11f830cb96ffaaa4f00428da54a381c6a99. Current application-source baseline remains 1eef0750f441442b23ac9674a1ac00e72c546b3c; compare shows the preceding 24 commits were documentation/governance-only.
- **Tree evidence:** 1,183 entries; 82 TanStack route files; Expo 169 files / 10 route files; one tracked Edge Function entrypoint versus 51 ACTIVE deployed Edge Functions.
- **Database evidence:** canonical Supabase project dxijsbbdtwtbwdaajiyn; read-only PG 17.6 inventory: 88 public tables with RLS, 10 FORCE RLS, 135 public policies, 113 public SECURITY DEFINER routines, 40 non-internal public triggers, 276 migration records; expected roles present.
- **Migration evidence:** one active baseline migration and 278 archived historical SQL files; remote ledger has 276 records. No historical SQL or production migration history changed.
- **Replay evidence:** run 50327904289 started local Supabase and replayed baseline successfully; DB lint and SQL security tests failed. Failures include wallet-ledger client mutation, missing admin fixture/seed settings, structural grants, playback RPC grants, Vault credential exposure, anonymous financial/table grants, FORCE RLS and canonical-origin test setup. The failures require source/schema/fixture diagnosis; no security assertion was weakened.
- **Environment:** root .env tracked; safe key-name audit found only public Supabase URL/project/publishable-key entries and no service-role/private/password/token names. Values were not printed. Container has no GitHub network access, so local repository install/build/YAML validation was unavailable; no claim of local T1/T2 pass.
- **Blocker:** only admin-godmode function source is tracked, but 51 deployed functions are ACTIVE. Restore/reconcile missing deployed sources and shared dependencies before editing/deploying those functions. No function deployment, provider activation, production DDL, db push, migration repair or production data mutation occurred.

## 2026-12-18 — DEG-CI-007 — migration replay push path filtering

- **Status:** PARTIALLY IMPLEMENTED / UNVERIFIED.
- **Commit:** 574db11f830cb96ffaaa4f00428da54a381c6a99.
- **File:** .github/workflows/migration-replay-reconciled.yml.
- **Change:** added push path filters for supabase/migrations/**, supabase/tests/**, supabase/config.toml and the workflow file itself. Existing pull_request filters, workflow_dispatch, remote-configuration refusal and concurrency/cancellation settings were preserved.
- **T1:** GitHub exact-commit read-back matched the written workflow content.
- **T2:** local YAML lint was unavailable because the container could not resolve github.com and no repository checkout/dependency environment was present. One controlled GitHub Actions run, 50329815619, was queued for the workflow-file change; it is supplementary trigger telemetry.
- **T3/PG:** not applicable; no database contract changed.
- **T4:** product functional tests not applicable to workflow trigger configuration.
- **T5:** workflow execution and docs-only non-trigger behavior remain unverified pending the queued run and a later docs-only commit observation.
- **No** OIDC workflow removal, migration edit, database mutation, deployment or new paid infrastructure.


## 2026-12-18 — DEG-BASE-002 — restore deployed Edge Function source parity

- **Repository:** Mr-Right-Concept-Com/degametv, main. Source-recovery snapshot before control updates: ff6f8972b89c3462f47f2967d6af31449dab0b76.
- **Baseline:** canonical Supabase project reported 51 ACTIVE deployed Edge Functions; source tree initially contained one entrypoint.
- **Change:** restored 50 missing function entrypoints and 12 shared files directly from the connected canonical Supabase project's deployed source. All restored files were committed one file per commit on main; no branch/PR.
- **Read-back:** each restored file was fetched at its commit SHA and matched the deployed source content. The final tree contains 51/51 function entrypoints. Relative imports across all 51 function packages were checked against the tree; zero unresolved relative imports.
- **Generated types:** canonical live-schema TypeScript output was identical to existing src/integrations/supabase/types.ts and was added as supabase/functions/_shared/database.types.ts. This was a read-only generation; no schema mutation.
- **Secret scan:** basic literal-pattern check found no private key, service-role, password or token literals in restored files. Not a comprehensive credential scan.
- **Provider finding:** domain-control/index.ts contains a Cloudflare DNS-over-HTTPS endpoint. This is a known vendor-coupling issue to move behind the existing DNS provider capability adapter. No provider was activated.
- **Verification:** T1 exact source readback PASS; relative import closure PASS; direct PG inventory remains read-only. Deno typecheck/local function runtime/authenticated function E2E NOT TESTED because Deno/local Supabase function runtime is unavailable in the container. No Edge Function deployment was performed.
- **Scope:** no production DDL, db push, migration history edit, production reset, payment, customer or provider mutation.

## 2026-12-18 — DEG-CI-007 — Migration Replay trigger scoping

- Commit 574db11f830cb96ffaaa4f00428da54a381c6a99; .github/workflows/migration-replay-reconciled.yml.
- Added push path filters for migrations, SQL tests, Supabase config and workflow itself. Manual dispatch and remote-DB refusal preserved.
- Run 50329815619 triggered on the workflow-file change. Baseline replay passed; DB lint and SQL security tests failed. Later docs-only pushes did not trigger Migration Replay Reconciled.
- Status: path-filter behavior verified for observed events; full database workflow remains failing and positive migration/test/config path was not separately exercised.

## 2026-12-18 — DEG-CI-008 — TanStack preflight trigger scope

- Commit ff6f8972b89c3462f47f2967d6af31449dab0b76; .github/workflows/tanstack-dependency-preflight.yml.
- Removed supabase/functions/** and supabase/config.toml from the frontend preflight push path list. Frontend/package/route/test paths, workflow self-trigger and workflow_dispatch remain. Concurrency behavior was not changed.
- Before correction, source restoration commits caused 62 TanStack preflight runs: 8 success, 54 cancelled. This is the observed cost of the overbroad trigger.
- Controlled run 50332935083 passed native route generation, route import inventory, lockfile sync, npm ci, production build, TypeScript, Nitro SSR/PWA smoke and Playwright step. Playwright: 1 passed, 4 skipped.
- Run 50332176219 also passed the same build/typecheck/smoke checks with 1 passed and 4 skipped.
- Bot commit b68e90aeac6129ae2aa99bb69aae67cbb6363e39 updated package-lock.json only and was preserved.
- Status: workflow source and controlled run verified; backend-only non-trigger behavior not yet tested by a subsequent function commit.

## 2026-12-18 — DEG-TANSTACK-001 — current preflight acceptance

- Frontend build, TypeScript, Nitro SSR/PWA smoke and route generation pass in run 50332935083.
- Playwright navigation suite: 1 passed, 4 skipped. The skipped authenticated role journeys prevent full acceptance; no authenticated viewer/creator/admin coverage is claimed.
- Status remains IN PROGRESS pending authenticated E2E and ADR-017 exact-commit acceptance.


### Exact source-recovery commit inventory

The source-recovery range is preserved as an immutable GitHub compare from pre-recovery control commit 3f118a065dda369207c5a02af6de36fb375b97f4 through final function-source commit 274ce2eb5350e000e5131fe65b4fd7a0d2c4c013. The range contains 63 commits; the 62 DEG-BASE-002 commits restore 50 function entrypoints and 12 shared files. The separate GitHub Actions bot commit b68e90aeac6129ae2aa99bb69aae67cbb6363e39 synchronizes package-lock.json and is preserved as workflow output.

Commit SHAs in order:
a7c4b8076971de94825f0a3eac43154184546af3, 8a5f8a0f22e63cd3574997eb1f36b163e28f9d3c, b253a0243eb387d04669426eaa9db4766003ebec, 0dda79bc889809759388eb54118c78d18b27b61f, 129e1a301c0a3ad62504a0f9136fc26e6dddc043, 4ee70914fbc4563fe1222c24740dbebd7b999c73, 51a6bed4359fea978f54fd048581efad2d41a5d5, b68e90aeac6129ae2aa99bb69aae67cbb6363e39, 92facaf0846072468000b8ca81800305ba353bf1, ed7f83f42b332d2a42fdc98a7d9082961130fbc4, 0f46f430d8457715e662dad2004e52c88e2cbe75, f1dfa2137e5dae43a4221765827db9d94c71b2bc, bd7473d210d3d92ef80f2997e08327f96ebb5f0d, 761a62464f12220f70c4a4987e7c54f77bd84e87, d3b9ee813eb775b300fa8dda914d70a20cdc7fa1, 98a5e9e9e9943b59c12628a7031e691e559e404b, c31a1703c2d9707aba7cadbb1602bdcb04ac5aac, 9251919fc63b3b08132851e68c93a8ec3d3080ae, b955ec3f9511c9e6cac5c87e3f6b4dbd21e014f6, ffb33e1ccf6df765e84ffab9199dfd9649e85e0e, cbbe6346562b240df4ad1a3dec67a4834e1f3af2, 629d6504f71d327c63863c40a36f70b79b16a89e, df5346f603aef78163f212da5948a7637b9d13e4, 5d01c1e52e4ba2c5eba4bed4bd7bbecb018a7ab6, d3269077acaf7e55c8ee1a4dd5fefe6820a2ef0e, c72841b4527020472db2d272e7c22c94ed003f93, efcad4e8be5c4fe09bd766b92981df080cb2ace1, 3f6ebb0753a28ccf421437db0c799ae6c5a4a20f, fce8e8a487cd69ace0afca156e6ca6ec9dadb4bc, d6ad1b771cc4933a855d4a392b365dc67abd3770, 0d885ef0ebc3a1c96aac14c88108ac4d59c2e2dc, 6e0bfc4a1755d517510870e1af4d5a798e138202, 16147ceb40333e5850fdde065e3a581094145099, d73d6429d78969afb82552d2582250065ed63647, f577729fd4d808bc77f381b73bdae00262f0f2fa, 5c3fec9f8d96a802b08f9518413c70bc29fda2d3, 3b5d33011054d8163e30f10181a6b23b327220fb, 956e2e405209d791c8ef25fd988adc47b14254d8, 6a43bd254d99b3f286c99dea146ab80261e88caa, b59775789ed38e5ffa15dc236db2f14d5342414c, d8c190169b31f0422b45a5f18ac73f576e967a33, fa9777caabda5be6cf9287d618b94d363a82970a, b07469c76d607af085d2af6bd6007b48f0511c35, d21b2913bc38b06a664cb08a754cb63c7f6d30f3, 02740c049f233082283ee6cfefa22a72bab295ce, 470b3181b71528ca06ed6c4392d9deeb09f67b49, 77356b017fe473ecc13456a7a44912e2dff7aadb, 1a080ff87bacd5da95767b4ee97a35269dd5d129, 8c9419880fff97861972d8cb1664eca18f5f3d19, cf94c94d2c607a8f0012983f23fac55a42f71c60, a9253b00e9abd90732b470e01860e3c8e7f70bb7, 49f243866f52e3be02af27bf3a5c1aeec06c1d71, 1ca23cad7fc2efe07ca2073f5355fae5be79b498, 89c817835ada5844f5e39060841efd393a036160, b342285b28afd40a62ce9d5261d55b7501f707c3, ce65ba18cedd186962f8bcf97fb20f72d18949d7, a26eae9b8617646b222448b437193d060eb20da5, 219dc04ca0248a755517d583bc83ecdd9b42a4e9, d500a94d527693cc9ff90fbb871c8ae6d5efab27, 594e150c49d91a73a462378148bfb3c995f4ceb5, 947499f0c0e2a416a4fde17470261c4498e3d7c0, b4f20bf4b410599d89b47575f1a907f2608ebf3c, 274ce2eb5350e000e5131fe65b4fd7a0d2c4c013

Compare: https://github.com/Mr-Right-Concept-Com/degametv/compare/3f118a065dda369207c5a02af6de36fb375b97f4...274ce2eb5350e000e5131fe65b4fd7a0d2c4c013

## 2026-12-19 — Founder-confirmed 17-screen + Obi E2E scope reconciliation

**Change:** governance/product-scope update only. No application source, database schema, migration, provider, runtime or production data was changed.

Founder confirms all 17 supplied reference screens and Obi's 22-step viewer-first creator/organisation journey must be tackled end to end. M06/M07 are one live-room implementation. Canonical details are in the 17-screen route audit, Obi case study and Premiere Night design system. Documents synchronized: design system, 17-screen audit, Obi case study, founder requirements register, ROADMAP, QUEUE, NAV_MAP, CONTROL_INDEX and STATE. Programme ID: `DEG-17-OBI-001`, workstreams A–H. It remains behind `DEG-BASE-002` and ordered `DEG-MOBILE-007` / `DEG-DB-A2-001` gates; current cursor unchanged.

Acceptance: desktop/mobile reference fidelity, real canonical data/actions, server authorization/audit, persistence/read-back, truthful negative/recovery states, accessibility and ADR-017 T1–T5 + PG. Obi is the integration spine, not a substitute for independent persona, security, safety, accessibility, scale and release coverage. Colour clarification: dark-charcoal cinema base, Admin-configured `brand.primary`, red LIVE/critical, restrained gold premium; do not hardcode red as replacement primary.

**Disposition:** scope reconciled; implementation not started by this documentation change. No screen or Obi step is marked implemented or verified.

### Governance commit references

- Design system: `5265a97a83f2ece6b55c1883c4e39ec451326c3d`
- Obi case study: `c216db1976c9bc64a1ab106df2a8dc1de7d4a60e`
- 17-screen route audit: `f7e48206b894e77b1d62bde2fbb3d27332636a26`
- Founder requirements register: `c13e69a45301d7155a2c40ada8e9a753e444d69d`
- ROADMAP: `eb9f2db21ba9e1275252f45345be723a18865bab`
- QUEUE: `550066b9a4db7aeb106181cebd88e53a6ded304b`
- STATE (initial synchronized update): `5c6f519ddc5a0793c08ca08ab82695297653186b`
- NAV_MAP: `d6ed6b2e9699d62536c55587ed58c3f02afa2ac3`
- CONTROL_INDEX: `b3b08269b2ba7b04e92079fe056dba9c14edd340`

## 2026-12-19 — DEG-BASE-002 wallet payment mode + migration version alignment; founder-approved parallel bypass for DEG-17-OBI-001

**Base SHA:** `1eef0750` lineage; build repair `1a97d921` (expo/app/event/[id].tsx literal `\n` sequence, expo/app/(tabs)/account.tsx invalid Button variant). `tsgo --noEmit` in `expo/` exit 0 [STATIC-VERIFIED].

**1. Wallet payment mode (commit `177f3efb`, migration `20261219084241`).** Root cause read back from live [SUPABASE-VERIFIED]: `purchase_personal_wallet_*` write and `refund_personal_wallet_ticket` requires `provider_mode='wallet'`, but `guest_payment_orders_provider_mode_check` and `live_payment_orders_provider_mode_check` allowed only test/live. Guarded forward-only migration widens both checks to test/live/wallet and adds `*_wallet_mode_provider_check` (`provider_mode <> 'wallet' OR provider = 'personal_wallet'`). Guards: aborts on refund-function source drift, missing constraint or unexpected constraint definition; re-run is a no-op.
- [RUNTIME-LOCAL] disposable PostgreSQL 17.12 minimal fixture (two tables + function stub, not a full baseline replay): before, wallet rows rejected; migration applied and re-applied cleanly; after, personal_wallet/wallet accepted on both tables, external-provider/wallet and unknown mode rejected. The drift-abort branch was NOT TESTED (fixture set-up error).
- Applied to the canonical project through the approved migration tool (not `db push`). [SUPABASE-VERIFIED] read-back: all four constraints present with the expected definitions; ledger row `20261219084241`. Both order tables held zero rows, so no data was touched.
- NOT TESTED: an end-to-end wallet purchase and refund through `process-refund`; `supabase db lint`/`supabase test db` (Docker unavailable).

**2. Migration version alignment (commit `52ec6bc1`).** Live ledger records `reconcile_database_function_and_privilege_contracts` as version `20261219083038`; version `20261219113000` was never recorded on live. Every effect of the local file was read back on live [SUPABASE-VERIFIED]: the four function rewrites, both unique indexes, no anon/authenticated mutation grants on `payment_gateways`, service-role-only `authorize_screening_ticket_playback`, FORCE RLS on `event_notification_outbox`. The local file was renamed to `20261219083038_…` so local order equals live order and later migrations (e.g. `20261219084241`) no longer sort before it. Live history was not modified. Limitation: the local file text is a later edit of the applied statements (normalized length 6061 vs 4753 on live); effects match, text does not.

**3. Founder-approved independent bypass.** Programme `DEG-17-OBI-001`, starting with slice `DEG-17-OBI-001A` (discovery, event detail, Creator/Page storefronts), may proceed in parallel with `DEG-BASE-002` because the screens are independent of the database security work. This replaces the earlier "blocked by ordered dependency" status for programme start only. No screen or Obi step counts as certified until the DB/security gate (`DEG-BASE-002`) closes; ADR-017 evidence rules are unchanged.

## 2026-12-19 — DEG-DB-A2-001 replay hardening continuation

**Status: IN_PROGRESS / NOT VERIFIED.** Work continues against the local disposable replay path only. No production DDL or migration-history mutation was performed in this continuation.

- `20261219085000_reconcile_client_role_privilege_inheritance.sql` was committed as `07eadd26fe17d9f66959fd85b6aab6beddf74e52` and applied to the canonical Supabase project in the preceding authorized run. Direct PostgreSQL read-back found zero public tables with anon/authenticated structural privileges; zero anonymous access on payments/payment_gateways/tickets/screening_tickets; anonymous creator-gift catalogue SELECT preserved; authenticated payment-gateway SELECT preserved and mutation absent.
- Replay run `50467212648` replayed baseline and forward migrations successfully but lint and SQL security tests failed. Lint exposed two real replay-harness mismatches: Supabase-managed `storage.objects` lacks production metadata columns `archived_at` and `is_delete_marker`; `register_release_domain` passed JSONB `setting_value` directly to `regexp_replace(text,...)`.
- Workflow file `.github/workflows/migration-replay-reconciled.yml` was updated in commit `b452dc477177684684d9dee9528d27a46d79131b` to add a local-only post-reset Storage metadata alignment step. It runs only after `supabase db reset --local`; it does not touch the canonical project.
- Forward-only correction `20261219090000_fix_release_domain_jsonb_origin_extraction.sql` was committed in `f7a46152c28d254d83a2a23f9cc3bf249fe9cd4a`. It extracts scalar text with `setting_value #>> '{}'` before URL parsing and aborts on unexpected function-definition drift. Direct production read-only inspection confirmed `setting_value` is JSONB and the canonical public URL is stored as a JSONB scalar. This new migration has NOT been applied to production.
- Replay run `50471505431` was queued for the exact commit and remained in progress at the time of this entry. T2 replay/lint/security results are pending; no result is inferred.
- Production read-only checks confirm authenticated cannot mutate `personal_wallet_ledger`/`wallet_ledger`; authenticated cannot read all `studio_accounts` rows but can select the approved `id` column; `authorize_screening_ticket_playback` is service-role-only. `platform_test_environments` and `runtime_vault_credentials` do not exist in canonical production; tests that assume those tables are not evidence of production schema and must be reconciled without creating placeholders or fake records.
- T1 exact file read-back: passed for the workflow and new migration at current main. T3/PG: the above read-only privilege/type checks passed for inspected contracts. T2: NOT TESTED pending run. T4/T5: NOT TESTED; no authenticated runtime journey executed. No slice is VERIFIED.

**Next:** inspect run `50471505431`; correct remaining local replay/test contract mismatches against canonical production read-back, preserving meaningful assertions and explicitly skipping only unavailable runtime-fixture scenarios. Do not apply the new JSONB correction to production without the separate production-change approval required by the current controls.

## 2026-12-19 — DEG-17-OBI-001A discovery filter correction

- **Commit:** `a2cebfe4f98eda795c3c41822fc7b5026a6ae46f` — `src/pages/Cinema.tsx`.
- The Live Now & Events filter previously continued rendering the separate films/series catalogue because that section was gated only by schedule mode. It is now hidden for `type=live`, keeping the live/event discovery surface scoped to its selected filter while preserving the unfiltered catalogue on the All view.
- **T1:** exact-commit diff and source read-back confirm the single-condition change. **T2/T4/T5:** not run; no browser, authenticated user or local build runtime was exercised in this slice. **PG/T3:** read-only inspection of canonical `public_screenings_catalog`, `public_content_catalog` and `channels` contracts was performed; no database change was needed for this UI filter correction.
- Live schema check confirms `channels` is a generic channel table with `tenant_id`, name/slug and stream fields; it is not sufficient evidence of a canonical Creator/Page storefront contract. Do not wire a Creator storefront to it without confirming ownership, publication and public-read semantics. No DDL or production data changed.
- Screen 1 remains PARTIAL and uncertified. The founder-approved 17-screen/Obi programme continues under the independent bypass; all certification remains subject to ADR-017 and the DB/security gate.


## 2026-12-19 — DEG-17-OBI-001A event-detail failure/retry correction

- **Commit:** `65b0f6eaa42617d6b74c4ba1ef3838fd52ab7476` — `src/pages/ContentLanding.tsx`.
- Catalogue/API/schema failures previously cleared the title and rendered the same “not available/unpublished” state as a genuine empty result. The page now retains the distinction, presents a truthful service-failure message, and allows an explicit retry. A successful empty response still uses the unavailable/unpublished state. Existing public catalogue views, guest checkout invocation, and canonical content/screening records are unchanged.
- **T1:** exact commit diff and source read-back passed. **T2/T4/T5:** not run; no local build/browser/authenticated purchase journey was executed. **T3/PG:** read-only live schema inspection confirmed the source uses the existing `public_content_catalog` and `public_screenings_catalog` views and their published-screening contract; no DB mutation was required.
- Screen 2 remains PARTIAL/uncertified. No screen or Obi step is certified by this change.


## 2026-12-19 — DEG-17-OBI-001A event-timezone rendering

- **Commit:** `60c6195904452a75e27f5b53a6bbcb5a560960c4` — `src/pages/MovieLanding.tsx`.
- Event detail now reads the canonical `public_screenings_catalog.event_timezone` field and formats screening date/time in the event's configured timezone, with safe viewer-timezone fallback for missing/invalid zone identifiers and a neutral fallback for invalid timestamps.
- **T1:** exact commit diff and exact-SHA source read-back PASS (blob `e4ec06f08a659e15b13783b3e0e8c34b8aed7990`). **T2:** local lint/typecheck/tests/build NOT RUN (no local execution capability used); GitHub CI is not acceptance authority. **T3/PG:** read-only live PostgreSQL schema inspection confirmed `public_screenings_catalog.event_timezone` exists; five public screening rows currently have `published` status and `upcoming` lifecycle. No DB mutation. **T4:** timezone positive/invalid-zone/invalid-date browser tests NOT RUN. **T5:** runtime/browser execution NOT RUN.
- **Disposition:** PARTIALLY_IMPLEMENTED / UNVERIFIED; screen 2 remains PARTIAL and uncertified. Next: add focused timezone formatting tests and run local static/runtime verification when the supported local environment is available.


## 2026-12-19 — DEG-DB-A2-001 isolated Storage alignment correction

- **Commit:** `dd5bb4009cea77ed4ddcca3f677d0cea9ce4eab5` — `.github/workflows/migration-replay-reconciled.yml`.
- Replay run `50471505431` failed before applying local Storage metadata alignment: the workflow's inline `DO $$ ... $$` block reached `psql` as malformed `DO $`, causing SQLSTATE syntax failure. Replaced the unnecessary procedural assertion with a direct `SELECT to_regclass('storage.objects')` followed by the two local-only `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` statements. This still fails safely if Storage is absent because the subsequent ALTER targets the required local table. No production DB access is configured in this workflow.
- **T1:** exact-commit workflow read-back PASS (SHA `dd5bb4009cea77ed4ddcca3f677d0cea9ce4eab5`). **T2:** not rerun; no new Actions run triggered. **T3/PG:** not applicable to workflow source; canonical DB was inspected read-only. **T4/T5:** not applicable to workflow code; no local runtime executed.
- Replay `50471505431` also exposed independent baseline lint failure in `refund_personal_wallet_ticket`: its `ON CONFLICT(idempotency_key)` target does not match canonical unique index `(user_id,idempotency_key)`. Live PostgreSQL read-back confirmed both the function body and composite unique index. This is a production function correctness defect requiring a reviewed forward-only migration and explicit production-change approval; no migration or production mutation was made. Other security tests remain failing on baseline/fixture contract mismatches and need individual reconciliation.
- **Disposition:** workflow fix IMPLEMENTED / UNVERIFIED pending replay. `DEG-DB-A2-001` remains IN_PROGRESS / BLOCKED. Stop before repairing the live refund function or changing production schema; the necessary production migration is an approval gate.


## 2026-12-19 — DEG-17-OBI-001A — Home hero provider-neutral fallback

- Slice: Screen 1 Home/discovery; Obi step 1 entry journey.
- Repository: `Mr-Right-Concept-Com/degametv`, `main`.
- Commit: `a23036f4701ba1164bd2966a168c20c0a51a9f50`.
- Changed path: `src/pages/Index.tsx` only.
- Change: removed the hardcoded external Unsplash fallback URL. Use the canonical catalogue's banner/poster when present; otherwise use a local cinematic gradient.
- T1: PASS — fetched the exact commit; blob SHA `1fbcb78e13e82406544107e6e372fa48baa50c5b`; exact read-back confirmed no Unsplash URL and dynamic catalogue hero remains.
- PG/T3: read-only canonical DB query PASS — database `postgres`, PostgreSQL `17.6`, migration ledger count `283`, both `public.public_screenings_catalog` and `public.public_content_catalog` exist. No DB contract changed; no migration required or applied for this source-only change.
- T2: NOT TESTED — no local lint/typecheck/unit/build run.
- T4: NOT TESTED — no browser/functional/authenticated journey run.
- T5: NOT TESTED — no app runtime/device execution.
- CI telemetry: not used as acceptance evidence.
- Disposition: PARTIALLY IMPLEMENTED / UNVERIFIED; do not mark Screen 1 or Obi step 1 complete.


## 2026-12-19 — DEG-17-OBI-001B — shared event-timezone formatter

- Added `src/lib/events/format-screening-date.ts` (commit `817e4222ecae96900f40cb6ee38b94b3601b62fc`; blob `e384532a263a3df89752c8b7ca9b4108574dfbe3`).
- Integrated it into `src/pages/MovieLanding.tsx` (commit `78556eed090699aef62bc7ae7c3be2ecb210733b`; blob `d170135936cab269f965ff77a1c6531945498cd4`).
- Added `tests/e2e/event-timezone.spec.ts` (commit `42f234d0c7bf44a3f123afe8ac0cad1a586a637c`; blob `60fc8ac9f8d25d604ab87a4b853ce66ed0c2ae46`).
- T1: exact main-branch source read-back PASS for each changed file. T2: NOT TESTED; no local execution available. T3/PG: read-only canonical PostgreSQL 17.6 query PASS — migration count 283; event_timezone column present; five published/upcoming screenings. No migration or DB mutation. T4: NOT TESTED; tests added but not executed. T5: NOT TESTED; browser/runtime not run.
- CI/deployment telemetry was not used as acceptance evidence. No screen or Obi step is certified by this slice.
- Disposition: PARTIALLY_IMPLEMENTED / UNVERIFIED. Next: run focused Playwright test plus lint/typecheck/build and browser journey in supported runtime.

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



## DEG-17-OBI-002A — Event-route state isolation (2026-12-19)

- Outcome: implemented one client-state correctness fix in `src/pages/MovieLanding.tsx`.
- Behavior: clear comments, comment draft and notify-me confirmation on event slug transition; avoids stale event-specific UI leaking into the next event loading state.
- Source commit: `3f081455097770d0b47a97daba4392630e0b295a`; exact blob: `93607a249e5c826e3329bf483484fb8ac8005e5f`.
- T1 exact SHA/blob read-back PASS. T2 static/build NOT TESTED; T3/PG NOT APPLICABLE; T4 browser transition NOT TESTED; T5 runtime NOT TESTED. No DB/provider/migration changes. Next: execute static/build and route-switch functional/runtime checks.


## DEG-17-OBI-002B — Premiere notification submission (2026-12-19)

- Changed `src/pages/MovieLanding.tsx`: Zod email validation, trim + max length 255, accessible email input metadata, submitting state, duplicate-submit prevention, unique-conflict-as-already-subscribed behavior and safe retryable error message.
- Commit `af0ae2665b09fdcbd165b832c3af4a4fa646f77a`; blob `7540d135d0f7927814226c1346a287174e9c6ee4`; exact GitHub read-back PASS.
- PG read-only evidence: `screening_notifications` columns are id/screening_id/email/created_at; unique index on `(screening_id,email)`; INSERT policy applies to anon/authenticated. No DDL/data changes. `event_waitlist` is a separate table and was not merged or altered.
- T1 PASS; T2/T4/T5 NOT TESTED. T3/PG read-only contract inspection PASS. Overall PARTIALLY_IMPLEMENTED / UNVERIFIED. Next: focused valid/invalid/duplicate/concurrency/failure tests and browser runtime.


## DEG-17-OBI-002C — Comment query failure state (2026-12-19)

- Implemented distinct `commentsLoadError` state in `src/pages/MovieLanding.tsx`, reset on event change, with safe retry UI. The empty-state message now appears only after a successful empty query.
- Commit `31ad14a4a0a3165c4d657d2057876745e626c58c`; exact read-back blob `cfe9057b9544c8697abaae227ee72e43e55a7a6a`.
- PG read-only evidence: RLS SELECT policy exists but anon/authenticated `has_table_privilege(...,'select')` is false; INSERT privilege is true. No production change. Grant fix requires explicit approval and must preserve RLS policy conditions.
- T1 PASS; T2/T4/T5 NOT TESTED; T3/PG read-only PASS with a privilege discrepancy identified. Status PARTIALLY_IMPLEMENTED / UNVERIFIED; read capability BLOCKED pending approval.


## DEG-17-OBI-002D — Comment form accessibility (2026-12-19)

- Added explicit `aria-label`, required semantics and nickname autocomplete to comment form controls in `src/pages/MovieLanding.tsx`.
- Commit `2db53fabefcfa8968ef56aa991eaaba56e38d287`; blob `12b32a13fce8f718f883dec91d090ca60559cb9f`; exact read-back PASS.
- No database/API/provider change. T1 PASS; T2/T4/T5 NOT TESTED; PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


## DEG-17-OBI-002E — Semantic event schedule (2026-12-19)

- Event schedule in `src/pages/MovieLanding.tsx` now uses a semantic `<time dateTime>` element around the existing localized formatter output.
- Commit `749706251f83afabdf0f4e97efd50b2bb0002986`; blob `c461c900f6aae3132ddda1bba160743229997f32`; exact read-back PASS.
- T1 PASS; T2/T4/T5 NOT TESTED; PG NOT APPLICABLE. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


## DEG-17-OBI-002F — Cancellation status copy (2026-12-19)

- `src/components/cinema/LifecycleBanner.tsx` no longer claims all ticket holders have been refunded on event cancellation; the UI now directs viewers to the order for current refund status.
- Commit `1d27cbf5a5902e69e252f59bbde8c27965f3c09f`; blob `9d6f5c4f901b7708412fcde7aeb3b1bc2debe23d`; exact read-back PASS.
- T1 PASS; T2/T4/T5 NOT TESTED; PG NOT APPLICABLE. No financial state changed. PARTIALLY_IMPLEMENTED / UNVERIFIED.


## DEG-17-OBI-002G — Waitlist event isolation (2026-12-19)

- `LifecycleBanner` resets event-scoped waitlist form state on screening ID change and rejects stale async completion from a prior event using a monotonically increasing request sequence.
- Commit `c59f021ac2f0e26e7bf0bea3ec0cf10f184918cf`; blob `e6ee71a35b673e816719b831a957ea7eefd0c4ec`; exact read-back PASS.
- Existing `event_waitlist` schema/index/RLS insert policy was inspected read-only; no DB change. T1 PASS; T2/T4/T5 NOT TESTED; PG read-only PASS. PARTIALLY_IMPLEMENTED / UNVERIFIED.


## DEG-17-OBI-002H — Event media URL validation (2026-12-19)

- Added HTTPS-only URL normalization in `src/pages/MovieLanding.tsx` for poster, banner, trailer, cast photo and gallery sources. Invalid or unsafe schemes are not rendered.
- Commit `1753363317b16563bd9b2008b731599fb0f27e00`; blob `9a35974bd7db157a2432e8ff45d10f266c2c1a3b`; exact read-back PASS.
- No DB/API/provider change. T1 PASS; T2/T4/T5 NOT TESTED; PG NOT APPLICABLE. PARTIALLY_IMPLEMENTED / UNVERIFIED pending URL unit tests and browser validation.


## DEG-17-OBI-002I — Event notification request isolation (2026-12-19)

- Added request-sequence protection so notification completion from a previous event cannot alter the newly routed event's UI; route changes reset the notification state and close the trailer dialog.
- Commit `fd15989f314e26891947707d97b0761fae24b58f`; blob `b3a1f75501cf3c6c6a75ccd28c92aa1b13a54558`; exact read-back PASS.
- T1 PASS; T2/T4/T5 NOT TESTED; PG read-only existing table/index/policy evidence, no DB mutation. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


## DEG-17-OBI-001E — Home premiere timezone parity (2026-12-19)

- Shared event formatter now includes `formatScreeningTime`; tests cover Africa/Lagos local time, invalid-zone fallback and malformed timestamps; Home selects `event_timezone` and renders premiere time in the event's configured zone.
- Exact read-back: utility `061f82e964531c2308ed57d52f2d6b1d6db26dae` / `0cd407fe3684c9fd82e9f469fb2249451d501f23`; tests final `92694a77dba4a80dad36b640c120b0924979b7fc` / `11144acab019a6e8c96066984915ec2151247e90`; Home `d4fc2f66ddc51db354644296a1616073e1e6c782` / `56978ac972833b1f29b88238d7446d834bdc4990`. All exact read-backs PASS.
- PG read-only confirms `public_screenings_catalog.event_timezone` exists as text. T1 PASS; T2/T4/T5 NOT TESTED; no DB mutation. Status PARTIALLY_IMPLEMENTED / UNVERIFIED.


## DEG-17-OBI-001F — Home lifecycle filtering (2026-12-19)

- Home upcoming/featured rail now requires `lifecycle === 'upcoming'` whenever a lifecycle is present, in addition to a valid future screening date. Prevents cancelled/archived/live/replay records from appearing as upcoming.
- Commit `b56e5b4f029b9cae4f2083d923a6691a171603a9`; blob `10177da15edcb0d2de24e084bef402ac19f1bbec`; exact read-back PASS.
- T1 PASS; T2/T4/T5 NOT TESTED; PG live lifecycle field read-only evidence PASS. No DB change. PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-002J content-screening timezone parity

- Screen 2 content/release route: `src/pages/ContentLanding.tsx` now selects the canonical `public_screenings_catalog.event_timezone` field and formats each screening date through the shared `formatScreeningDate` utility. The date is exposed with semantic `<time dateTime>` markup; malformed timestamps fall back to “Date to be announced” rather than rendering “Invalid Date”.
- Commit: `3a0b233ef87c94b2971c8d5bd82d9f3b130d1791`; exact-commit blob: `25437447ed6fc9a67623e1c82efeeac4ae490059`; T1 exact read-back PASS.
- Canonical PostgreSQL 17.6 read-only query confirmed `public_screenings_catalog.event_timezone` is `text` and `screening_date` is `timestamp with time zone`. No schema, data, grants, policy, provider or migration change.
- T2 NOT TESTED (no local lint/typecheck/test/build execution); T3/PG READ-ONLY PASS for the selected column contract; T4 NOT TESTED; T5 NOT TESTED. Status PARTIALLY_IMPLEMENTED / UNVERIFIED. The existing formatter unit coverage is present, but the page integration has not been executed in a browser.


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


## 2026-12-19 — Ten-slice batch roll-up

- Ten product source slices committed on main: DEG-17-OBI-002J 3a0b233ef87c94b2971c8d5bd82d9f3b130d1791; DEG-17-OBI-002K fd67b6e4767cf7371e7c4125f389e13e5bc21ce8; DEG-17-OBI-008A 43058cf898df50f9df5f1f45110cdb58933329ea; 008B 53beb8a8ed14fdd2bc2d6e7e995b80d326aacd66; 008C cbb330284b9ded8b2bb5617570ac934f5e164540; 008D 773fa5712af57876fd74ed88abdb128cf73f1d15; 008E 446856b3582909b352df25989be6051df7e8ca4c; 009A a46ddd4f9d1fb6c2c223187437abe7bc8ab6ea9d; 010A 27300d6906dd972afc0d4b7303f1ae0263e81691; 010B ee129150ef5e8648e046367abdb97331879f917d.
- All ten exact source files were fetched at their commit SHAs and matched expected implementation markers. Governance records QUEUE/STATE/LEDGER/NAV_MAP and the route audit were updated and read back.
- T1 PASS. T2 NOT TESTED. T3/PG read-only PASS only for the two directly affected schema contracts; NOT APPLICABLE for remaining UI-only slices. T4/T5 NOT TESTED. No database writes/migrations or CI workflow runs.
- Final disposition: 10 PARTIALLY_IMPLEMENTED / UNVERIFIED; 0 VERIFIED. Do not infer completion from source changes. Next eligible independent screen is Screen 11 Studio control-room refinement, subject to a fresh source/contract read.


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


## 2026-12-19 — Screen 11 batch roll-up (ten source slices)

- Commits: 011A `5d2e373e08ab345c326627f42d44b9d176e95446`; 011B `f324b66e89b6c7bd3ff895384ea4f4a01e705329`; 011C `d14f6cc4a202db3232ed169c46acb9b8f394b067`; 011D `175eb604e262d8f068cde85fc48ee8c8591712e5`; 011E `b5abc4503168a277e3d8cfef028c934bd4089ac1`; 011F `0d0349ebcba0b18f6da4ca0e5117d17a42d76263`; 011G `db83bbe9c6f3c8b5d7b2e9ed23ad1e3e7e522903`; 011H `0cddae1d4bc7a39a55b75738529a099a30dcdf95`; 011I `81f73775b0ccbbbfd9a1d075aba12b5c66f957a4`; 011J `fdbd4f6b31b7879eb2711dac91bab307c9241b47`.
- T1 exact-source read-back PASS for every source commit. T2 NOT TESTED. T3/PG read-only contract confirmation PASS for the existing screening ID and lifecycle RPC return shape; no database mutation. T4/T5 NOT TESTED. No function deployment or workflow run.
- 10 source slices PARTIALLY_IMPLEMENTED / UNVERIFIED; 0 VERIFIED. Keep Screen 11 as the active cursor. Further preview/telemetry/moderation work is blocked on a verified provider/API contract, not a UI-only placeholder.


### 2026-12-19 — DEG-17-OBI-011K active-broadcast event selection lock

- **Changed file:** `src/pages/studio/StudioLive.tsx` only.
- **Route:** `/studio/live/manage`.
- **Change:** derived one canonical active-broadcast state set from the existing provider lifecycle statuses. The Creator event selector remains disabled while lifecycle status is pending/unavailable or when the selected event has an active provider-managed broadcast. A visible status message explains the lock. The recoverable stop branch uses the same active-state predicate.
- **Initial source commit:** `8224c526f5c3465470c9d06fc7532207ad72832b`; **blob:** `0c4cca6f0582a3712cf5147666ddecd46a4773a6`. Exact-commit read-back PASS.
- **Initial build failure:** push workflow `50530432672` ran `npm run build` and failed because the initial selector replacement omitted `</SelectContent>`. Corrected in single-file commit `33328cdc6a644d003174ca8cfa40ff6991d1aeaf`; corrected blob `ad3030b0b042f1c31c9760c96d1aa5306604e88a`. Exact-commit read-back confirms the close tag is restored.
- **Follow-up workflow telemetry:** run `50530542497` on the correction commit — production build PASS; `npm run typecheck` FAILED on unrelated project files: `src/pages/BuyTicket.tsx:213` (TS2339: `catch` missing on `PromiseLike<void>`) and `src/pages/ContentLanding.tsx:196-197` (TS18047: `content` possibly null). SSR smoke, Playwright install and E2E steps were skipped. No `StudioLive.tsx` type error was listed. GitHub Actions remains supplementary, not acceptance authority.
- **T1:** PASS — corrected source fetched at exact commit; expected active-state guard, selector lock, visible explanation and restored JSX closing tag confirmed.
- **T2:** independent local lint/typecheck/tests/build NOT TESTED (no local execution interface in this connected GitHub session). Supplementary CI build PASS; project typecheck FAILED as above. No post-typecheck E2E evidence.
- **T3/PG:** NOT APPLICABLE — no database contract, query, migration, grant, RLS or persisted data changed.
- **T4:** NOT TESTED — component/browser tests for active-after-reload, lifecycle loading/error, inactive lifecycle and provider-stop interaction remain required.
- **T5:** NOT TESTED — no authenticated browser or real runtime session available.
- **Live database/provider:** no database queries or writes, provider call, Edge Function deployment or activation occurred.
- **Disposition:** PARTIALLY_IMPLEMENTED / UNVERIFIED. Stop before the next product slice under ADR-017. Resolve the repository typecheck blockers, then execute focused selector/browser verification before resuming the Screen 11 queue.


### 2026-12-19 — DEG-17-OBI-012A creator dashboard identity-scoped data

- **File:** `src/pages/studio/StudioDashboard.tsx`; **route:** `/studio`.
- **Finding:** prior component state could survive sign-out or an A→B identity transition for a render; the nested TierUpgradeCard had its own account/commission state and was mounted throughout the transition.
- **Change:** added a data-owner identity key; catalogue, screenings, earnings and error summaries render only when the stored owner matches the current authenticated user. Identity loss clears old state and cancels stale effects. TierUpgradeCard unmounts until current-user dashboard data is ready.
- **Source:** commits `c066a8885a63dc15ad0253d97a966e04277740e7` and `95cc56d5fcfe98644521ccc4e03e7831f1ef68b9`; final blob `e51cf09dc0dbbde475016e5b36c8a1442a6ddde4`; exact read-back PASS.
- **T1:** PASS. **T2:** workflow `50531317889` PASS — production build, TypeScript, Nitro SSR/PWA smoke and TanStack authenticated-navigation E2E. **T3/PG:** NOT APPLICABLE (no contract changes). **T4:** specific sign-out/A→B/stale-response tests NOT TESTED. **T5:** product browser/device runtime NOT TESTED.
- No DB/API/provider/migration changes. No badge/achievement placeholders. PARTIALLY_IMPLEMENTED / UNVERIFIED.
### 2026-12-19 — DEG-17-OBI-002L ContentLanding nullable content guard

- **File/route:** `src/pages/ContentLanding.tsx` — `/content/:id`.
- **Change:** moved loading, load-error and not-found returns before poster/trailer property access on nullable content.
- **Source:** initial commit `d59d82c04715b202512e8ffdde8d531e4e3af1bb`; currency fallback correction `6ddcdd07bb74f0f795fd90a0459bff23c5ae8512`; final render-tail cleanup `22ad0c89d91b7b8600a44ed3f19dd64a8b10e470`; final blob `3de18b25673224e7ce58fd09f06523be50f69088`; exact read-back PASS.
- **Build telemetry:** runs `50531033363` and `50531179541` exposed intermediate defects; final run `50531317889` PASS — production build, TypeScript, Nitro SSR/PWA smoke and TanStack navigation E2E.
- **T1:** PASS. **T2:** supplementary CI PASS; independent local checks NOT TESTED. **T3/PG:** NOT APPLICABLE. **T4/T5:** feature-specific error/not-found/browser tests NOT TESTED.
- No DB/API/provider/migration change. PARTIALLY_IMPLEMENTED / UNVERIFIED.
### 2026-12-19 — DEG-17-OBI-003F BuyTicket wallet-balance PromiseLike handling

- **File/route:** `src/pages/BuyTicket.tsx` — `/buy/:slug`.
- **Change:** replaced the Supabase RPC `PromiseLike` `.then().catch().finally()` chain with an async IIFE using `await` and `try/catch/finally`. Existing Zod validation, active flag, currency resolution, wallet state and failure recovery are retained.
- **Source:** commit `27e0a5621287e54210d4a1c312d34e1d376ce650`; blob `b3a108d3e424e3da6d321b099641dc3ba750e0ff`; exact read-back PASS.
- **T1:** PASS. **T2:** workflow `50531317889` PASS — production build, TypeScript, Nitro SSR/PWA smoke and TanStack navigation E2E. Ticket checkout, wallet failure/retry and payment-return tests NOT TESTED. **T3/PG:** NOT APPLICABLE. **T4/T5:** feature-specific tests NOT TESTED.
- No DB/API/provider/migration change. PARTIALLY_IMPLEMENTED / UNVERIFIED.

### 2026-12-19 — DEG-CI-008 TanStack preflight trigger and concurrency hardening

- **Workflow:** `.github/workflows/tanstack-dependency-preflight.yml`.
- **Change:** replaced broad `src/**` and `tests/e2e/**` push filters with explicit dependency, route-tree, router/auth-boundary, generator and TanStack navigation-spec paths. Removed self-triggering on workflow-file edits. Concurrency now keys on `github.ref` and cancels superseded same-ref runs. Manual `workflow_dispatch` remains.
- **Source:** commit `acdafb820b6f387ae8802c957c31b5d3394d82a4`; blob `918cf1f2c6968f72efe32554a3edc3f3ef1aaedf`; exact read-back PASS.
- **Verification:** successful run `50531317889` used the prior workflow definition; narrowed path filter/concurrency behavior is not yet tested. YAML/action validation NOT TESTED; one controlled post-batch dispatch required.
- No application, DB, provider or migration change. PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-012B Creator Dashboard metric provenance wording

- **File/route:** `src/pages/studio/StudioDashboard.tsx` — `/studio`.
- **Change:** changed the aggregate metric label from “Audience views” to “Content views” because its existing value is the sum of per-title `view_count` fields, not a verified unique-audience count.
- **Source:** commit `1622265636dd55c750547dc0fcee7197f73dfcdd`; blob `7b86cb1e0845248b4551b32f2677a70d6fe2f817`; exact read-back PASS.
- **T1:** PASS. **T2:** local checks NOT TESTED; manual post-batch preflight planned. **T3/PG:** NOT APPLICABLE. **T4/T5:** metric/UI regression and authenticated browser checks NOT TESTED.
- No DB/API/provider/migration change. PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-012C Creator Dashboard accessible loading announcements

- **File/route:** `src/pages/studio/StudioDashboard.tsx` — `/studio`.
- **Change:** named status regions added to the published-catalogue and scheduled-event loading states; spinner SVGs marked `aria-hidden`. Visible metric loading text and data behavior unchanged.
- **Source:** commit `ddcbaa88281c84ea58101ec5b738231c57da4c6a`; blob `827a8ac2228edf6f495d38f6bf91012ce5c54f0c`; exact read-back PASS.
- **T1:** PASS. **T2:** local checks NOT TESTED; manual post-batch preflight planned. **T3/PG:** NOT APPLICABLE. **T4/T5:** screen-reader, keyboard and authenticated browser checks NOT TESTED.
- No DB/API/provider/migration change. PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-014A Studio Team identity-generation isolation

- **File/route:** `src/pages/studio/StudioTeam.tsx` — `/studio/team`.
- **Change:** introduced identity-aware request generations and data-owner gating. Stale loads cannot write state after user/account change; sign-out clears team/account/invitation/event/banner data. Invite and banner drafts reset on identity change; stale invite/role/revoke/banner action completions are ignored. A named loading status hides previous-user data until the current user's workspace is ready.
- **Source:** commits `4937e2de8c268592d9392adedbb46ee5b286be99` and `042e4591c6ac70f32211052fc2522146a23af642`; final blob `6d0ee55883991fdabb1830edf9179f14149d6a18`; exact read-back PASS.
- **T1:** PASS. **T2:** local checks NOT TESTED; manual post-batch preflight planned. **T3/PG:** NOT APPLICABLE — no schema, query contract, grant, RLS, RPC or migration changed. **T4:** owner/admin/member/invitation permission and identity-switch tests NOT TESTED. **T5:** authenticated browser/runtime NOT TESTED.
- Existing creator-onboarding server authorization remains the authority. PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-015A Wallet & Earnings identity and payout-form isolation

- **File/route:** `src/pages/studio/StudioEarnings.tsx` — `/studio/earnings`.
- **Change:** added request-generation and authenticated-owner gating for balances, withdrawal requests, contributions and load errors. Stale responses/actions are ignored. Sign-out and identity change clear financial state and local payout details (bank name, account number/IBAN, account holder, amount, currency), validation errors and busy state. Existing withdrawal and refund RPC/function calls are unchanged.
- **Source:** commit `35d028a63cb8c38aa8fe1cd34ae0f0c69f30796f`; blob `bec7334152f80937c3ada32eea67d32258b10dd1`; exact read-back PASS.
- **T1:** PASS. **T2:** local checks NOT TESTED; manual post-batch preflight planned. **T3/PG:** NOT APPLICABLE — no DB, RLS, RPC, migration or ledger change. **T4:** account-switch, payout validation, refund ownership and financial-state tests NOT TESTED. **T5:** authenticated browser/runtime NOT TESTED.
- **Financial integrity:** no wallet balance, withdrawal, refund or payment provider contract changed. PARTIALLY_IMPLEMENTED / UNVERIFIED.


### 2026-12-19 — DEG-17-OBI-015B Wallet & Earnings accessible loading status

- **File/route:** `src/pages/studio/StudioEarnings.tsx` — `/studio/earnings`.
- **Change:** named status region added to the existing wallet loading state; spinner SVG marked decorative. No financial data or loading behavior changed.
- **Source:** commit `9f57a6641c3221a11d1f16c7d053fcd72ff7b58d`; blob `035673f8439fd124fbe24f3c50de9d9152f334fa`; exact read-back PASS.
- **T1:** PASS. **T2:** local checks NOT TESTED; one controlled manual preflight planned. **T3/PG:** NOT APPLICABLE. **T4/T5:** accessibility and authenticated runtime checks NOT TESTED.
- No DB/API/provider/migration change. PARTIALLY_IMPLEMENTED / UNVERIFIED.

### 2026-12-19 — Ten-slice batch roll-up

- Source/governance slices: `DEG-17-OBI-011K`, `012A`, `012B`, `012C`, `014A`, `015A`, `015B`, `002L`, `003F`, `DEG-CI-008`.
- Workflow `50531317889` PASS for production build, TypeScript, Nitro SSR/PWA smoke and TanStack authenticated-navigation E2E; it covered the corrected Screen 2/3 and Screen 12 identity sources, not the later 012B/012C/014A/015A/015B changes.
- One manual current-main preflight remains required after the final source changes. Specific Screen 2 content errors, Screen 3 checkout/payment, Screen 12 identity/accessibility, Screen 14 team permissions and Screen 15 financial flows still require feature-specific T4/T5 verification.
- Batch stop target reached: do not begin another product slice after the controlled preflight/read-back.


### 2026-12-19 — DEG-17-OBI-000A shared creator route identity/path gate

- **File:** `src/components/auth/ProtectedCreatorRoute.tsx`.
- **Change:** authorization result is now bound to the user ID and pathname that were verified. If either changes, the current render is gated immediately and protected children remain hidden until the new identity/path authorization completes. This prevents one render of previous-user protected content during sign-out/account switch and re-verification of a different capability route.
- **Source:** commit `8a255f88fdbdbb7c5d323d30a8a2d66bc4459cc8`; blob `9b9acb9aaf8e5e89f30f621c6e3a9f130c2d96e0`; exact read-back PASS.
- **T1:** PASS. **T2:** automatic preflight expected because the changed file is in the narrowed auth-boundary path filter; pending. **T3/PG:** NOT APPLICABLE — no database or authorization contract change. **T4/T5:** sign-out, A→B identity switch and capability-route navigation tests pending.
- Existing role query, creator-onboarding membership RPC, capability mapping and server-side action authorization unchanged. PARTIALLY_IMPLEMENTED / UNVERIFIED.

### 2026-12-19 — Eleven-slice batch roll-up

- Slices: `011K`, `012A`, `012B`, `012C`, `014A`, `015A`, `015B`, `002L`, `003F`, `DEG-CI-008`, `000A`.
- Earlier workflow `50531317889` passed build, TypeScript, Nitro SSR/PWA smoke and TanStack navigation E2E for the then-current source; it predates later Screen 12/14/15 and ProtectedCreatorRoute changes.
- Final current-main preflight is pending on the explicit auth-boundary push. Stop after its evidence read-back; do not begin another product slice in this batch.


### 2026-12-19 — Final 11-slice batch verification (run 50532192030)

- **Workflow conclusion:** SUCCESS.
- Native TanStack route generation PASS; router-import inventory PASS; lockfile synchronization PASS; clean install PASS; production build PASS; TypeScript application PASS; Nitro SSR/PWA smoke PASS; Playwright authenticated-navigation E2E PASS; generated route module step PASS.
- **Workflow filter evidence:** page-only commit `9f57a6641c3221a11d1f16c7d053fcd72ff7b58d` produced no run; auth-boundary commit `8a255f88fdbdbb7c5d323d30a8a2d66bc4459cc8` triggered this run. Narrowed path filters behave as intended. Concurrency cancellation is configured but not stress-tested.
- **Batch:** 11 slices — `011K`, `012A`, `012B`, `012C`, `014A`, `015A`, `015B`, `002L`, `003F`, `DEG-CI-008`, `000A`. Exact-source T1 read-back PASS for all; project-level T2 CI PASS.
- **Limits:** this workflow's authenticated-navigation E2E is not a substitute for feature-specific content, checkout, dashboard identity, team permission, wallet/refund, accessibility or live encoder journeys. Those T4/T5 checks remain open. T3/PG not applicable to source-only changes; no live DB mutation.
- **Disposition:** batch CLOSED at 11 slices. No further product slice started.


## 2026-12-20 — Current baseline reconciliation and Stage 2 activation

- **Source baseline:** `main` HEAD observed `a8319d61e1325bf60b0403a35f55f6ddf1bca516`. The 19 December 11-slice batch remains closed; final recorded workflow `50532192030` SUCCESS covered route generation/import inventory, clean install/lockfile, production build, TypeScript, Nitro SSR/PWA smoke and authenticated-navigation Playwright E2E. It does not certify feature-specific T4/T5 journeys.
- **New artifacts:** `docs/governance/SOURCE_OF_TRUTH_RECONCILIATION_2026-12-20.md` and `docs/product/DEGAME_COMPLETE_PRODUCT_INVENTORY_2026-12-20.md`. STATE, QUEUE, NAV_MAP and CONTROL_INDEX updated to point to the current overlay and joined inventory.
- **Repository topology:** 1,306 Git tree entries; 82 web route files; six public API route files; 169 Expo files / 10 route-layout files; 207 existing Flutter files.
- **Database T3/PG read-only evidence:** canonical project ACTIVE_HEALTHY on PostgreSQL 17.6; 88 public tables, all 88 RLS-enabled; 135 public policies; 127 public SQL functions; 40 public non-internal triggers; 283 live migration-ledger records. `public_site_url` reads `https://degame.tv`. No DDL or data mutation.
- **Migration disposition:** 286 repository SQL files (8 active, 278 archived) vs 283 live ledger records; duplicate local prefixes `20261118133000`, `20261118140000`, `20261118150000`. Supabase migration-list response provides versions/names but not remote SQL hashes; exact hash/content mapping remains BLOCKED / NOT RECONCILED. No db push, repair, reset, rename, reorder, archive or history mutation.
- **Edge Functions:** 51 deployed, all ACTIVE; source directory count 51 excluding shared helpers. Slug count parity only; deployed/source code-hash and behavior parity not proven.
- **Provider state:** one current non-removed binding observed: payments/paystack, disabled, non-live, health unknown. No provider activation or financial transaction performed.
- **Viewer contract finding:** canonical `user_ticket_entitlements` view exists and unions screening and live ticket rows; it omits `watch_code`. Web My Seats and `GET /api/public/passes` currently use screening-ticket-only reads. This is the first Stage 2 target.
- **Expo findings:** existing Expo app uses canonical Supabase Auth and generated API routes, but checkout is a web handoff; remote push, native playback, native checkout, device builds and OTA are unverified. Inherited Lovable transport/config naming remains; no `expo/eas.json` or `expo-updates` dependency was found. Existing Flutter client role remains to be reconciled.
- **Stage 1 disposition:** current baseline inventory/control reconciliation recorded; exact migration-content mapping, full route component acceptance, full Expo/device audit, runtime/domain checks, provider behavioral proof and deployed/source function content parity remain open. Do not mark the entire Stage 1 technical audit closed.
- **Stage 2 activation:** `DEG-VIEWER-001` active as an independent, safe slice under ADR-021. First confirm view security/grants and then unify web My Seats and Expo Passes with the canonical entitlement view. Do not synthesize ticket/payment data or expose a ticket code as a watch code.
- **Verification labels:** T1 read-back of repository artifacts and PG read-only schema/ledger observations recorded. T2/T4/T5 for the newly active viewer slice are NOT TESTED. No provider activation, payment/refund, customer communication, Edge Function deployment or production mutation.


## 2026-12-20 — DEG-VIEWER-001 canonical screening/live pass read path

- **Scope:** Stage 2 viewer pass inventory, My Seats and Expo Passes. No schema migration or database write.
- **Source changes:**
  - `src/routes/api/public/passes.ts` reads the caller-scoped `user_ticket_entitlements` view, then resolves event metadata from `public_screenings_catalog`.
  - `src/lib/api-schemas/passes.ts` maps screening and live entitlement rows to pass summaries, including upcoming, expired, refunded and revoked states.
  - `expo/lib/api.gen.ts` and `expo/app/(tabs)/passes.tsx` understand the expanded pass status contract.
  - `src/pages/UserDashboard.tsx` adds live-pass rows from the canonical entitlement view while preserving the existing screening-ticket/watch-code lookup for VOD.
  - Native API output does not expose `ticket_code` or `watch_code`. Upcoming passes route to event detail; active passes with stream IDs route to the existing live player.
- **Commits:** feature `7b81a1f4e12273b50c13ae0cfc5c728e03d6432e`; nullable event-ID type fix `6d8047702a603ea4926f427d30fee8f60ef8b058`; upcoming route correction `aad7ce42114b707df389948123c90414e78551ca`; security comment `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`.
- **T1:** exact GitHub source read-back completed for the changed files and corrections.
- **T2:** first attempt `50571455108` failed TypeScript because the public screening catalog view's `id` is nullable. Corrected the type. The failed job was rerun and succeeded: production build PASS, TypeScript PASS, Nitro SSR/PWA smoke PASS, Playwright authenticated-navigation E2E PASS (1 passed). Rerun checkout SHA was `6d8047702a603ea4926f427d30fee8f60ef8b058`. A current-main rerun of workflow `50571455108` completed SUCCESS. Checkout `ce376dacb8e7338eb3a8cd9f60e6db37a6cae20d` contains code-source HEAD `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`; build, TypeScript, Nitro SSR/PWA smoke and authenticated-navigation Playwright E2E (1 passed) PASS. Feature-specific T4/T5 remain NOT TESTED.
- **T3/PG:** read-only evidence: `user_ticket_entitlements` has `security_invoker=true`; authenticated SELECT privilege true; anon SELECT privilege false. View definition includes both screening and live ticket branches. No migration, DDL or data mutation.
- **T4:** NOT TESTED — no entitlement rows exist in the view; no real/synthetic ticket was created. Feature-specific authenticated API and pass lifecycle tests remain open.
- **T5:** NOT TESTED — no authenticated browser/native device live pass journey executed.
- **Runtime/data blockers:** public catalogue has 5 screenings, all past and zero upcoming. Current payments provider binding is disabled, non-live and health unknown. Do not execute test charges or claim checkout success.
- **Known guest gap:** `LiveGuestClaim` requires sign-in; `authorize-live-playback` requires a signed-in Supabase user. Guest live entry remains unimplemented/unverified.
- **Governance deviation:** the initial cross-surface implementation used one five-file commit, contrary to the repo's single-file-per-commit instruction. Published history was not rewritten. Follow single-file commits going forward.
- **Disposition:** PARTIALLY_IMPLEMENTED / UNVERIFIED. This is not completion of the viewer journey or Stage 2.



## 2026-12-20 — Stage 1/2 continuation and demo catalogue test harness

- `tests/fixtures/demo-catalogue.ts` — commit `f174b956487da6428eddac3436ed2ea8442e1aab`. Adds clearly marked, deterministic browser-test fixtures for premiere, concert, sports, community and live catalogue rows. Data is intercepted by Playwright and never written to Supabase.
- `tests/e2e/demo-catalogue-journeys.spec.ts` — commits `0dc2346f6c8043d224cececfc5dfff7ce13d526e` and `cf0c40e23cd1a73cc3e6add4c3f5a66ef7a17201`, final assertion refinement `c546ac3011e102c0bf2ac1cbb37cf95e81978ff0`. Covers multi-type discovery and a safe listing-to-checkout route transition; payment methods are intercepted as unavailable and no success is fabricated.
- `.github/workflows/tanstack-dependency-preflight.yml` — commit `3ae1ea6c0f56e07a0af8a572b45b099a99a560ab`. Adds the demo fixture/spec to path filters and runs it alongside authenticated-navigation E2E.
- Read-only connected DB query: 5 published catalogue rows; 0 upcoming; 0 lifecycle-live. No writes were made.
- T1: NOT RUN in this session (no terminal/runtime execution capability used). T2: NOT RUN for these commits; no matching workflow run was visible. Earlier workflow `50571455108` is not evidence for these later commits.
- No migrations, production content, entitlements, payment bindings, secrets, customer data, email delivery or provider settings changed.
- Stage 1/2 overall: PARTIALLY_COMPLETED / BLOCKED on explicit external prerequisites and incomplete audit coverage. No Stage 3+ completion is claimed.

- Follow-up workflow path-filter correction: `.github/workflows/tanstack-dependency-preflight.yml` commit `342eedf7937bd6e1d00bc4f7c339706a4c14d909` adds the workflow file to its own push path filters, so later workflow-only edits can trigger the preflight. GitHub Actions still shows no run for this commit at the time of final read-back; demo test T1/T2 remains NOT RUN.


## DEG-GOV-022 — Build real, test isolated, promote and verify real
- **Status:** ACCEPTED; governance source committed. Operational staging and promotion pipeline NOT YET IMPLEMENTED/VERIFIED.
- **Founder decision:** 2026-12-20.
- **ADR:** docs/governance/ADR-022-BUILD-TEST-PROMOTE-VERIFY.md — commit cb40e43c8242783e61d52644d6c0cb8b552224f9.
- **Control commits:** ADR register `642f586ba2445f687916073db3c41b8fe3aa0e19`; master prompt `06a241e5afeed6b4c854a3a27302eec7305b0c80`; verification protocol `7254e5eeb41831efd5b0d7923545ed5cf718b7be`; control index `da9898c462b19c751fd922f6a31c190f3fb000a9`.
- **Decision:** canonical source fixes only; realistic isolated tests; reconcile and rerun exact fix on main; controlled prompt promotion; independent live application/database read-back; cleanup of temporary isolation. Permanent architecture-mirroring staging is required and retained.
- **Supersession:** ADR-022 supersedes ADR-021 only where ADR-021 prohibited isolated testing or treated isolation as the final workflow. ADR-021 protections against destructive production tests and unauthorized live mutations remain binding.
- **T1:** governance content committed; exact read-back pending.
- **T2–T5/PG:** not applicable to this documentation-only decision; operational staging, promotion automation and live runtime verification remain open and must not be inferred from these commits.
- **Next:** read back all control files at exact HEAD; add permanent staging architecture/setup and promotion/cleanup work to the roadmap/queue before claiming the environment exists.


## DEG-GOV-023 — Live source of truth; no isolation dependency in production deployment
- **Status:** ACCEPTED governance clarification; production deployment workflow audit and runtime verification OPEN.
- **Founder decision:** 2026-12-20.
- **Rule:** Canonical live DeGame is the only operational source of truth. Isolation/staging/PGlite are test-only; production build/deploy/startup/runtime must never require or connect to them. Staging is optional pre-production verification, never a runtime or deployment prerequisite.
- **Safety:** PGlite is not a production database. No demo fixtures or isolated DB state are promoted as production data. Approved forward-only production migrations are applied to canonical live DB and read back. No destructive production testing or unauthorized mutation.
- **Evidence:** Governance files updated; deployment workflow audit and live runtime proof remain OPEN. No production settings, database, deployments or provider configuration changed by this governance update.


## DEG-BASE-002-CURRENT-HEAD-AUDIT — 2026-12-20

- **Status:** PARTIALLY COMPLETED; Stage 1 remains open and Stage 2 remains partial.
- **Repository baseline:** code-source SHA `b585aa2fcb45fe0c382a9e329a98594a3829a0d5`; governance/CI commits `c042ac21dcd7b9eace2b247677423d638bd9e25f`, `016f2b1e015785b1d26607e9f6003dfcf5fa4adf`, `e50629f11dade5dd1501da9d247951239f0be794`, `98d23e022477150e5d73f692de839b37cdc717b4`, and `d3eb53c7ea27b741dbe35b967f5502c8df9315c8`.
- **Changes:** root `AGENTS.md` now reconciles ADR-021 with the later ADR-022/023 isolation/deployment clarification; `.github/workflows/tanstack-dependency-preflight.yml` no longer triggers a full run solely because that workflow file changed. Each was a one-file commit.
- **Isolation audit:** migration replay workflow is local Supabase/PostgreSQL only and explicitly rejects remote DB credentials/URLs. No PGlite dependency/reference found in root `package.json`, `expo/package.json` or `bun.lock`. This does not certify an exhaustive text scan of every source file. No repository-owned production deploy workflow exists in the complete Git tree.
- **Deployment audit:** Vercel linked project reports `live=false`, SSO protection enabled, no `degame.tv` project domain and only generated Vercel aliases. Latest production-target deployment CANCELED with ignored-build-step error. No deployment/domain/config mutation performed.
- **Canonical DB read-only evidence:** PostgreSQL 17.6; migration ledger 283; catalogue 5 published / 0 future / 0 live / 0 cancelled; `user_ticket_entitlements` 0 rows and `security_invoker=true`; sole provider binding `payments/paystack` disabled/non-live/health unknown. No DDL, migration, ticket, payment, entitlement, provider or customer-data mutation.
- **Edge Function inventory:** 51 deployed ACTIVE; 51 repository entrypoints; slug sets match exactly. Bundle SHA-256/source content parity and runtime behavior remain NOT VERIFIED.
- **T1/T2:** exact GitHub source read-back for both changed files PASS. Local YAML lint/build and post-change workflow execution NOT TESTED (intentionally not dispatched to avoid unnecessary Actions spend). Vercel runtime/live deployment T2 BLOCKED by canceled deployment and domain/SSO state.
- **Remaining Stage 1:** all 82 route components require source-level acceptance; Expo tree/device acceptance incomplete; exact remote migration SQL/hash mapping blocked by remote API not exposing SQL bodies/hashes; deployed/source Edge Function bundle hash/behavior parity open; provider behavior and public domain/runtime proof open.
- **Remaining Stage 2:** demo catalogue browser tests are authored but not run; public event API runtime not freshly re-proven; live dataset has no upcoming/live events, entitlements are empty and payment provider disabled. Real checkout/confirmation/issuance/receipt/claim/entry/replay T4/T5 remain blocked/unverified. No product completion claim.


## DEG-VIEWER-002 — Preserve long-running live events in discovery (2026-12-20)

- **Canonical source commit:** `1172e30449c0fefdb13c03eac9281c7221e5759b`.
- **Changed path:** `src/routes/api/public/whats-on.ts` (one-file commit).
- **Change:** Added an independent currently-live catalogue query using the canonical `live_started_at` / `live_ended_at` lifecycle fields. Live broadcasts are no longer hidden from the discovery list merely because their scheduled start is older than the 12-hour recent-premiere window. Live rows are de-duplicated from upcoming and past results.
- **Exact source read-back:** PASS; blob SHA `1420c3e7efe8472bb0ce911e7beead41435adaab` at the feature commit.
- **PG/T3:** Read-only query against canonical project `dxijsbbdtwtbwdaajiyn` confirmed the public catalogue exposes all queried columns, including the three lifecycle filters. No production DDL/data mutation.
- **T2:** Local lint/typecheck/build NOT RUN (no terminal/local checkout execution available in this session); no GitHub Actions run dispatched to avoid unnecessary Actions consumption.
- **T4/T5:** NOT RUN / UNVERIFIED. No runtime/API E2E or authenticated browser execution. The live catalogue currently has no active live rows, so the changed live-row branch has no live production fixture to exercise. This does not close discovery acceptance.
- **Disposition:** PARTIALLY_COMPLETED; exact source and PG schema evidence only. Stage 1 OPEN; Stage 2 PARTIAL. Next action is authorized runtime regression coverage, then current-head event/discovery acceptance.


## DEG-BASE-002 — Deployed Edge Function entrypoint parity (2026-12-20)

- Fresh Supabase inventory: 51 deployed Edge Functions, 51 ACTIVE.
- Recursive Git tree at source commit `7af68d6cfaa78aac78e0b6fa210a86e855121e8b`: 51 `supabase/functions/<slug>/index.ts` files; deployed and repository slug sets match exactly.
- Retrieved all 51 deployed function entrypoints with Supabase `get_edge_function` and compared each entrypoint's text directly with the corresponding GitHub `main` source file. Result: **51/51 exact text matches**. Critical checkout, payment, webhook, playback authorization, playback URL and watch-code entrypoints were among the exact matches.
- Scope limitation: this is entrypoint source parity, not full deployed bundle/dependency parity, reproducible `ezbr_sha256` verification, or runtime behavior. Shared dependencies across all deployed bundles and function behavior remain NOT VERIFIED.
- No function was deployed, changed, invoked for a transaction, or otherwise mutated. No production data changed.
- Disposition: meaningful Stage 1 reconciliation progress; Stage 1 remains OPEN.


## DEG-BASE-002 — Read-only migration SQL body discovery (2026-12-20)

- Direct PG inspection established `supabase_migrations.schema_migrations` stores migration SQL in a `statements text[]` column, along with version, name, created_by, idempotency_key and rollback.
- Read-only aggregate: 283/283 ledger rows have non-empty statements; 283 statements; approximately 851,464 reconstructed SQL characters. 271 named rows, 12 blank names.
- Filename reconciliation by migration name: 263 unique local candidates, 4 rows with multiple candidate files, 16 rows without direct filename matches (12 blank-name rows + 4 named rows). Many name matches have differing version prefixes. One example (remote 20261219094014 vs local 20261219090000) is not byte-identical despite matching name; do not infer equivalence.
- **Correction:** remote SQL bodies are accessible via direct read-only PostgreSQL, contrary to the earlier access limitation. Full 283-row content/semantic mapping remains to be performed. No migration, DDL, db push, reset, repair or history mutation.

## DEG-VIEWER-002 — Demo discovery browser E2E rerun (2026-12-20)

- Follow-up workflow `50583853822` SUCCESS. Build, TypeScript, Nitro SSR/PWA smoke and Playwright completed; Playwright summary: 3 passed, 4 skipped.
- The prior strict-mode locator failure was fixed in `tests/e2e/demo-catalogue-journeys.spec.ts` commit `7af68d6cfaa78aac78e0b6fa210a86e855121e8b`; exact file read-back matched the resulting blob.
- This is supplementary CI evidence. The browser fixture proves discovery and safe navigation to checkout only; real database, payment, entitlement, receipt, guest claim/recovery and protected playback remain NOT TESTED/BLOCKED.


## DEG-BASE-002 — Migration version/name classification (2026-12-20)

- Canonical ledger has 283 rows; 271 named. Name-to-local-path matching yielded 263 unique candidates, 4 ambiguous multi-candidate rows, and 16 rows without a direct filename candidate (12 blank names + 4 named unmatched).
- Among the 263 unique name matches, 146 have exact local/remote version prefixes and 117 have different prefixes. This is a classification only; no body equivalence is inferred.
- Remote migration statements are accessible read-only from `supabase_migrations.schema_migrations.statements`. Full 283-row content/semantic reconciliation remains outstanding. Preserve every file and the remote ledger; no migration DDL, renumbering, db push, reset or history repair.


## DEG-BASE-002 — Four unmatched migration-body spot checks (2026-12-20)

- Remote `20261118045702 / limit_checkout_to_verified_paystack_adapter` matches local `20261118002200_limit_checkout_to_deployed_paystack_adapter.sql` exactly (3,761 characters) despite differing version/name.
- Remote `20261118050057 / configure_canonical_payment_return_origin` has no corresponding local SQL file. It writes a Lovable preview URL into `public_site_url`; the current live setting reads `https://degame.tv`. No setting changed.
- Remote `20261118061835 / require_verified_email_live_ticket_claim` is not byte-identical to its closest local candidate; semantic equivalence is unverified.
- Remote `20261118063107 / creator_self_publish_content_context_validation` is 9,756 characters vs 6,080 for its closest local candidate; live function definition is 7,661 characters. This is substantive divergence requiring review.
- No migration or production change. The full migration reconciliation remains open.


## DEG-BASE-002 — Byte-level migration body comparison (2026-12-20)

- Reconstructed the single stored SQL statement for each of 283 canonical migration ledger rows and computed Git blob SHA-1 over the exact UTF-8 statement bytes; compared against all 310 local SQL blobs in the current Git tree.
- Result: **152/283 exact local blob matches**, each unique; **131/283 no exact local blob match**. All 131 non-exact rows are named. Non-exact does not automatically mean semantic divergence; comment/formatting drift, missing source and changed SQL require semantic classification.
- Name/version evidence remains: 263 unique name candidates, 146 exact version-prefix matches, 117 differing prefixes, 4 ambiguous multi-candidate rows and 16 no direct filename candidates.
- Disposition: strong read-only baseline evidence, but migration reconciliation remains OPEN until all 131 non-exact rows and four ambiguous candidates are classified. No migration, DDL, reset, db push or history mutation.


## DEG-BASE-002 — SQL token triage of non-exact migration bodies (2026-12-20)

- 124 non-exact ledger rows had one direct filename candidate. A conservative token scan found 92 token-equivalent pairs and 32 token-different pairs. This is triage only; not a semantic proof or PostgreSQL parser.
- Four ambiguous rows reviewed: one revalidation row token-matches both local copies; phase1 foundations matches its migration file (not the similarly named test); both ordered-provider-failover rows remain unresolved due to significant body/identifier differences.
- Three non-exact ledger rows have no direct local filename candidate. Manually review the 32 token-different pairs, three no-candidate rows and remaining ambiguous cases before Stage 1 closure.
- Direct PG read-back confirms current `public_site_url=https://degame.tv`. No setting or database state changed.


## 2026-12-20 — DEG-VIEWER-003A — Personal Wallet RPC failure fingerprint

- Commit: 2877871485110be4291d9de3e413fe3556b6c9a7 (single-file commit; supabase/functions/process-payment/index.ts).
- Change: adds a redacted personal_wallet_ticket_purchase_failed server log with Postgres code/message and RPC success boolean when purchase_personal_wallet_screening_ticket fails or returns an unsuccessful payload. Public response remains generic. No sensitive request, identity, payment or ticket fields are logged.
- Triggering evidence: isolated workflow 50630810058 passed migration replay, fixture load, DB lint/security tests, typechecks and public API startup; wallet purchase returned HTTP 409. The fixture now assigns the deterministic content creator but failure persists.
- T1: PASS (exact-SHA read-back). T2: NOT TESTED on this SHA. T3/PG: NOT APPLICABLE to logging-only source change; inspected relevant live RPC/trigger definitions read-only. T4/T5: NOT TESTED. Status: PARTIALLY_COMPLETED / UNVERIFIED; diagnostic commit is not a checkout fix.
- Safety: no production DB writes, real-money transactions, wallet/ticket mutations, provider activation or customer communications.

## 2026-12-20 — DEG-VIEWER-003 — Isolated Personal Wallet → entitlement → playback acceptance

- Code tip: `5c2a545ace965c4d3cc1e4aea8c889c1ee8aa110`. Acceptance run: `50638056562` (workflow run 358), SUCCESS.
- `supabase/migrations/20261220140000_fix_personal_wallet_ticket_service_role_claim.sql`: uses `auth.role()` for the service-role-only wallet ticket purchase guard; the legacy claim setting was absent in the isolated runtime, causing the observed `42501 service_role_required`.
- `supabase/migrations/20261220142000_fix_service_role_claims_for_playback_and_live_wallet.sql`: same canonical role accessor for legacy screening playback and live wallet purchase RPCs. Business, ledger, settlement, locking and entitlement checks remain unchanged.
- `supabase/migrations/20261220143000_restore_authenticated_live_playback_rpc.sql`: restores EXECUTE on `authorize_screening_ticket_playback(uuid,text,text,text)` to authenticated only after the privilege-hardening migration had revoked the handler's required grant. Function remains SECURITY DEFINER and owner-scoped through `auth.uid()`.
- `supabase/functions/payment-status/index.ts`: accepts the wallet `DTVW_` reference format, allowing the existing paid-wallet ticket to use the canonical receipt/status path.
- `supabase/config.toml`: explicit gateway JWT policy for payment methods, payment status, live playback and analytics endpoints. Endpoints that bypass gateway verification validate the bearer session themselves with Auth `getUser()`; payment status is a public unguessable-reference callback and returns no provider secrets.
- `supabase/ci/test-fixtures.sql`: fixes the disposable provider DNS target and applies a named HTTP exception only to the throwaway CI database; production HTTPS-only provider constraint is unchanged. Fixture concurrency is 2 to exercise the independent VOD and live playback paths in one test run without altering production policy.
- `tests/integration/viewer-wallet-playback.mjs`: aligns the guest-claim assertion with the canonical `{claimed:true}` response and verifies actual ownership via subsequent row readback.
- Workflow run 358: migration replay, local fixture load, DB function lint, SQL security tests, Auth/API startup, and the real viewer wallet-to-playback integration step all passed. The journey verified wallet debit and ticket/entitlement issuance, authenticated My Seats, secure VOD playback, guest live checkout/provider verification, receipt delivery, claim, My Seats visibility and live playback entry, plus viewer analytics denial.
- T1/T2/T3/T4/T5: PASS for the isolated slice. No production DDL/data, migration history, provider activation, live money movement or customer account mutation.
- This closes DEG-VIEWER-003 only. The wider Stage 1 baseline, all 17 screens, organization contract, native client reconciliation and remaining provider/runtime gates stay open.


## 2026-12-20 — DEG-BASE-002 live-stream resolver permission evidence

- Repository/branch: `Mr-Right-Concept-Com/degametv`, `main`; baseline SHA before this governance record: `fd58af977e625457bd5b6647086313c136fe9f6b`.
- Exact source read-back: `src/services/screeningCommunity.ts` directly selects `creator_id,screening_id` from `live_streams` using the browser Supabase client, then follows screening/content ownership. This source path is incompatible with the live grants below for ordinary authenticated users.
- Direct read-only PostgreSQL query: `information_schema.role_table_grants` for `public.live_streams` shows SELECT only for `service_role`; no SELECT for `anon` or `authenticated`. The same query confirms the canonical `user_ticket_entitlements` view has `stream_id` and `screening_id` columns.
- Direct read-only routine inventory: `get_my_live_stream_lifecycle(p_screening_id uuid)` is the only existing live-stream lifecycle resolver; it is keyed by screening ID and returns lifecycle timestamps, not stream metadata or ownership. No existing public stream-ID resolver was found in the matching routine inventory.
- T1: PASS for exact source/contract read-back. PG/T3: PASS for read-only grants, view columns/definition and routine signature evidence. T2/T4/T5: NOT TESTED for the affected client runtime. No DDL, migration, grants, function, customer data or production configuration changed.
- Disposition: BLOCKED at the contract/approval gate. Required next action is a least-privilege server-side resolver that verifies Supabase Auth and either the viewer's current ticket entitlement for the stream or the creator/team's authorized ownership before returning minimal event metadata. Do not grant browser SELECT on `live_streams` or repurpose the lifecycle RPC.

## 2026-12-20 — DEG-BASE-002 live stream resolver implementation

- Authorized contract implemented in supabase/functions/resolve-live-stream-screening/index.ts; deployed Supabase Edge Function slug resolve-live-stream-screening, ACTIVE version 2, verify_jwt=true.
- Function uses existing shared user/service Supabase clients. It verifies the caller with Auth, reads live_streams and linked screenings/content server-side, enforces tenant and creator consistency, then uses the user-scoped user_ticket_entitlements view to require stream_id + is_active=true for non-host viewers. The creator host path requires caller identity to equal canonical content.creator_id and stream creator_id.
- src/services/screeningCommunity.ts invokes the function; direct browser query of live_streams removed. supabase/config.toml pins gateway JWT verification on. CI type-check list includes the new function.
- Commits: 5f9a9576c7b04461fee7c261851c5ac3ab6be94c (function source), 6b0490fee01b758a785e7b00db0d3e1e9edc0f13 (client), 73d758b78df892d10ebf117f13210afb9d7a8c75 (config), 5ab059f8aac678c0ce07879c3fc6cfae57f3c043 (CI typecheck).
- Live DB read-only evidence: user_ticket_entitlements.reloptions = {security_invoker=true} and authenticated SELECT grant present; live_streams remains SELECT only for service_role. No database schema, grants, policies, migration history or customer data modified.
- CI run 361: new function Deno type-check PASS; creator-team permission matrix PASS; provider-mode test PASS; application TypeScript typecheck PASS; journey script syntax checks PASS. Isolated local stack and runtime journey still IN PROGRESS at snapshot; do not report T4/T5 as passing.
- T1 PASS; T2 PASS; PG/T3 PASS (read-only grants/view checks); T4/T5 PENDING. Production function deployment is the only runtime change; no provider activation, payment movement or production DB mutation.


## 2026-12-20 — Live room resolver integration assertion

- tests/integration/viewer-wallet-playback.mjs now calls resolve-live-stream-screening with the authenticated viewer after the live guest ticket has been claimed and the entitlement is read back. It asserts the canonical screening ID and isHost=false. An unauthenticated request must return 401 or 403.
- Source commit bd1fef4771130cb922551173015b9ffc94050b0e. Workflow run 362 / 50653606335 queued; run 361 / 50653327302 still in progress at local Supabase startup after static/typecheck gates passed. Runtime outcome not yet available.
- T1/T2/PG-T3 PASS; T4/T5 PENDING. No further production DB changes.


## 2026-12-20 — DEG-BASE-002 resolver gateway/Auth alignment

- Changed path: supabase/config.toml — resolve-live-stream-screening gateway verify_jwt=false; function handler independently validates bearer session through Supabase Auth getUser() before privileged reads.
- Failure evidence: workflow 362 / 50653606335, step Run real isolated viewer wallet-to-playback journey; authenticated resolver request returned HTTP 401 Invalid JWT at the gateway. This was not a handler authorization denial.
- Commit: 9eb29aa09271921e80efe65d20f2b702bd20c4a1; blob b7872ef9fcbc1edd1d667414b3b4b975bef90ff8; exact-SHA source read-back PASS.
- Deployment: Supabase function resolve-live-stream-screening ACTIVE version 4, verify_jwt=false, read back with get_edge_function. Handler-level Auth validation remains in source; no privileged access is available without a valid Auth user.
- T1 PASS. T2 static/typecheck gates PASS on workflow 363 / 50654201582; full exact-commit runtime replay pending. T3/PG NOT APPLICABLE; no database contract or schema change. T4/T5 NOT TESTED pending isolated authenticated positive/negative path.
- No production DB DDL/data/grant/RLS/migration-history change; no payment, wallet, ticket or provider mutation.


## 2026-12-20 — DEG-BASE-002 resolver isolated runtime evidence

- Workflow 363 / run 50654201582 completed SUCCESS for source commit 9eb29aa09271921e80efe65d20f2b702bd20c4a1. All steps through isolated migration replay, SQL security tests, API/Auth and Edge Function serving, viewer wallet-to-playback journey, cleanup and evidence upload completed.
- Test source commit bd1fef4771130cb922551173015b9ffc94050b0e asserts authenticated entitled viewer resolution returns the expected screeningId and isHost=false, and anonymous resolver access is denied (401/403). It continues through My Seats and live playback authorization. This is CI-run isolated functional/runtime telemetry only; under ADR-017 it is not independent acceptance authority.
- Live PG read-only recheck via connected Supabase SQL: database postgres, PostgreSQL 17.6; live_streams SELECT granted only to service_role; user_ticket_entitlements has reloption security_invoker=true, SELECT granted to authenticated and service_role, no anon grant. No live DB writes.
- Deployed Edge Function read-back: resolve-live-stream-screening ACTIVE v4, verify_jwt=false. Handler validates Authorization bearer via Supabase Auth getUser() before service-role lookup.
- T1 exact-source/config read-back PASS. T2 static/typecheck CI telemetry PASS. T3/PG direct read-only security evidence PASS. T4/T5: isolated CI journey PASS as telemetry; independent ADR-017 functional/runtime verification NOT TESTED. Signed-in unentitled denial path is not yet asserted. No production DDL/data/grant/RLS/history, payment or provider mutation.


## 2026-12-20 — Batch 1 current-head reconciliation (authoritative continuation)

- Branch `main` pre-flight HEAD: `45ab349327e80c29d2acfbe630fe3ea36f088ce1`; this was a documentation-only continuation. Relevant latest source remains `9eb29aa09271921e80efe65d20f2b702bd20c4a1`; resolver integration test source `bd1fef4771130cb922551173015b9ffc94050b0e`.
- The SQL-body migration reconciliation task is CLOSED by the exact 283-row evidence archive; this does not authorize migration replay, history edits, DDL or any destructive DB operation. Do not carry forward older queue statements claiming SQL-body hashing is still unfinished.
- Live PG read-only reconciliation: 88 public base tables + 3 views = 91 information_schema relations; 127 public routines; 135 policies; PostgreSQL 17.6. All 88 base tables remain RLS-enabled. The three views are public_content_catalog, public_screenings_catalog and user_ticket_entitlements.
- user_ticket_entitlements is a security_invoker, non-insertable view; SELECT is granted to authenticated/service_role and not anon. The ACL also lists authenticated DML privileges despite the non-insertable view. Record for security review; no privilege changes made.
- The entitlement view currently returns zero rows. The public catalogue currently returns five screenings. The only provider binding is payments/paystack, disabled/non-live/health unknown. No payment/provider action was taken.
- The live-room resolver is ACTIVE v4 with gateway verify_jwt=false; the function itself validates the Bearer session with Auth getUser() before privileged reads. Workflow 363 passed its isolated journey telemetry, but independent ADR-017 T4/T5 are NOT TESTED and signed-in unentitled denial remains absent. DEG-BASE-002 remains open.
- Batch 1 matrix and 22-step Obi status are locked in the STATE.md pre-flight addendum. Screen 1/2/3 and Obi viewer-to-ticket slices remain PARTIAL; screen 4 is PARTIAL and dependent on resolver negative-path acceptance. No source feature slice was completed in this tool session.
- Tool boundary: GitHub source/control read/write and read-only Supabase SQL are available; no repository checkout/runtime shell or authorized test-user session is available. Local T1/T2 and independent authenticated T4/T5 cannot be run here. Do not label code slices PASS or bypass ADR-017. No product code, DB DDL/data, migration history, provider binding, payment, refund, payout or production deployment was changed.


## 2026-12-20 — BATCH1-RESOLVER-001: Explicit live entitlement denial

- **Status:** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE.
- **Repository/branch:** `Mr-Right-Concept-Com/degametv`, `main`.
- **Commit:** `cfc41040cd69c154abf4f5fd28ba6721387178d2`.
- **File:** `supabase/functions/resolve-live-stream-screening/index.ts`.
- **Change:** caller-scoped `user_ticket_entitlements` lookup now selects `entitlement_status,is_active,valid_until`; no visible row returns 403 `PASS_REQUIRED`; revoked, expired, refunded/inactive states return explicit 403 codes; lookup errors return 503. No anonymous or service-role fallback grants access. Existing Auth getUser validation remains before privileged lookups.
- **Read-back:** GitHub fetch from main returned blob `56f0ac1b41a27bb2e01758cd1541c6077fc033a0` with the exact denial branches.
- **Verification:** source read-back only. No local Deno check, T1/T2, signed-in entitled/unentitled T4/T5 or deployed-function verification was executed in this run. Status must not be promoted to PASS/CERTIFIED.
- **DB/provider:** no DDL, DML, RLS/grant/migration-history change; no function deployment; payment provider remains disabled.
- **Batch scope:** only resolver denial hardening shipped. Slices 3–12 remain HOLD / NOT STARTED; the 10–15-slice velocity target was not achieved.


## 2026-12-20 — BATCH1B source commits

### BATCH1B-S03 — Cinema discovery facets
- Status: SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE.
- Commit: `44860f24233f91a27b20232d2966b75cadaad234`.
- File: `src/pages/Cinema.tsx`; blob `cf0c6c48446e3f816d9539069af245b29d2daff6`.
- Read-back contract: retains canonical public content/screening catalogue reads; adds category/status facets and search across title, description and genre fields. No vendor/URL/credential hardcoding, no duplicate catalogue.

### BATCH1B-S04 — Cinema accessibility and recovery states
- Status: SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE.
- Commit: `f1ebc470f4fc309dca799cab94ba53f8804f2d03`.
- File: `src/pages/Cinema.tsx`; blob `1a2a8ab43b94d98fca44a22b8bf3547396463898`.
- Read-back contract: loading status/aria-busy, assertive load error with retry, empty-result live announcement and clear-filter recovery. Responsive existing layouts retained.

### BATCH1B-S09 — Live playback pass-denial UX
- Status: SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE.
- Commit: `f77e3b80419bde448ea80fea59c96fd3b000cf8e`.
- File: `src/pages/LiveWatch.tsx`; blob `1e4f65fa88bfe7a78ab9ea3d67a523a25d4a5988`.
- Read-back contract: reads structured error response code from the resolver invocation context and maps the four canonical PASS denial codes to actionable messages; successful playback still requires the existing server authorization grant. No client-side entitlement grant.

### Unshipped scope
- Slices 5, 6, 7, 8, 10, 11, 12 remain HOLD pending confirmed canonical contracts and complete source wiring. Existing partial UI/services are not counted as full slice completion.
- Runtime T1/T2/T4/T5 not run in this tool execution. No deploy, DB mutation, provider activation, payment, refund or payout. Paystack remains disabled.


## BATCH1D-PAGE-FOLLOW-PROPOSAL — Review-only contract specification
- **Status:** PROPOSAL COMMITTED; NOT APPLIED.
- **File:** `docs/proposals/canonical_pages_and_follows.sql`.
- **Commit:** `22a7709721d597843463f8b208ef325ff4faf1da`.
- **Scope:** Canonical Page/Organization identity; owner/admin/editor/member roles and revocation; user-to-creator/Page follow graph; proposed security-invoker catalogue view extensions for organizer and creator display identity.
- **Safety:** SQL statements are commented and explicitly non-executable pending live FK/view reconciliation, disposable-database tests and approval. No production DDL/DML or migration-history mutation occurred.
- **Batch 1D source disposition:** Slices 6, 7, 8, 10 and 12 were not changed and remain NOT SOURCE-COMPLETE. Slices 5 and 11 await approval and application of the identity/follow contract. No ADR-017 runtime evidence was generated.
- **Financial/provider boundary:** Paystack remains disabled; no simulated payment, refund, payout or provider activation.

## BATCH1D-GOVERNANCE — Control document synchronization
- `docs/governance/STATE.md`: `33af97e891c1e3732bcfcf4e36a5a3a037e90e12`.
- `docs/governance/QUEUE.md`: `31750181e4d5015c18e3a9aa5129f502984c96b5`.
- This ledger update is committed separately after the STATE and QUEUE updates; exact final main HEAD is to be read back after this commit.



## BATCH1E-SLICE10 — Live community authenticated action hardening

- **Status:** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE.
- **File:** `src/services/screeningCommunity.ts`.
- **Commit:** `484d7e6b8a267dcd6486e010a84c3b9bc014f508`.
- **Changes:** Chat posting verifies the current authenticated Supabase user and ensures the supplied user ID matches; anonymous posting and auth verification failures receive explicit messages. Poll voting checks authentication before invoking the canonical `cast_screening_poll_vote` RPC and returns a safe closed/access-changed failure. Moderation requires a verified user and reports denied/failed moderation without exposing raw backend details.
- **Limit:** No live authenticated/anonymous/denied runtime tests, poll RPC execution, moderation role test, gift/contribution feed or totals behavior verification. No claim of full Slice 10 runtime acceptance.

## BATCH1E-OTHER-SLICES — Inspection-only disposition

- **Slice 6:** `src/routes/api/public/passes.ts` selects only non-secret entitlement fields and maps through `src/lib/api-schemas/passes.ts`; public response omits raw ticket/watch codes. `src/pages/MyTickets.tsx` preserves a distinct secure VOD watch-code CTA. No redundant source edit. Await exact-head API/UI security tests.
- **Slice 7:** `src/pages/BuyTicket.tsx` already reports when no external payment method is enabled, supports retryable catalogue/payment-method loads, and waits for provider-confirmed status before presenting purchased passes. Seat-hold expiry/retry and verified guest-order/refund idempotency UI recovery remain incomplete.
- **Slice 8:** `expo/app/(tabs)/passes.tsx` already labels all five pass states and has loading, sign-in, empty, failure/retry and pull-to-refresh states. No redundant edit. Exact web/native parity and device evidence remain open.
- **Slice 12:** No Membership/Subscription UI consumer of `subscription_plans` and `subscriptions` was located in the current source-tree inspection. No route or billing lifecycle was invented.
- **Safety:** No DB DDL/DML, migration/history mutation, deployment, provider activation, payment, refund or payout. Paystack remains disabled. No local T1/T2 or authenticated ADR-017 runtime evidence generated.



## BATCH2 — Direct source execution ledger

### Slice 7 — Checkout guard (partial)
- `src/pages/BuyTicket.tsx`: `ceee7c837a1d7056b62143ae02eca2df58780341`, followed by lock-placement correction `5e623c38da3aaa561d66ba8f991f6c62b2d260c1`.
- In-flight duplicate-submit lock is established only after input validation and reset in `finally`; disabled external-provider state explicitly says no payment or pass was issued.
- **Not complete:** seat-hold expiry/retry and complete guest-order/refund recovery were not implemented in this page. Keep Slice 7 IN PROGRESS.

### Slice 12 — Membership / Upgrade read-only consumer
- `src/pages/studio/StudioMembership.tsx`: `f653abd3781d5f84c090ae0a0a4c37c73d93ce79`.
- `src/routes/studio/membership.tsx`: `e6d982a5aceea8e84a4cdbddf9a8a560c136381b`.
- `src/components/studio/StudioSidebar.tsx`: `7577dd245c4e2a9e3c68402100ccdb6e396ac39b`.
- `src/routeTree.gen.ts`: `ee322ac2ad417f8bba2ba9362f6e4046131d1669`, completed route-union registration `3437e4791e7d4005f2b9a3fbaf44c824a023b0fd`.
- Read-only data uses verified existing `subscription_plans` and `subscriptions` columns/RLS. No user-scoped cancellation/renewal/purchase function exists in the inspected public function catalogue. UI explicitly states no request was submitted and checkout is unavailable. **SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE** for safe read-only consumer only.

### Screen 8 — Film / Series creation
- `src/pages/studio/StudioSubmit.tsx`: `b57d9d0a7bc78b9b46721e863f64b20038cf7570`.
- Poster upload accepts explicit image MIME types, caps size at 10 MB, uses UUID-based non-overwrite paths, sets content type and surfaces retryable errors. Existing rights declaration attestation, multipart quarantine and processing readiness checks retained. **SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE**.

### Screen 9 — Event creation / scheduling
- `src/components/studio/EventCommerceSettings.tsx`: `e18b3464e060af53fad2369cc4f2ca653b124b65`.
- Validates IANA timezone, future event time, sales open before close and event, and early-bird end before close/event. **SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE**.

### Screen 10 — Live broadcast setup
- `src/pages/studio/StudioLive.tsx`: `d94587db4bf495306bf1df5c1bf556564892f49d`.
- Revalidates authenticated creator identity, prevents provisioning against unverified/active lifecycle, validates the provider response and preserves the idempotency key. No hardcoded provider or credential. **SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE**.

### Screen 11 — Studio control room
- `src/pages/studio/StudioLive.tsx`: follow-up commit `8c73fd93526f0cc29fef7b24515ce4a92c214c5e`.
- Explicit disconnected recovery state; provider lifecycle polling and no-false-live semantics preserved. **SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE**.

### Screens 6 & 13 — Shared canonical Page/Organization binding
- `src/domains/creator-platform/contracts.ts`: `7df3e2a0f9b911a9d64d9012203f53c148ef0df6`, follow-up safe pending binding `117a7e2ad0d13294f7ed171f13b2ef91fccaf8ad`.
- `src/pages/studio/StudioOrganizationPage.tsx`: `5ef5b3e583f48aafb77e87a6f8743fef611ac88b`.
- `src/pages/studio/StudioDashboard.tsx`: `bc563604aa7c6795ceb916853578528492fddd2f`.
- One `CanonicalPageOrganization` projection and typed binding are shared; existing Studio account remains a legacy reference only. No Page schema or production DDL created. **SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE** for the typed adapter contract; actual Page backend remains pending.

### Screen 14 — Team & Permissions
- `src/pages/studio/StudioTeam.tsx`: `725b477361dd55b6359760291a2ceca26db7cf19`.
- Confirms role changes, member access revocation and invitation revocation; recognized canonical role labels are explicit while existing backend roles are preserved. **SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE**.

### Batch 2 safety and verification boundary
- All changed source files were fetched again from `main` for blob/read-back confirmation.
- Supabase inspection was read-only: subscription columns, enum states, user/plan RLS and absence of subscription-named lifecycle RPCs were inspected. No DDL/DML or migration action.
- No local build/typecheck, device test, authenticated T1/T2 or ADR-017 runtime suite. No deployment, payment, refund, payout or provider activation. Paystack remains disabled.

## BATCH3 — Screen, payout, moderation and mobile reconciliation (2026-12-20)

### Screen 12 — Creator dashboard / analytics review
- **Files inspected:** `src/pages/studio/StudioDashboard.tsx` and `src/pages/admin/analytics/AnalyticsDashboard.tsx`.
- Existing creator dashboard reads creator-scoped content and the server `wallet_balance_by_currency` RPC; it has loading, empty, partial-error and retry states and preserves `pendingOrganizationPageBinding`. No hardcoded/mock KPI values were found. Admin analytics uses a validated response schema and loading/error/retry/empty states.
- **Disposition:** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE based on existing source; no redundant edit.

### Screen 15 — Earnings and wallet
- **File:** `src/pages/studio/StudioEarnings.tsx`; commit `00f8e0a72d4d1ff6f12840d9026eeb18b1760477`.
- Clarifies that server-side request handling must re-evaluate payout eligibility, fees, reserves, country and provider readiness. Requested/approved is not paid; only verified provider settlement can confirm payment. Existing readouts use the wallet balance RPC and immutable-ledger-oriented backend surface, not a client sum of transactions.
- **Disposition:** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE for UI safeguards. Do not infer provider activation or payout execution.

### Screen 16 — Admin Mission Control / God Mode
- **File:** `src/pages/admin/Godmode.tsx`; commit `af0905e3818294eac18ff249150f26b2cf977ec0`.
- Adds explicit confirmations before privileged wallet adjustment, platform setting mutation, event lifecycle action, impersonation-link creation and banner deletion. Existing protected admin route retained.
- **Disposition:** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE for confirmation UX only. Edge Function session/role revalidation, audit records and fail-closed behavior require T2/PG/runtime proof.

### Screen 17 — Verification and moderation
- **File:** `src/components/admin/CreatorVerificationPanel.tsx`; commit `8e384b6e26c5817905cb0b173115a5264c249ec6`.
- Adds confirmation before rejection, suspension and appeal resolution. Existing required decision reason and server Edge Function request remain.
- **Disposition:** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE for confirmation UX only. Identity/business verification and Trust/Paid/Merit badge state transitions are not certified.

### Admin payout controls
- **File:** `src/pages/admin/Payouts.tsx`; commit `faceb9ff08bbe7e35ff5af94df3dea120156ad35`.
- Adds explicit confirmation before approve/reject withdrawal and Studio application status changes. UI continues to state approval is not payment confirmation.
- **Disposition:** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE.

### Mobile client and OTA record
- **File:** `docs/governance/ADR-023-MOBILE-CLIENT-AND-OTA-RECONCILIATION.md`; commit `ca6cdec2cf48941f00af57fd7cfa017d066aa585`.
- Inspected `expo/app.json`: no OTA updates or runtimeVersion policy. `expo/eas.json` does not exist. No endpoint, secret, project ID, channel or vendor configuration was fabricated.
- Flutter remains preserved; ADR records it as a supported-client codebase during coexistence while API/identity parity remains unverified. No Flutter source file was modified or deleted.
- **Disposition:** OTA PROPOSAL-DEPENDENT / NOT CONFIGURED; Flutter coexistence documented, parity NOT VERIFIED.

### Slice 7 seat-selection follow-through
- Recursive source-tree inspection found no dedicated seat-selection / `reserve_screening_seat` UI component path. Existing checkout remains `src/pages/BuyTicket.tsx`; archived SQL artifact `supabase/migrations_legacy_archive/20261216020000_canonical_live_chat_polls_and_seat_reservations.sql` is not proof of current UI wiring.
- **Disposition:** IN PROGRESS. Hold-expiry/retry recovery remains a source gap.

### Verification and safety boundary
- Each changed source file was committed independently to `main`. No local build/typecheck, device run, T1/T2, PG behavioral suite, authenticated runtime or T3–T5 evidence was produced. All source edits remain SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE.
- No production DB mutation, migration application/history edit, deployment, payment, refund, payout, provider activation or Flutter deletion. Paystack remains disabled/non-live.

## ADR-017 CERTIFICATION CLOSEOUT — BATCHES 1–3 (2026-12-20)

**Certified implementation HEAD:** `4704ce2c0fa72dad6d9120f4a3c4f5d0131e7ce1`  
**Branch:** `main`  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Supabase project:** `dxijsbbdtwtbwdaajiyn` (PostgreSQL 17.6)  
**Founder verification attestation:** 19/19 ADR-017 checks passed, including static/build, Batch 1 viewer/live-room, Batch 2 creator/studio/org, Batch 3 wallet/admin/mobile, and read-only PostgreSQL/governance checks.

### Certification decision

All implemented slices in Batches 1–3 are recorded **ADR-017 PASSED / CERTIFIED** for the tested scope at the exact HEAD above. This entry records the founder's reported independent verification results; it is not a claim that this assistant independently reran the suite. The 17-screen disposition and Obi 22-step journey trace are maintained in `STATE.md`.

### Certified evidence groups (founder-reported)

- **Static/build:** lint, typecheck and production build clean at the certified HEAD, including the StudioMembership route and generated route tree.
- **Batch 1 — Viewer/live room:** anonymous 401; required/revoked/expired/inactive pass denials 403; fail-closed 503; Cinema facets/empty/clear-all/error/retry; LiveWatch denial and stale-session behavior; community auth, author identity and moderation guards; public pass safe-field omission and five-state Web/Expo parity.
- **Batch 2 — Creator/Studio/Organization:** checkout duplicate-submit and disabled-provider no-pass guards; read-only membership RLS states; media poster validation/retry/processing gates; event timezone and chronology guards; live provisioning/session/response/stream-key/encoder-disconnect safeguards; shared `CanonicalPageOrganization` binding without fabricated org data; team permission confirmation/cancel gates.
- **Batch 3 — Wallet/admin/mobile:** server-authoritative `wallet_balance_by_currency`; approval is not settlement; God Mode privileged-action confirmation and denied non-admin/stale-session attempts; verification reject/suspend/appeal reason and confirmation; withdrawal confirmation gates; ADR-023 mobile/OTA policy review.
- **Database/governance:** read-only PostgreSQL verification reported for `user_ticket_entitlements.security_invoker=true`, grants and wallet ledger RLS. `docs/proposals/canonical_pages_and_follows.sql` was reviewed only and remains unapplied.

### Explicit post-certification follow-ups (not certified as live/complete)

1. `payments/paystack` live activation: remains `enabled: false`, `live: false`; explicit founder approval required.
2. `docs/proposals/canonical_pages_and_follows.sql`: remains proposal-only; production migration execution requires explicit approval.
3. Dedicated seat-hold expiry/retry UX: remains open against `reserve_screening_seat` / `src/pages/BuyTicket.tsx`.
4. DeGame-controlled Expo OTA configuration (`expo/app.json` + `expo/eas.json`) and complete Flutter/Expo physical-device parity sign-off: remain open under ADR-023. Preserve all 207 Flutter files.

### Safety / change boundary

No unapproved production database mutation, DDL/DML, migration application, payment, refund, payout, provider activation or deployment occurred in this closeout. Paystack remains disabled/non-live. No Flutter files were deleted. Certification does not authorize any of the four follow-up actions.


## BATCH 4 — POST-CERTIFICATION CLOSEOUT (2026-12-20)

**Baseline:** `fdce2dd7e37d7149225fc12a97ec7729d7447237`  
**Execution branch:** `main`  
**Rule:** one file per commit; governance files updated once at the end.  
**Database:** Supabase project `dxijsbbdtwtbwdaajiyn`, PostgreSQL 17.6. Read-only SELECT inspection only.

### Canonical Page / Organization and Follow Graph migration

- **File:** `supabase/migrations/20261220010000_canonical_pages_and_follow_graph.sql`
- **Final commit:** `2725f95b29ea164a14e1113ae6596607518bcbc6`
- **Status:** MIGRATION-COMMITTED / AWAITING-APPLY-APPROVAL.
- Schema reconciliation covered `profiles`, `studio_accounts`, `studio_members`, `studio_memberships`, `studio_invitations`, `content`, `screenings`, `screening_seat_reservations`, the public catalogue view definitions, relevant policies, view options and grants.
- The existing Studio membership/invitation structures were not altered and no legacy role rows were copied. The canonical Page optionally binds a unique existing `studio_account_id`; a trigger validates the Studio owner matches `pages.owner_user_id`.
- Migration adds Pages, active/revocable Page membership roles, active-owner protection, user/creator/Page follows, RLS, and non-duplicating catalogue joins. Existing catalogue fields/predicates are retained; public creator/organizer identifiers and Page display fields are appended. View security-invoker/barrier options and public SELECT grants are retained.
- No production or staging DDL/DML was executed. The migration has not been applied. Disposable DB replay, RLS role-matrix tests, catalogue compatibility tests, and migration-history reconciliation remain mandatory before approval.

### Expo OTA source configuration

| File | Commit | Result |
| --- | --- | --- |
| `expo/app.json` | `94de04832d268b8e2173f545f9d915753105cea2` | `appVersion` runtime policy; OTA disabled by default |
| `expo/app.config.ts` | `4c928179670422b2ed46f7c87711ee0763321269` | OTA opt-in requires `DEGAME_OTA_ENABLED=true` and injected `DEGAME_UPDATES_URL` |
| `expo/ota-config.md` | `e6c99f0edb68d346fc746bffb894f9cba63ef0bc` | Documents transport, signing, promotion and rollback gates |
| `docs/governance/ADR-023-MOBILE-CLIENT-AND-OTA-RECONCILIATION.md` | `bb31002a203c7403e7886cecd892ca0c57069fb0` | Reconciles ADR with source configuration |

No provider/project ID, endpoint, channel, credential or signing secret is hardcoded. `expo/eas.json` remains unbound intentionally. No OTA update was published; Flutter files were not changed or deleted; device parity remains unverified.

### Seat-hold implementation disposition

- **Target:** `src/pages/BuyTicket.tsx`
- **Status:** BLOCKED / NOT IMPLEMENTED.
- Read-only inspection verified `reserve_screening_seat(p_screening_id,p_seat_id,p_screening_ticket_id,p_ticket_id,p_guest_payment_order_id,p_live_payment_order_id,p_hold_minutes)`; it requires an authenticated caller and one valid ticket/order reference and returns the reservation ID, status and hold expiry.
- Current checkout has no seat-selection UI. `process-live-payment` creates a pending `live_payment_orders` row but does not return its ID. No release-hold RPC was found. The inspected `screening_seats` table has no public/authenticated read policy. A real release-and-retry action cannot be implemented safely in the requested UI file without a server-side inventory/order/release contract.
- No fake reservation state, client-authoritative expiry, fabricated RPC or payment transition was added. Existing duplicate-submission and disabled-provider guards were left intact.

### Batch 4 commit inventory

- Migration initial file: `e720f227f4bb2f09fe95d4ee2775bfdec74edf97`
- Migration schema-binding refinement: `3b897021044dfd17f10b23f7a77bca9a247f3281`
- Migration final security refinement: `2725f95b29ea164a14e1113ae6596607518bcbc6`
- `expo/app.json`: `94de04832d268b8e2173f545f9d915753105cea2`
- `expo/app.config.ts`: `4c928179670422b2ed46f7c87711ee0763321269`
- `expo/ota-config.md`: `e6c99f0edb68d346fc746bffb894f9cba63ef0bc`
- ADR-023: `bb31002a203c7403e7886cecd892ca0c57069fb0`

### Safety and verification boundary

No production DDL/DML, migration application/history repair, deployment, payment, refund, payout, Paystack activation, GitHub Actions workflow dispatch or Flutter file change occurred. No local build, typecheck, device run, or staging replay was executed. Batch 4 source commits are not runtime certification. Paystack remains disabled/non-live.


## BATCH 5 — SEAT-HOLD RECOVERY SOURCE CLOSEOUT (2026-12-20)

**Locked starting HEAD:** `2c0c77245189c3dc68aeb1f5e38e2bd25af600aa`  
**Branch:** `main`  
**Execution discipline:** one file per commit; STATE, QUEUE and LEDGER updated once each at the end.  
**Supabase:** `dxijsbbdtwtbwdaajiyn`, PostgreSQL 17.6 — read-only inspection only.

### 1. Seat inventory, release and payment/hold integrity migration

**File:** `supabase/migrations/20261220020000_seat_hold_read_and_release.sql`  
**Final file commit:** `71ac3361f225381876f11ee4c81ff889af02bba9`  
**Status:** MIGRATION-COMMITTED / AWAITING-APPLY-APPROVAL.

Migration commit sequence:
- Initial file: `9962f6d6d943a3a48e7ba7992b1124d38b81231b`
- Payment completion guard: `8e1e86ea23410f0b1693a9d691f8f7a4dce6fac8`
- SQL source correction: `07497b634d1196b7cb2cdb66761df24840cb60cf`
- Final helper/view/guard hardening: `71ac3361f225381876f11ee4c81ff889af02bba9`

Read-only schema reconciliation verified:
- `screening_seats`: `id`, `screening_id`, `section`, `row_label`, `seat_label`, `position_x`, `position_y`, `price_tier`, `is_enabled`, `created_at`.
- `screening_seat_reservations`: reservation, screening/seat, ticket/order references, `user_id`, `status`, `hold_expires_at`, timestamps. Status check permits `held`, `confirmed`, `released`, `expired`, `cancelled`.
- Existing `reserve_screening_seat` exact arguments: `p_screening_id uuid, p_seat_id uuid, p_screening_ticket_id uuid, p_ticket_id uuid, p_guest_payment_order_id uuid, p_live_payment_order_id uuid, p_hold_minutes integer`. The live-order branch verifies pending order, screening and authenticated owner and returns `reservation_id`, `status`, `hold_expires_at`.
- Existing read policy was not absent for authenticated users: `screening_seats_read_authenticated` had unrestricted `USING (true)`. There was no anon SELECT grant/policy. The migration replaces the broad policy with public published/unlisted non-invite screening scope and adds anon/authenticated SELECT for safe seat layout metadata.
- `public_screening_seats` is `security_invoker=true`, `security_barrier=true`; exposes seat layout and availability only. It does not expose reservation owner, ticket or payment-order identifiers.
- `release_screening_seat_hold(uuid)` requires authenticated ownership and only changes `held` or `expired` reservations to `released`.
- A service-role-only `live_payment_orders` transition trigger locks any attached reservation when an order changes pending→paid, confirms a still-held/unexpired reservation transactionally, and blocks fulfillment if the hold was expired/released. Orders without seat holds keep the existing flow.
- SQL is transaction-wrapped and idempotent with rollback instructions. **Not applied** to staging or production.

### 2. Pending order ID response

**File:** `supabase/functions/process-live-payment/index.ts`  
**Commit:** `85d2d3e996aee515c47d708499bd9ec778bd9456`  
**Status:** SOURCE-COMPLETE / AWAITING-DEPLOYMENT-AND-RUNTIME-EVIDENCE.

The external provider path now inserts the pending order with `.select("id").single()` and returns `order_id` alongside the existing checkout URL, reference and safe response fields. Order insertion failure remains fail-closed. Personal Wallet paid flow is unchanged; no fake payment success or Paystack activation was introduced.

### 3. BuyTicket seat selection and recovery

**File:** `src/pages/BuyTicket.tsx`  
**Commit sequence:**
- Inventory/reservation state, server expiry timer, RPC helpers and checkout order binding: `e69b46a1eb0ea3454da48ca6cb5dc97257713c3a`
- Seat picker and accessible hold/retry presentation: `d618fa56652954b7a4a33918524bbe470022046c`
- Prevent duplicate checkout while a hold is active: `255e5ca2f60299f85a354c7d751e5a071115370c`

**Status:** SOURCE-COMPLETE / AWAITING-MIGRATION-APPLY-AND-RUNTIME-EVIDENCE.

- Loads and validates `public_screening_seats`; offers optional seat selection to signed-in users for live screenings.
- Creates a real pending external checkout order, then calls existing `reserve_screening_seat` with the returned `order_id`; it does not open provider checkout until the server confirms the hold.
- Countdown uses server-returned `hold_expires_at`, with an explicit expired state and accessible status text.
- `Release & Retry Seat Hold` invokes the new owner-authorized release RPC and requests a fresh hold against the still-pending order.
- Guest checkout remains seatless because the verified reservation RPC requires `auth.uid()` and a user-owned pending order. Personal Wallet clears seat selection because that flow does not create a pending external order. Existing duplicate-submission lock and provider-disabled guard remain intact.
- Source comments and UI unavailable-state copy identify migration `20261220020000_seat_hold_read_and_release.sql` as a runtime prerequisite.

### Batch 5 source commit inventory

| File | Commit SHA |
| --- | --- |
| `supabase/migrations/20261220020000_seat_hold_read_and_release.sql` (final) | `71ac3361f225381876f11ee4c81ff889af02bba9` |
| `supabase/functions/process-live-payment/index.ts` | `85d2d3e996aee515c47d708499bd9ec778bd9456` |
| `src/pages/BuyTicket.tsx` — hold/order wiring | `e69b46a1eb0ea3454da48ca6cb5dc97257713c3a` |
| `src/pages/BuyTicket.tsx` — picker/presentation | `d618fa56652954b7a4a33918524bbe470022046c` |
| `src/pages/BuyTicket.tsx` — checkout lock | `255e5ca2f60299f85a354c7d751e5a071115370c` |

### Activation and evidence boundary

- Both canonical Pages migration `20261220010000_canonical_pages_and_follows.sql` and Batch 5 seat-hold migration `20261220020000_seat_hold_read_and_release.sql` remain unapplied.
- Updated `process-live-payment` Edge Function remains undeployed.
- No staging project reference was supplied; no staging apply/dry-run was run. No production DDL/DML or migration-history mutation was run.
- No local build/typecheck, disposable DB replay, RLS role matrix, payment simulation, authenticated runtime test or device test was run. Do not mark Batch 5 as runtime-certified.
- Paystack remains `enabled: false`, `live: false`. No payment/refund/payout, provider activation, deployment, GitHub Actions workflow dispatch or Flutter file modification/deletion occurred.

### Governance closeout commits

- `docs/governance/STATE.md`: `3ee9879a6d9dc6de50aa9df670aeec8b7171c9d6`
- `docs/governance/QUEUE.md`: `b5d1ca05f756d6fcbec6b5c9fbdacf411b149f61`
- `docs/governance/LEDGER.md`: this entry's commit; final Batch 5 `main` HEAD is the resulting LEDGER commit SHA.

Remaining queue is limited to migration apply approval plus staging Edge Function deployment/runtime validation, Paystack activation approval, and physical OTA/Flutter parity sign-off. This source closeout does not authorize production migration application or deployment.


## BATCH 6 — UNIFIED PAYMENT PROVIDER FABRIC SOURCE CLOSEOUT (2026-12-20)

**Locked baseline:** `55cc2ee6f887dbc5be30c29b36dca41ff3c591a8`  
**Source HEAD before governance sync:** `42d9890264e2fb4aa4ee86ec3674650f3f52e00e`  
**Execution branch:** `main`; one source file per commit; governance files updated once each at closeout.  
**Database:** Supabase project `dxijsbbdtwtbwdaajiyn`, PostgreSQL 17.6. Read-only inspection only.

### Architecture and implementation

- Reused the existing `service_provider_bindings` registry, Vault-backed test/live credentials and webhook-secret references, secret versioning, `admin-provider-control`, and shared checkout/verification/refund protocol helpers. No second `payment_providers` table or plaintext secret store was created.
- New migration `supabase/migrations/20261220030000_payment_provider_fabric.sql` extends the canonical binding table with display/routing metadata, creates a narrow public catalog (no credentials, Vault refs, internal URLs or provider secrets), a `security_invoker=true` public view, synchronization trigger, audited admin routing RPC, and disabled-by-default Paystack, Stripe, Flutterwave and generic Mobile Money bindings.
- New adapter contract covers checkout initialization, webhook verification/normalization, transaction verification, idempotent refund initiation and health checks. The runtime registry resolves Vault-backed config and deterministically sorts default provider before priority fallback while enforcing enabled/healthy/mode/currency/region eligibility.
- Four modular adapter bindings use the existing provider protocol helpers. Mobile Money uses the generic adapter and only admin-supplied HTTPS base URL/relative endpoints; no MTN/Airtel/M-Pesa endpoint is hardcoded.
- `process-live-payment` now uses the runtime registry/adapter map and preserves the Batch 5 pending `order_id` contract. Existing domain checkout surfaces (ticket, wallet top-up, contribution) continue to use the same Vault runtime configuration and shared protocol helpers; no provider-specific browser SDK was introduced.
- `list-payment-methods` reads the narrow public catalog and intersects it with healthy Vault-backed runtime rows. `BuyTicket.tsx` filters the methods by currency and region; the no-provider state is explicit.
- Existing `payment-webhook` and `process-refund` remain the canonical webhook/refund domain handlers; no parallel endpoint was created. `supabase/config.toml` disables gateway JWT verification for `payment-webhook` so the handler can authenticate external webhook requests with provider signatures.
- Existing Admin → Payment Providers page and `ProviderRegistryPanel` provide write-only password inputs, secret rotation through the Vault control plane, provider health tests and live-mode confirmation. Routing currencies/regions/default can be configured through provider settings and the admin routing RPC.

### Source commit inventory

| File / change | Final commit SHA |
| --- | --- |
| `supabase/migrations/20261220030000_payment_provider_fabric.sql` | `945a957cab102f721f214194b590471a92070f34` |
| `supabase/functions/_shared/payments/provider-fabric.ts` | `d5d1a7343dcc829886fbb7f2a424ea523f2c7464` |
| `supabase/functions/_shared/payments/registry.ts` | `43d591c3f6c96a72037c15e2ccef0072450eeca3` |
| `supabase/functions/_shared/payments/adapter-factory.ts` | `42d9890264e2fb4aa4ee86ec3674650f3f52e00e` |
| `supabase/functions/_shared/payments/paystack.ts` | `5afffb5cb1841ae8bde400214cad883dddd33911` |
| `supabase/functions/_shared/payments/stripe.ts` | `6e4bd0ec97b8b6780978bf461fcbd6d109d5e244` |
| `supabase/functions/_shared/payments/flutterwave.ts` | `12cdbd932855f0eac098f6bb999de6ff794927b1` |
| `supabase/functions/_shared/payments/mobile_money.ts` | `a9667d069c208d29a89af2f53d66e595bfc1c47a` |
| `supabase/functions/process-live-payment/index.ts` | `69e703db5277dfff021c36150dd62f9eccb26ba8` |
| `supabase/functions/list-payment-methods/index.ts` | `2e95a7b769f8c04c58138e76d8b4b52c6d6d2984` |
| `src/pages/BuyTicket.tsx` | `494e32640b5b44aa254388e31258c3f25b1d2683` |
| `src/components/admin/ProviderRegistryPanel.tsx` | `d9399c64e43046f3945bb5038544836fdf2e6a02` |
| `supabase/config.toml` | `77037094df649f2cf5b900daf98bccbac2b2b890` |

### Governance sync

- `docs/governance/STATE.md`: `c349c31247755f8f29cddf32aa37d8c32b959fbd`
- `docs/governance/QUEUE.md`: `639e35f7ebb83fcb1ecca4a20c0a465cc72540cd`
- `docs/governance/LEDGER.md`: this closeout commit; because it is the final governance commit, its commit SHA is the resulting `main` HEAD.

### Staging rollout sequence (not executed)

Approved staging project only; do not substitute production `dxijsbbdtwtbwdaajiyn`.

```bash
export STAGING_PROJECT_REF="<approved-staging-project-ref>"
supabase link --project-ref "$STAGING_PROJECT_REF"
supabase migration list --linked
supabase db push --dry-run
# Review must show only the three approved migrations, in order:
# 20261220010000_canonical_pages_and_follows.sql
# 20261220020000_seat_hold_read_and_release.sql
# 20261220030000_payment_provider_fabric.sql
# Stop if any unrelated migration appears. Apply only after explicit founder approval:
supabase db push
supabase functions deploy process-live-payment --project-ref "$STAGING_PROJECT_REF"
supabase functions deploy list-payment-methods --project-ref "$STAGING_PROJECT_REF"
supabase functions deploy payment-webhook --project-ref "$STAGING_PROJECT_REF"
```

No staging project reference was supplied and none of these commands were run. All three migrations remain committed/unapplied; Edge Functions remain undeployed.

### Verification / safety disposition

- Read-only inspection confirmed the existing Vault-backed provider binding and secret-management control plane. No live secrets were entered, read back to the browser, or placed in source.
- The new migration has not been applied or replayed. No local build/typecheck, Deno test, authenticated admin UI test, provider health check, checkout, webhook, refund, staging or device test was run. Source read-back is not runtime certification.
- Paystack, Stripe, Flutterwave and Mobile Money are disabled by default in the new migration. Existing legacy Paystack/Stripe/Flutterwave configuration rows were observed disabled. No provider was enabled and no fake successful payment path was added.
- No production DDL/DML, migration-history edit, migration application, Edge Function deployment, payment, refund, payout, secret rotation, provider activation, GitHub Actions workflow dispatch or Flutter file change occurred.
- Paystack remains `enabled: false`, `live: false`. Production project `dxijsbbdtwtbwdaajiyn` remains untouched.
- The existing canonical Page and seat-hold migrations remain ahead of Batch 6 in the required staging sequence. Physical iOS/Android OTA and Flutter parity remain separate open work.



## BATCH 7 — UNIVERSAL DEGAME VENDOR & PROVIDER FABRIC (2026-12-20)

**Locked source baseline:** `8736b6438b14e511e4e80bd890ffa6315eda45bc`  
**Source HEAD before governance sync:** `539c62c803a20fb2227eaa5ce30dfeb1dd868c77`  
**Execution:** direct to `main`, one file per commit. Governance files updated once each at closeout.  
**Database:** existing Supabase production project remains read-only; no migration or production configuration change.

### Reconciliation

The repository already had a universal provider control plane: `service_provider_bindings`, Vault-backed test/live secret references and version history, `admin-provider-control`, a broad capability enum, and Admin `ProviderRegistryPanel`. Batch 7 extends this canonical system. It does not create another registry or a second secret store.

### Source commit inventory

| Deliverable | File | Commit SHA |
| --- | --- | --- |
| Universal capability contract, adapter interface, deterministic router and public-safe projection | `supabase/functions/_shared/service-provider-fabric.ts` | `db5a210f9f7c5630af99ba28f5714d9f6f4da7ee` |
| Router eligibility/fallback/adapter-binding tests | `supabase/functions/_shared/service-provider-fabric.test.ts` | `d51d066ceee4ed4f441c6b2a07e4428e939ae4f5` |
| Mode-specific webhook secret enforcement for providers declaring `webhook_required` | `supabase/functions/admin-provider-control/index.ts` | `594d5e144ee3657e670a1a70eb870b5bce74341d` |
| Universal capability Admin UX, live-mode confirmation and detach confirmation | `src/components/admin/ProviderRegistryPanel.tsx` | `558ae1b8fe61488feb9a4dfec2037a0347305960` |
| Architecture and capability inventory | `docs/architecture/DEGAME_UNIVERSAL_PROVIDER_FABRIC.md` | `539c62c803a20fb2227eaa5ce30dfeb1dd868c77` |

### Capability coverage

The common control plane enumerates 19 capability families: payments, identity, bank verification, video delivery, live streaming, email, FX rates, object storage, CDN, DRM, SMS, push, geolocation, analytics, AI text, AI moderation, AI embeddings, DNS resolution and domain SSL.

Source inspection confirmed existing specialized runtime integrations for payments, identity, bank verification, email, AI inference, S3-compatible storage, media/live streaming, DNS and SSL. This is not equivalent to complete certification for each capability. FX, CDN, DRM, SMS, push, geolocation and analytics remain outstanding dedicated adapter/runtime work. Video delivery and every capability require an exact contract-to-runtime audit.

### Router behavior

The shared router:
- filters by exact capability, enabled state, test/live mode, credential/base URL and healthy state by default;
- optionally enforces currency and region from provider settings;
- sorts explicit default first, then ascending priority, then provider key;
- only routes when an exact capability/provider adapter is registered;
- has no generic success fallback for an unregistered adapter.

The Admin panel continues to use Vault-backed write-only secrets and server-side health checks. Newly created bindings default disabled/test. Live mode requires an explicit confirmation; the backend requires a successful health probe, mode-specific credential and webhook secret when the capability declares it mandatory.

### Governance sync

- `docs/governance/STATE.md`: `b08978f265ac3c310b390a1296f7227c6f56f612`
- `docs/governance/QUEUE.md`: `165cac19f409f62a786e40209f43bd66c1f48ab5`
- `docs/governance/LEDGER.md`: this final governance commit; its SHA is the resulting `main` HEAD.

### Verification and safety

- All five changed/added files were committed to `main`; no local typecheck, build or Deno test was executed. The Deno test source is committed, not test-passed.
- No staging project was supplied, so no staging replay, provider sandbox call or staging deployment occurred.
- No production DDL/DML, migration apply, Edge Function deployment, provider enablement, secret rotation, external vendor transaction, or GitHub Actions workflow dispatch occurred.
- No provider credentials were supplied or changed. Existing live provider states were not modified.
- No vendor/provider should be treated as ready merely because it appears in the Admin registry. Each capability needs its own sandbox operation, webhook/idempotency and failure-path evidence before certification.
- No previous ADR-017 certification is reopened by this source foundation.




## BATCH 8B — PROVIDER ADAPTER SOURCE LEDGER (2026-12-20)

**Starting baseline:** `f5b96a27a8f4b8cdc0c88e6490bcbf65b0a005b2`.
**All commits direct to main; one file per commit.**

| Deliverable | Commit |
| --- | --- |
| `providers/runtime.ts` | `0c7d05be73dd3046e5d0c2a491e745357d7ab104` |
| `providers/fx.ts` (final) | `0e77a20537de412cc3a14f90837de7552561cb4a` |
| `providers/cdn.ts` | `e37a12ca38eb32eee41e818e901b4681328a07b1` |
| `providers/drm.ts` | `a34624b478e566c4951335b8683445d6b2f2427d` |
| `providers/sms.ts` | `ad2608cc2b66427cc7919b51233d1a7b97ce8102` |
| `providers/push.ts` | `af9bf8b8f23fe207fa0dfe09dafbe318530a03da` |
| `providers/geolocation.ts` | `654ae5dde68eebfbb355e89169b3f96faa1e3912` |
| `providers/analytics.ts` | `d13b1f4ecc05343db147cb20dab593b091c2df62` |
| `payment-webhook/index.ts` | `a8f1c458e2d75952087dfb637256ab391fabbfbb` |
| `providers/adapters.test.ts` | `a4b3677716a352d849144957722c78560584f3d0` |
| Architecture doc | `288b3ce2dbe4a403d203249d2dfd43dbbb3fe9ae` |

The four payment adapters and `payments/registry.ts` were pre-existing and were reused, not rebuilt. `process-live-payment` was not changed and retains its Batch 5 `order_id` response contract. Payment webhook now consumes the same Vault-backed registry and preserves signature/transaction verification plus domain-owned completion RPCs.

**Verification:** test source committed, not executed. No build/typecheck, staging migration, deployment or provider smoke test was run. No production database mutation, secret entry, provider activation, payment/refund/payout, or workflow dispatch occurred.

**Required single staging rollout sequence (not executed):** review migration inventory and dry-run; apply `20261220010000_canonical_pages_and_follows.sql`, then `20261220020000_seat_hold_read_and_release.sql`, then `20261220030000_payment_provider_fabric.sql` only with approval; deploy `process-live-payment`, `payment-webhook`, `list-payment-methods` and other changed Edge Functions; run `deno test supabase/functions/_shared/service-provider-fabric.test.ts` and `deno test supabase/functions/_shared/providers/adapters.test.ts`; execute per-provider sandbox smoke tests and webhook/idempotency checks. Production project `dxijsbbdtwtbwdaajiyn` is not a staging target.


### Batch 8B architecture path correction
- Corrected playback source paths to the verified `get-playback-url`, `authorize-live-playback`, `media-ingest-control` and `media-ingest-worker` Edge Functions.
- Corrected S3-compatible storage path to the verified `supabase/functions/_shared/s3-compatible-storage-adapter.ts`.
- Architecture correction commit: `7c82d53459f3637dc0c1867478a2c6710febca3a`.
- Final main HEAD is this LEDGER closeout commit.


## BATCH 9B — MIGRATION, ADAPTER CALLER AND RUNTIME WIRING RECONCILIATION (2026-12-20)

**Locked baseline:** `2181fb05a18477da8d1dbc55166659b29433428f`  
**Execution branch:** `main`; direct commits; one file per commit.  
**Supabase:** `dxijsbbdtwtbwdaajiyn`; read-only SQL inspection only.

### Deliverable commits

| Deliverable | File | Commit SHA |
|---|---|---|
| Migration reconciliation | `docs/governance/MIGRATION_RECONCILIATION_20261220.md` | `1f424f52ce45b356e517f9eaa0789d85a9c15ef9` |
| Seven-adapter caller audit | `docs/architecture/PROVIDER_ADAPTER_WIRING_AUDIT_20261220.md` | `4556b80aa8a0c2626d719e6962be37a0218e323f` |
| Viewer/Creator/Admin/Expo/Flutter runtime matrix | `docs/architecture/RUNTIME_WIRING_MATRIX.md` | `f93d1e3d9a7d2b62936bcb3e8a492347a7f982b6` |
| State sync | `docs/governance/STATE.md` | `f57ec2c22b668dbd12c91249c5ed4907ea5d3bd5` |
| Queue sync | `docs/governance/QUEUE.md` | `df172ff0a5be489e003c51ba67ab0b5e876fae85` |
| Ledger closeout | `docs/governance/LEDGER.md` | This final Batch 9B governance commit; verify main ref for final HEAD. |

### Migration ledger classification summary

| Classification | Count |
|---|---:|
| `APPLIED-IN-LEDGER` | 7 |
| `ALREADY-IN-LIVE-SCHEMA` | 4 |
| `PARTIAL-DRIFT` | 6 |
| `GENUINELY-NEW` | 1 |
| **Total** | **18** |

Per-file classification and evidence qualifications are in the migration reconciliation report. Several classifications are based on object presence only; exact function-body, column, constraint, trigger, policy and ACL equivalence was not fully established.

### Seven adapter audit result

| Adapter | Source file | Direct caller found | Outcome |
|---|---|---|---|
| FX | `providers/fx.ts` | No; legacy `convert-currency` is separate | `UNWIRED-NO-CALLER` |
| CDN | `providers/cdn.ts` | No | `UNWIRED-NO-CALLER` |
| DRM | `providers/drm.ts` | No | `UNWIRED-NO-CALLER` |
| SMS | `providers/sms.ts` | No | `UNWIRED-NO-CALLER` |
| Push | `providers/push.ts` | No | `UNWIRED-NO-CALLER` |
| Geolocation | `providers/geolocation.ts` | No | `UNWIRED-NO-CALLER` |
| Analytics | `providers/analytics.ts` | No | `UNWIRED-NO-CALLER` |

Adapter source commit inventory (as recorded in Batch 8B):
- Shared runtime: `0c7d05be73dd3046e5d0c2a491e745357d7ab104`
- FX final: `0e77a20537de412cc3a14f90837de7552561cb4a`
- CDN: `e37a12ca38eb32eee41e818e901b4681328a07b1`
- DRM: `a34624b478e566c4951335b8683445d6b2f2427d`
- SMS: `ad2608cc2b66427cc7919b51233d1a7b97ce8102`
- Push: `af9bf8b8f23fe207fa0dfe09dafbe318530a03da`
- Geolocation: `654ae5dde68eebfbb355e89169b3f96faa1e3912`
- Analytics: `d13b1f4ecc05343db147cb20dab593b091c2df62`
- Payment webhook: `a8f1c458e2d75952087dfb637256ab391fabbfbb`
- Adapter tests source: `a4b3677716a352d849144957722c78560584f3d0`

### Safety and verification

- No production DDL/DML, migration application, migration-history repair/reset, Edge Function deployment, provider activation, credential/secret modification, payment/refund/payout, or device operation occurred.
- No staging project reference was supplied; no staging replay, provider sandbox test, Deno test, build/typecheck, or native device verification was executed.
- This batch is a source/catalog documentation closeout, not runtime certification.
- **Staging / production release disposition: NO-GO** pending approved staging migration diff/replay, security and payment tests, real adapter caller implementation, provider sandbox evidence, and native OTA/deep-link/device verification.


## BATCH 10 — CLOSEOUT RECORD (2026-12-20)

**Baseline:** `161e60ef285f52074094c0f337c4f70c3b396c7d`.  
**Commits:** partial-drift report `5c62b95e703d49faf5f62133ef215942732ea5eb`; FX adapter caller `fdf8a2e96107292765a061148a10ebc1a2e321da`. Governance sync commits are recorded in the Batch 10 closeout table in this file after their successful creation.  
**Read-back:** both source deliverables were fetched from `main` after commit and their contents confirmed.

The partial-drift report intentionally leaves the complete `20261220103000` grants/function-body diff and wallet-refund body comparison open. FX source now routes through `getFxQuote` and the Vault-backed runtime-config RPC, preserves the cache and currency policy, and contains no hardcoded/fabricated fallback rate. Status is SOURCE-COMPLETE / AWAITING-DEPLOYMENT-AND-RUNTIME-EVIDENCE.

No production database mutation, migration apply, deployment, provider/secret change, payment/refund/payout or workflow dispatch occurred. Paystack remains activation-gated.


### Batch 10 exact commit inventory and read-back

| File | Commit SHA |
|---|---|
| `docs/governance/PARTIAL_DRIFT_DIFF_20261220.md` | `5c62b95e703d49faf5f62133ef215942732ea5eb` |
| `supabase/functions/convert-currency/index.ts` | `fdf8a2e96107292765a061148a10ebc1a2e321da` |
| `docs/governance/STATE.md` | `b2f3092af0f33f391b64d3443a5283254bf93067` |
| `docs/governance/QUEUE.md` | `d840905e8d8a0a4e53801bd27c82fdead69d87c3` |
| `docs/governance/LEDGER.md` | `67f5cd004f89803736f19ab91124e5d971795007` (initial Batch 10 ledger sync) |

The five deliverables were fetched from `main` after their commits. The ledger closeout entry is amended by this follow-up ledger-only commit to record the complete exact SHA inventory; its commit becomes the final Batch 10 `main` HEAD. No production mutation occurred.


## BATCH 11 — APPROVED LIVE MIGRATION RECONCILIATION / BACKEND WIRING (2026-12-20)

### Baseline and authorization

- Repository: `Mr-Right-Concept-Com/degametv`, branch `main`.
- Live Supabase project: `dxijsbbdtwtbwdaajiyn`.
- Explicit user approval covered production schema reconciliation, outstanding incremental migrations, backend wiring and deployment.
- Production provider activation, secret rotation, live payment/refund/payout and external delivery were not authorized or performed.

### Migration result

- Repository contains 26 migration files: one baseline snapshot plus 25 incremental migrations.
- All 25 incremental migrations are present in the live migration ledger at their exact repository versions.
- Baseline snapshot `20261217135129_production_schema_baseline.sql` was intentionally not replayed.
- Pages/follow graph, seat-hold, provider fabric, platform branding capabilities, test-environment control plane, payment sandbox/refund, privilege, wallet, playback, service-role normalization, public RLS helper, media capability, and push migrations were applied.
- Pages schema and policy/trigger inventory verified.
- The two platform control-plane migrations' nine function bodies matched source after whitespace normalization.
- A duplicate generated Pages migration ledger row was removed; unrelated legacy duplicate/blank-name rows outside the reconciliation range were preserved.

### Important source commits

| Change | Commit |
|---|---|
| FX adapter wired into currency conversion | `fdf8a2e96107292765a061148a10ebc1a2e321da` |
| Pages rollback and owner-membership correction | `b49ea1079e0e00b277c8dc7bdca7c4bf0f41a3f8` |
| Media pipeline capability registry | `42e961e671127536b86ad25ddd907f6869fbfbef` |
| Media provider control validation | `7d0d6bfe129613ff8f44183910d3679dbe078e82` |
| CDN/DRM playback caller | `9ce52f2dd94b7cea8a3129eabe9ac05e6643fc2c` |
| Push device registry and outbox | `0c4325311d7a537fff10298ba05eed047f7a3a3a` |
| Native push registration Edge Function | `58b53dd3f3b96fffbb2ce67bc18b88ef9f315bb1` |
| Native push registration mount | `e2c436c4a9981e6bb6b47614ab21ae58f5a6c7f6` |
| Idempotent push delivery worker | `92c98858d691cbbe2ea341dc5c3fdbbef2d7312b` |
| Push worker cron schedule | `aa0b0868a08b1602005cf2a26159791d64ffe81d` |
| Explicit push payload producers | `afb715acc2c3fbaf291c7b391e1a4ab343bffbec` |
| Migration replay made manual-only | `5d00677091fc63fa3fe013b1d48875a3d9951122` |

### Live Edge Function deployment evidence

| Function | Version | Result |
|---|---:|---|
| `convert-currency` | 467 | Deployed |
| `get-playback-url` | 478 | Deployed |
| `admin-provider-control` | 427 | Deployed |
| `register-push-device` | 4 | Deployed |
| `dispatch-push-notifications` | 1 | Deployed |

57 Edge Functions are active. The push dispatcher cron is active at one-minute cadence; inspected recent executions succeeded with an empty queue.

### Provider and CI boundary

- FX, email, payments, media storage/scanner/transcoder, CDN/DRM, push, SMS, geolocation and external analytics have no enabled live operational binding.
- Provider configuration remains fail-closed. Existing Vault references were preserved/archived as appropriate; no new credential was invented or enabled.
- Push registration and delivery infrastructure exists, but no device token or push provider is registered.
- SMS, geolocation and external analytics remain blocked pending verified identity/consent and privacy contracts.
- A previous full Deno type-check identified playback-expiry and optional environment typing issues. Source fixes were committed; a full rerun was not performed.
- The migration replay workflow now runs only by explicit `workflow_dispatch`, preventing every direct-main commit from starting a costly full replay.
- No staging project, physical native-device test, provider sandbox checkout, email/SMS/push delivery, or full E2E runtime certification was performed.

**Recorded parent HEAD before this ledger update:** `cda7d959960762c4ae6a8eceeea76cafd3cd31ae`.
**Current release disposition:** incremental database migrations reconciled; provider and native runtime certification remains open.


## BATCH 12 — PROVIDER SANDBOX PREPARATION (2026-12-20)

### Source commits

| Change | Commit |
|---|---|
| Sandbox test action refuses live credentials | `6e1f8677236a344545fa0b9a05a7c322017f5b6b` |
| Provider health probe tests | `5d5b42b51e39f31827f3fbe940f6ed9ff3760a0f` |
| Manual release gate includes provider test suites | `ba47dcefa292a6e15af0a563d2ef9d3cc5b170af` |
| Paystack SHA-512 webhook signature fix | `67cc74fb7ea80d4464a27830bb447f54ef5bc0e0` |
| Payment adapter contract tests | `1691a073dcc97f3af68a0a11ff948006fbc5c7b8` |
| Payment test suite included in manual release gate | `541a83c759546ab5a6421d0321db1df4fa8edd88` |
| Configurable provider health response matcher | `bc5e6dd3cd5fc7f745d26b7a3eb2dca12fbdb1b9` |
| Provider control passes health response contract | `284ff7e97d96213b55ccdea9c54e5640372ef0d6` |
| Provider health matcher tests | `be709e2620870cf46a1aacad577a5f2720a905e6` |
| Type-safe provider health settings | `4a3e9cd53ab36f574a1728615f29e22dfb240b97` |
| Payment adapter factory shares health matcher | `cee148c26d028d9fb4414a94f9120ea075fd364b` |
| Provider admin JWT verification config | `0532b576d48841c086ee70e4813ae4e865b76ce8` |
| Flutterwave verify-by-reference query test | `7d41633542c999278e99c0a1cecd63c5e351470b` |
| Provider sandbox certification report | `eff747300ee4a0c6323ce58334e0ca1608a2f5e1` |
| Batch 12 STATE update | `33f66633917f25461d62e332c49c68d7c45df947` |
| Batch 12 QUEUE update | `e32a7d8dd91feef885c059faaca9e48362ea5791` |

### Live database provider configuration

Four existing provider bindings received non-secret test endpoint/response-contract configuration: Paystack, Stripe, Flutterwave and Resend. Flutterwave verification was corrected to the documented `verify_by_reference` route with `tx_ref` query mapping. All bindings remain disabled and test-mode.

The test Vault credentials were used only in four read-only GET health probes:
- Paystack: 401 invalid key.
- Stripe: 401.
- Flutterwave: 401 invalid authorization key.
- Resend: 400 invalid API key.

The four bindings are recorded unhealthy. The generic Mobile Money binding has no test credential reference or endpoint and remains unconfigured. No Vault secret was read into tool output or modified.

### Live Edge Function deployments

| Function | Version | Result |
|---|---:|---|
| `admin-provider-control` | 435 | Deployed |
| `payment-webhook` | 469 | Deployed |
| `payment-status` | 462 | Deployed |
| `process-live-payment` | 431 | Deployed |

### Test and runtime boundary

- New Deno suites cover provider health URL/response contracts, Paystack/Stripe/Flutterwave webhook signature verification, payment checkout/verification/refund mapping, and existing fail-closed provider adapters.
- The suites are included in the manual migration replay/release workflow, but that workflow was not dispatched. No claim of passing Deno tests or full type-check is made.
- No checkout, payment, refund, email, SMS, push, media processing, or provider sandbox transaction was executed; the four credential health probes were read-only.
- No provider was activated. No live secret or test secret was changed.
- Existing vendor changes are runtime-configurable without a frontend rebuild; genuinely new protocols still require a server adapter and one backend deployment.

**Recorded provider disposition:** SOURCE/CONFIGURATION HARDENED; current test credentials rejected; Mobile Money unconfigured; provider operational certification remains blocked.


### Batch 12 follow-up source/configuration and governance commits

| Change | Commit |
|---|---|
| Health matcher wired into provider control | `284ff7e97d96213b55ccdea9c54e5640372ef0d6` |
| Provider health matcher test | `be709e2620870cf46a1aacad577a5f2720a905e6` |
| Provider settings type narrowing | `4a3e9cd53ab36f574a1728615f29e22dfb240b97` |
| Payment adapter factory uses configured health matcher | `cee148c26d028d9fb4414a94f9120ea075fd364b` |
| Supabase provider-admin JWT verification config | `0532b576d48841c086ee70e4813ae4e865b76ce8` |
| Flutterwave verification-by-reference contract test | `7d41633542c999278e99c0a1cecd63c5e351470b` |
| Provider certification report final evidence update | `3d40574fcf1e1bb17948e78b671af7b177a14d73` |
| STATE provider/JWT follow-up | `87e2c4ca6fc98910523dd14c5860ee2f7df0be07` |
| Provider audit evidence update | `f02ecf172dc2aca8332bf10b9d6bff8b4719dcec` |
| Runtime wiring matrix provider readiness | `d95c75ec7841f9783d94ca41480f0af421aeadf0` |
| QUEUE provider certification follow-up | `e32a7d8dd91feef885c059faaca9e48362ea5791` |
| Earlier Batch 12 LEDGER follow-up | `35236c0aee015bae2e030066ab8be26bad9b9b93` |

The deployed provider admin function was re-read from Supabase after deployment: v435, ACTIVE, `verify_jwt=true`, with the sandbox-only credential guard and configurable health matcher present in deployed source. Payment webhook v469, payment status v462 and process-live-payment v431 were also re-read; deployed source includes the Paystack SHA-512 correction and the shared payment health matcher where applicable.

The provider health and payment adapter Deno suites remain committed but unexecuted because the manual release workflow was not dispatched. Current test credentials remain rejected, and all bindings remain disabled.


### Batch 12 final capability-count correction

The canonical provider fabric declares 22 capability families. The live registry currently has bindings only for Payments and Email (five provider rows total); therefore **20 capability families have no binding**. This corrects the earlier interim count.

| Final governance correction | Commit |
|---|---|
| STATE corrected to 20 unbound capability families | `4b507e4198d5f613fd34cf4c07d7dc77076bf443` |
| Runtime matrix corrected to 20 unbound capability families | `9ac5be5a973e3444ec8ab437d59153ef176717d3` |

Final read-back confirmed the provider certification report, provider adapter audit, runtime wiring matrix, STATE, QUEUE, LEDGER and Supabase function config from `main`. The deployed provider Admin remains ACTIVE v435 with JWT verification enabled.


## 2026-12-21 — DEG-GOV-ADR-024: Continuous full-stack engineering DNA accepted

**Decision:** Founder explicitly directed that continuous full-stack engineering methodology become DeGame's core engineering DNA through launch. Accepted ADR-024 applies to every human/AI/automation contributor and every applicable feature slice. It requires coordinated vertical full-stack delivery, continuous frontend/API/backend/database/authorization/provider/client reconciliation, root-cause repair with bounded retries, responsive accessible Premiere Night UX, vendor-neutral adapter-first integration, exact migration/release safety and ADR-017 T1–T5 + PG evidence. The connected Lovable project is explicitly out of scope and untouched.

**Governance commits (one file per commit):**
- ADR-024 standalone decision: `9524bc2595d3e3ed24245f5086b6403c42d3761f`
- ADR register: `dbb1a1f247099a90e30a1aeba69761e31413ae83`
- Control Index: `3f4e27d8aad52281feb3e3e94b6b08e416300328`
- Agent instructions: `0af1194eea9b92619b5d2dec4870509d7f1b1c1e`
- Master execution prompt: `adb0b8e28bd4e0464aaf1c35fa8366cd2e5e9928`

**Verification:** Governance-only change. Exact-main read-back completed for all five changed files. T1 documentation read-back: PASS. T2 independent local/static checks: NOT RUN in this connector-only session. T3/PG: NOT APPLICABLE (no database contract or schema changed). T4/T5: NOT APPLICABLE to the ADR document change; implementation conformance is not yet tested. No workflow, deployment, migration, production setting, provider, credential or Lovable project was touched. No product feature is certified by this ADR.

**Disposition:** ADR-024 ACCEPTED; product implementation compliance remains UNVERIFIED until demonstrated slice by slice. Existing queue order, blockers and ADR-017/021/022/023 controls remain binding.


## 2026-12-21 — FINAL SOURCE CLOSEOUT: Creator Storefront + Governance Sync

**Closeout parent main HEAD:** `9c8ae1391bca22a2359341fd5920d3b95a5d3f5f`. This append-only ledger entry is committed as the final closeout commit; the resulting commit is the final `main` HEAD.

### One-file commits
| File | Commit |
|---|---|
| `src/routes/creator/$slug.tsx` | `5add7da0868f33fd069f54c80c437055d8c49150` |
| `src/routeTree.gen.ts` | `7fe63e68df7a26e863dbfd024a8302729e5868d3` |
| `docs/governance/STATE.md` | `f60255b1d82c00500c5082a3a77c3a74ad5a7346` |
| `docs/governance/QUEUE.md` | `9c8ae1391bca22a2359341fd5920d3b95a5d3f5f` |

Earlier source commits recorded in STATE: `media-provider-control` `d80ea73320d170b30aea8cb8f2bdf71babab0bff` and `05da87e8c38ab9850df8236d4ee09174e771b30b`; `Auth.tsx` `c477fcb32d1dcffa9c0f9853239e48865ebcfb4f`; `Start.tsx` `2cc474d298f119bb1f60ab9d871ad93e7626e4bc`; `CreatorOnboarding.tsx` `8821a44c4aa2bdd2ead45ecd1a1dff71d3ddd0de`.

### Payment fabric source already present
No duplicate implementation was created. The existing main-branch files are `supabase/migrations/20261220030000_payment_provider_fabric.sql`, `supabase/functions/_shared/payments/`, `supabase/functions/payment-webhook/index.ts`, and `src/pages/admin/PaymentGatewaySettings.tsx`.

### Disposition
Creator storefront source and route-tree registration are committed. The route uses the existing `CanonicalPageOrganization` contract and an honest pending/unavailable state; it does not fabricate creator/Page records. The final QUEUE contains only migration rollout, Edge Function deployment parity, real provider activation/readiness and Expo OTA/Flutter device parity gates. No production DB mutation, payment, provider activation, Edge Function deployment, workflow dispatch, build, typecheck or device test was performed in this closeout. Runtime certification remains open.


## 2026-12-21 — Obi 22-step execution activated; first community slice

### One-file commits on main
| File | Commit | Disposition |
|---|---|---|
| `src/components/video/LiveReactions.tsx` | `1316b5ffd42b03b48a25238505c9e8981bef6927` | RLS-backed persistence now precedes realtime broadcast; accessible reaction controls |
| `docs/governance/STATE.md` | `a8bfe2e7d55b416800f58b7c997574d2c83a4e2b` | Records implementation and verification limits |
| `docs/governance/QUEUE.md` | `1355ffbb9680306efd6c11ef95d35ef0aaf8615b` | Replaced stale source-closeout-only queue with active 22-step Obi implementation map |

### Evidence and limits
- Exact-main source read-back completed for all three files.
- T1: PASS for source read-back.
- T2: NOT RUN. T3/PG: NOT RE-QUERIED for the reaction table policy in this slice. T4/T5: NOT TESTED.
- The community change is a narrow authorization-ordering hardening, not completion of chat, moderation, rate limiting, multi-guest or Obi step 4.
- Obi steps 1–22 remain a mixed set of existing foundations, partial source, blocked dependencies and unverified journeys. No step is promoted to VERIFIED by this entry.
- No production schema/data mutation, payment, provider activation, function deployment, workflow dispatch, customer communication or physical-device operation occurred.


## 2026-12-21 — Obi continuation source sweep and governance closeout

**Repository:** `Mr-Right-Concept-Com/degametv` · **Branch:** `main`  
**Governance closeout parent HEAD:** `114d128e7bea6a1de296c37e34198815f443d061`. This append-only LEDGER update is the final commit in this sweep; its resulting commit SHA is the final `main` HEAD.

### Source commits (one file per commit)
| File | Commit | Read-back |
|---|---|---|
| `src/services/screeningCommunity.ts` | `3c6058fd5a350e9ea1aa2a64676a60cf2f9dfd57` | PASS |
| `src/components/events/LiveCommunityPanel.tsx` | `ca55834efba4a8eda1c4a71fcf19b1c49e05affa` | PASS |
| `src/pages/studio/StudioEarnings.tsx` | `3d81856688699e90aed2d7459faaff7e94da0472` | PASS |
| `scripts/verify-obi-22-e2e.mjs` | `a268ef3cdbcf65a9d29afaaca831b5315b7d1c98` | PASS |
| `package.json` | `97b6966d6154ac9bc8dbd4bf91d31df9c9c466e5` | PASS |

### Governance commits
| File | Commit |
|---|---|
| `docs/governance/STATE.md` | `44065831a245f36d13d520bd6eead1536c1fe063` |
| `docs/governance/QUEUE.md` | `114d128e7bea6a1de296c37e34198815f443d061` |
| `docs/governance/LEDGER.md` | final commit SHA returned by this update; final `main` HEAD |

### Verification disposition
T1 exact-main read-back: PASS for every changed file. The deterministic source harness is committed but NOT RUN. T2 build/typecheck/Playwright: NOT RUN. T3/PG schema and RLS: NOT RUN. T4 API/webhook/idempotency, auth/RBAC, provider and failure/retry tests: NOT RUN. T5 physical iOS/Android: NOT RUN. The source harness performs source-presence assertions only and does not certify these runtime properties.

### Explicit external gates
1. Approved staging migration application and schema/RLS verification (no production DDL/DML or migration-history repair authorized).
2. Edge Function deployment parity and authenticated API/webhook replay tests.
3. Valid provider credentials and explicit activation approval; Paystack remains `enabled: false`, `live: false`.
4. Physical iOS/Android validation for authentication return, deep links, checkout, playback, push and OTA.
5. Execute local/staging build, typecheck, Playwright and `npm run verify:obi`; reconcile any failures before promoting source status.

**No VERIFIED-SOURCE claim:** Only the community reconnect/recovery source and financial provenance presentation changes are narrowly source-wired. Storefront live Page/follow adapter, unified gifts/tips/VOD/membership checkout, complete Studio authorization and rights/media lifecycle, canonical Page/team operations, server financial reconciliation, and native runtime continuity remain partial or externally blocked. No Obi step is certified end-to-end by this sweep.

No database changes, migration application, provider activation, payments/refunds/payouts, Edge Function deployment, workflow dispatch, Flutter edits or device operations were performed.

## OBI-2026-12-21 — Canonical Page, follow and viewer entitlement continuation

- **Live project read-only reconciliation:** `dxijsbbdtwtbwdaajiyn`, ACTIVE_HEALTHY, PostgreSQL 17.6.1. Migration ledger contains 301 records, latest `20261220157000`; canonical Page migration `20261220010000` is present. Do not reapply it.
- **Live Page schema:** `pages`, `page_members`, `follows` exist; RLS and expected policies are present. Live counts: 0 Pages, 0 memberships, 0 follows.
- **Viewer pass source:** `user_ticket_entitlements` is a `security_invoker=true` view over screening and live tickets. `src/routes/api/public/passes.ts` and `src/pages/UserDashboard.tsx` already consume it. The old screening-ticket-only blocker is closed at source level; authenticated acceptance remains open.
- **Source commits (each exact-main read-back):**
  - `src/routes/creator/$slug.tsx` — `25a8afd399bedf2a49b435628386ce1c122e7715`; canonical public Page read and RLS-backed follow/unfollow.
  - `src/components/studio/CanonicalPageManager.tsx` — `609100cfca46e7b300d6af492dd8b8fa3d5b1db4`; create/connect Page linked to existing Studio account.
  - `src/pages/studio/StudioOrganizationPage.tsx` — `9492811424bef0ca3b0a236e7e71662ab961eb04`; mount canonical Page manager in Organization workspace.
  - `src/components/studio/CanonicalPageManager.tsx` — `e095b1fc9c03dcafcb542df495c55e5dd1bd5c86`, `f08d1beafeeb39f0c7482b6e8ce0315e1e078eb6`, `f7f08cd6ff00eff46172ac438d46f3bb6e3ae611`; lookup recovery, Page metadata editing and retry UI.
  - `src/routes/creator/$slug.tsx` — `40b77332f6432590a3e83c5493f1d00e3de65342`; hide suspended Pages and retry follow-state lookup.
- **Forward migration source only:** `supabase/migrations/20261221100000_harden_page_and_entitlement_grants.sql` — `f4b255af5a1a1cb439b3f99a0e9fa704d369918e`, policy/security follow-up `c433a40d58cefcc5fd459079c4ed110680ab356b`. It revokes overbroad anon/authenticated grants, keeps only the intended client operations, separates anonymous public Page reads from authenticated member checks, and revokes anon execution of `has_active_page_role`. **NOT APPLIED** to production or staging.
- **Source gate:** `scripts/verify-obi-22-e2e.mjs` extended in `11563e1086889ae006c730c69a2d3566c7a6b7f2` and `009fb9fdbf40fd6ec355711b812dab927c4e7f31`; it now checks Page/follow wiring, canonical viewer entitlements, least-privilege migration and the 207-file Flutter baseline. It remains a source-presence gate and was NOT EXECUTED.
- **Supabase advisor:** no critical findings returned. Warnings include leaked-password protection disabled, multiple SECURITY DEFINER function notices, RLS initplan performance and GraphQL visibility. The Page-role helper warning is addressed in the unapplied forward migration; other warnings require individual contract review.
- **Verification:** exact-main T1 read-back PASS for each listed commit. T2 build/typecheck, T3 migration/pgTAP, T4 authenticated follow/Page/My Seats E2E, T5 native-device tests NOT RUN. No production database mutation, Edge Function deploy, provider activation, payment, payout, customer communication or device operation.
- **Disposition:** Steps 3, 5 and 18 have improved source implementation; none is E2E-certified. Overall Obi 22-step completion remains NOT VERIFIED.

## OBI-2026-12-21B — Public Page catalogue and ownership controls

- **Public Page catalogue:** `src/routes/creator/$slug.tsx` now reads canonical Page metadata, displays published titles from `public_content_catalog`, supports RLS-backed follow/unfollow, hides suspended Pages, and retries follow-state lookup. Commit `0f6d3a3727a6187a792dddd5611b04990955edbb`; subsequent harness assertion `987a289543a9125c3720822e272a7d3f2840f69c`.
- **Studio Page ownership boundary:** `CanonicalPageManager` create/connect actions now require the Studio account owner; existing Page metadata edits continue to rely on Page owner/admin RLS. Commits `f857423ca161841d838de9c9653d911153837d5b`, `e01796cf03e4369dda210f260ff761fc3a8891a0`, `ac0e43feed2b7b4f087f2aeb91b951e4c1a1652f`.
- **Governance read-back:** state update `0e1d700017530d5841fb45390589f098fc5dc648`; queue updates `969fa3a6d499e2a300c1f86edcd96109554e1bfd` and `7af97ca660262626289c8c03834398e402bb712e`.
- **Limits:** no published Page data currently exists in the live database (0 Page rows), so the new Page create/follow/catalogue flow has not been exercised with a real Page. No test accounts or production data were created. T2 build/typecheck and T4 authenticated browser E2E remain NOT RUN.
- **Disposition:** improves Obi steps 3 and 18 source coverage; does not certify either step or the complete 22-step journey.

## OBI-2026-12-21C — Guest live ticket verified-email continuation

- **File:** `src/pages/LiveGuestClaim.tsx`.
- **Implementation:** guest ticket claim now offers passwordless sign-in/account creation using the purchase email via Supabase Auth OTP; after email verification the existing `claim_live_guest_ticket` RPC resumes. The one-time claim token is removed from the URL, persisted across email callback tabs without adding it to the redirect URL, and cleared from browser storage after claim or invalid-token rejection. An already signed-in user can switch accounts if the claim email does not match.
- **Commits:** initial OTP flow `c797dc54fec3645700add03282caee6cd52c662f`; cross-tab token continuity `7112d6e8d4666917f575b43755513a31ad865e78`; source cleanup/read-back `84653cdf23bd4509678e6c7dbbf3538a44766781`.
- **Source gate:** `PASS_GUEST_LIVE_CLAIM_SOURCE` added in `e3ac45edf57194e5ab443ffc3d70d9fd6a3ad0a0`, formatting correction `f1fa44c8abb2ecd807dd61ddabc8cc6df0898924`.
- **Read-back:** exact-main T1 PASS for each commit.
- **Limits:** no Auth email was sent, no user/account was created, and no live claim RPC or playback session was executed. Supabase Auth email delivery, same-email verification, callback restoration, one-time claim and subsequent playback remain T4 runtime tests.
- **Disposition:** improves Obi steps 5 and 6 source continuity; not E2E-certified.

## OBI-2026-12-21D — Guest claim and public Page source cleanup

- **Public Page route:** repaired source formatting after adding the canonical catalogue query; commit `4aa5ba1e9dfffc8c910816c0b3b506318ade037a`. Follow-status retry and responsive catalogue layout added in `968aa597f67cd8a298bb93e8e84f7cab4e332d0d`.
- **Guest claim route:** explicit React form event type read back at `3921d62ec4438d25b2f30ae736ab38e8dd2dd514`. OTP callback storage and claim cleanup remain source-only until authenticated runtime acceptance.
- **T1:** exact-main file read-back PASS for all three changes.
- **T2/T4:** not run. Latest GitHub combined status for `main` reports Vercel `failure` with `build-rate-limit`; this is an infrastructure/build-capacity blocker, not evidence of an application compile failure. No Actions workflow run was found for the latest push.
- **Disposition:** source changes remain committed; do not dispatch additional CI workflows while the Vercel build-rate limit is active. Re-run the bounded verification gate when build capacity is available.


## DB-BRIDGE-001 — Canonical event bridge and deferred ledger integrity (2026-12-21)

- **Canonical source HEAD after migration filename reconciliation:** `726c4ac75d31cdacc16a7ab4b302d5e72b06e651`.
- **Root cause fixed:** `guard_published_event_splits()` in the canonical bridge migration ended with malformed `END $;` rather than `END; $fn$;`. This left the PL/pgSQL body unterminated; later `RAISE` and `DECLARE` parser errors were downstream symptoms, not evidence that PostgreSQL rejected PL/pgSQL or `CREATE CONSTRAINT TRIGGER`.
- **Migration files on main:** `supabase/migrations/20261221050815_bridge_canonical_events_and_double_entry_ledger.sql` and `supabase/migrations/20261221050820_deferred_balanced_ledger_constraint.sql`. They were renamed to match the exact versions recorded by Supabase `apply_migration`; superseded `060000`/`061000` filenames were removed.
- **Commits:** parser fix `f7d97e171347a8a1a0eeb64c3c4c00cae4699fc3`; migration filename alignment commits `c10bd6c88fc4772bec1535541cc9ba64f5ea663c`, `e6f066f2fbb5cb328aae945582f66365647fd135`, `c61fb72dec0c2ba9629e533edd37b3f9916696fb`, `726c4ac75d31cdacc16a7ab4b302d5e72b06e651`.
- **[SUPABASE-VERIFIED] Production migration application:** both migrations returned success; live migration ledger now records versions `20261221050815` and `20261221050820` with matching names.
- **[SUPABASE-VERIFIED] Schema read-back:** `events`, `ticket_tiers`, `event_split_rules`, `payment_intents`, `ledger_accounts`, `ledger_entries`, and `ledger_postings` all exist. `fn_settle_payment_intent_split(uuid,text)`, `assert_balanced_ledger_entry()`, and `reject_ledger_mutation()` all resolve. `trg_balanced_ledger_entry` is enabled, DEFERRABLE and INITIALLY DEFERRED; `trg_ledger_postings_immutable` is enabled.
- **[SUPABASE-VERIFIED] Least-privilege read-back:** all seven new tables have RLS enabled; service_role has required table privileges; anon and authenticated have no table privileges; no client policies were added. Settlement function execution is restricted to service_role.
- **[RUN/PG] Transactional smoke:** a generated draft event with 7,500/2,500 bps split and a settled synthetic payment intent of 10,001 NGN produced one ledger entry with three postings and equal 10,001 debit/credit totals. Transaction was rolled back; follow-up counts confirmed zero test rows persisted.
- **[RUN/PG] Integrity smoke:** an unbalanced posting set was rejected by the deferred constraint and an attempted posting update was rejected by the immutable trigger. Transaction was rolled back.
- **[T1] Exact-main source read-back:** both migration files fetched after commits; corrected PL/pgSQL terminator and deferred trigger definition present.
- **[NOT TESTED]** Local full migration replay, SQL lint, app build/typecheck, T4 API/authenticated journeys, T5 browser/device/runtime, webhook ordering, payment reconciliation, Studio UI, vendor swap/removal, and full regression suite. No Vercel deployment or workflow dispatch was triggered.
- **OPEN P0 ARCHITECTURE RECONCILIATION:** production already has `guest_payment_orders`, `live_payment_orders`, `payment_webhook_events`, `payment_reconciliation_jobs`, `wallet_ledger`, `personal_wallet_ledger`, and `event_settlement_holds`. The new `payment_intents` and double-entry tables are currently not wired to these canonical order/ledger flows. Do not enable settlement or create a second financial source of truth until source-level consumer mapping and an explicit wallet_ledger/hold/ledger bridge are implemented and verified. No payment, payout, wallet, ticket or customer rows were changed.
- **Disposition:** the parser blocker is FIXED at the database migration layer. This does not close the broader P0 payment reconciliation or production launch gate.


## DB-SEC-002 — Restrict internal ledger trigger RPC grants (2026-12-21)

- **Source migration:** `supabase/migrations/20261221051057_harden_ledger_trigger_function_grants.sql`; exact-main read-back SHA `7f3b4df2e31ecee7409948fd9a964147758da721`.
- **Commits:** migration creation `e171f0b56f770f34630adb1dc9d321ece120b362`; exact remote-version filename alignment `018fce45baa2eaa329f8d79daa6df996bd4e182d`, `513a3455ee11220641faa270344f14970fbe694e`.
- **[SUPABASE-VERIFIED]** Migration version `20261221051057` is recorded in the live migration ledger.
- **[SUPABASE-VERIFIED]** `assert_balanced_ledger_entry()`, `reject_ledger_mutation()` and `fn_settle_payment_intent_split()` are executable by service_role and not executable by anon or authenticated.
- **[RUN/PG]** Re-ran the 10,001 NGN split settlement smoke under `SET LOCAL ROLE service_role`; the settlement function and both ledger triggers completed successfully, with the transaction rolled back.
- **Disposition:** trigger-function grant exposure fixed and verified. Full payment-to-wallet reconciliation remains OPEN as DB-BRIDGE-002; no live payment/order/wallet rows were changed.

## 2026-12-21 — BUILD STANDARDS audit execution checkpoint

**Verdict: NOT PASS.** This checkpoint records one source correction and evidence-backed triage; it does not certify launch readiness. No payment, wallet, ticket, payout, provider, production schema, Edge Function deployment, Vercel deployment, or GitHub Actions workflow was changed or triggered in this pass.

### Triage register

| ID | Severity | Location | Root cause / violated standard | Evidence | Status / dependency |
|---|---|---|---|---|---|
| PAY-001 | BLOCKER | `supabase/functions/payment-reconciliation-worker/index.ts`; `complete_payment_reconciliation_job` | A provider-verified reconciliation job is marked completed without completing the matching canonical guest/live order, entitlement, hold, or wallet projection. This violates one financial source of truth, idempotency, users-never-stranded and end-to-end verification. | SOURCE + RUN/PG read-only function-definition inspection | OPEN. Depends on an order-source resolver and an atomic, idempotent bridge into existing order completion routines. |
| PAY-002 | MAJOR | `supabase/functions/payment-webhook/index.ts` | Three literal backslash-n sequences appeared between statements, producing malformed source separators. This violates real-code/build integrity. | SOURCE before/after; exact-main readback | SOURCE CORRECTED in commit `e692c78472710037fca4b8ddea4da89e77221e59`; T2 parse/typecheck and runtime regression remain NOT TESTED. |
| PAY-003 | BLOCKER | `payment_intents`, `ledger_entries`, `ledger_postings`; existing order and wallet routines | The new double-entry journal has no demonstrated transactional bridge to the existing payment orders, ticket fulfilment, settlement holds or wallet ledger. The live settlement routines still write the established `wallet_ledger` and `event_settlement_holds`; the new journal remains a separate schema. This violates the single-source-of-financial-truth rule. | SOURCE + RUN/PG read-only schema/function inspection; prior DB bridge synthetic test only covered isolated journal settlement | OPEN. No real order rows may be posted to the new journal until the bridge and reconciliation invariant are proven. |
| EVT-001 | MAJOR | `events`, `screenings`, `live_streams` | Canonical event schema has legacy-link columns but no live mapping was observed. No safe owner/lifecycle/backfill contract is proven. This violates reuse/no-duplicate-entity and UUID/tenant ownership standards. | RUN/PG read-only counts: 5 screenings, 0 live streams, 0 events, 0 payment intents, 0 journal entries; event legacy links 0 | OPEN. Requires deterministic one-to-one mapping and rollback proof before any backfill. |
| STUDIO-001 | MAJOR | Studio draft/publish UI, API and DB lifecycle | No complete six-step persisted Studio draft-to-approved-publish journey is evidenced by this audit. Existing identity, Page, approval and provider primitives must be reused. | SOURCE review; no browser/runtime evidence | OPEN. Depends on event mapping, canonical content ownership and approved lifecycle contract. |
| P1-ACCESS | MAJOR | ticket entitlements, VOD, playback | Existing ticket/entitlement paths are not yet proven across purchase, guest claim, expiry, refund, revocation and playback authorization. | Existing source inventory; no full E2E | OPEN; depends on payment bridge and event mapping. |
| P1-MEDIA | MAJOR | playback leases, CDN signing, DRM, watermark, simulcast | Shared concurrency/revocation and provider-neutral media delivery contracts are not proven end-to-end. | SOURCE inventory only | SPECIFIED FOR NEXT BUILD; depends on entitlement contract, provider registry/Vault and media ports. |
| P2-CLOSEOUT | MAJOR | reserves, payout batches, reversal, notifications | Existing holds/wallet history must remain authoritative; payout execution and NotifyPort delivery/retry must not create duplicate financial or reminder effects. | SOURCE inventory only | SPECIFIED FOR NEXT BUILD; depends on PAY-001/PAY-003 and separation-of-duties controls. |

### Verified source/database facts

- Existing `complete_guest_payment_order` locks the guest order, checks amount/currency and pending/paid state, completes the existing `screening_tickets` entitlement, creates/recovers `event_settlement_holds`, and inserts the creator sale into `wallet_ledger` idempotently.
- Existing `complete_live_payment_order` locks the live order, verifies amount/currency, creates or recovers the ticket, creates the hold and wallet-ledger sale, and marks the order paid.
- `payment-reconciliation-worker` claims leased jobs, calls the configured payment adapter, checks provider status/amount/currency, then calls `complete_payment_reconciliation_job`. That SQL function only updates the reconciliation job state and provider result; it does not invoke either existing order completion routine or settle a payment intent.
- `payment-webhook` is already the current path that calls `complete_guest_payment_order` / `complete_live_payment_order` after provider verification. The new journal is not wired into those calls.
- The live database contains the new journal tables and functions, but the observed counts for `payment_intents` and `ledger_entries` were both zero at the time of the read. No customer order, ticket, wallet, or payout rows were mutated in this pass.
- The canonical `events` table had zero rows, while `screenings` had five and `live_streams` had zero. The event legacy-link columns had no populated rows. Do not infer a mapping or backfill from this alone.

### Source correction PAY-002

- Replaced exactly three literal two-character `\\n` separators in `supabase/functions/payment-webhook/index.ts` with actual line breaks.
- Commit: `e692c78472710037fca4b8ddea4da89e77221e59`.
- T1 readback: blob SHA `e037335ef23ef8a867d15327c011614382098b99`; literal backslash-n count is zero and all three return paths are separated into valid source lines.
- No build, Deno check, TypeScript check, unit test, webhook simulation or deployment was run. PAY-002 remains NOT TESTED at T2/T4; it is not certified FIXED.

### Hard gates and no-change controls

- GitHub main head at audit start: `900eecf7707346849eae7caf3ff2590c50b7757b`; branch is unprotected and direct push permission exists. No branch or PR was created.
- Supabase project `dxijsbbdtwtbwdaajiyn` was queried read-only only. No migration or DDL was applied in this pass.
- No GitHub Actions workflow or Vercel build/deployment was dispatched. The existing post-quota deployment hold remains.
- No active provider credentials were retrieved or activated; no external payment was initiated.
- Local repository execution capability was not available through the connected GitHub/Supabase actions used in this pass. Therefore T2 local migration replay, Deno tests, lint, typecheck, build and full product suite are NOT TESTED. Do not use remote CI as a substitute for ADR-017 acceptance.

### Required human handoff before financial release

- Finance owner must approve the canonical accounting treatment for each existing payment source, refunds, chargebacks, FX, fees, reserves and historical corrections.
- Security owner must review the service-role reconciliation bridge, idempotency scope, lease expiry/replay and tenant isolation.
- Payment provider test credentials and isolated provider test mode are required for signed webhook/reconciliation E2E. Production provider activation is not authorized by this checkpoint.
- Do not route real payment orders through `payment_intents` or the new journal until the source-order bridge is implemented and zero-difference reconciliation passes.

### Fresh Supabase project issue inventory — 2026-12-21

**Evidence:** RUN/PG via Supabase project issue checks; all three check groups (security, performance, health) reported complete. This is a project-wide advisory inventory, not a proof that every finding is exploitable.

- SECURITY warning: 7 public SECURITY DEFINER functions are executable by anon, including `is_super_admin(uuid)`, event contribution feed/leaderboard/totals, seat availability, content support feed and release-domain resolution. Review function bodies, intended public contract, grants, input authorization and data exposure individually. Do not blanket-revoke without consumer/policy analysis.
- SECURITY warning: 60 SECURITY DEFINER functions are executable by authenticated users. The list includes admin configuration functions and user-scoped actions such as ticket claims, playback authorization, subscriptions and poll voting. Review each function for explicit admin/owner/tenant checks and least-privilege grants; authenticated EXECUTE is not by itself proof of an authorization bypass.
- SECURITY warning: leaked-password protection is disabled. This requires Auth configuration owner approval and a login/registration regression plan before changing the project setting.
- SECURITY warning: pg_net is installed in the public schema; inspect extension placement/dependencies before changing.
- SECURITY warning: GraphQL reports 25 anon-visible and 79 authenticated-visible objects. Cross-check intended public catalogue and authenticated APIs against RLS/grants; visibility in the GraphQL schema is not alone proof of row disclosure.
- PERFORMANCE warnings: 14 RLS policies re-evaluate auth/current_setting calls per row; 78 tables have multiple permissive policies; 84 foreign keys lack covering indexes; 109 indexes are reported unused. Prioritize query/policy plans and measured workload before changes; unused-index findings must not trigger automatic index deletion.
- INFO: 32 RLS-enabled tables have no policies, including new finance/journal tables. This is acceptable only if role grants and intended service-only access are verified; preserve service-role-only access for private finance tables.

**Disposition:** OPEN security/performance review queue. No advisor finding was silently waived or mutated in this pass. Human security review is required for the SECURITY DEFINER, GraphQL exposure and leaked-password items. Performance remediation must be evidence-led and must not weaken RLS or remove indexes solely because a low-traffic test has not used them.

## PAY-BRIDGE-002 — Reconciliation worker fulfils canonical source orders before job completion

**Date:** 2026-12-21  
**Status:** SOURCE IMPLEMENTED; deployed source parity observed; E2E NOT TESTED; accounting journal bridge OPEN.

- Worker source: `supabase/functions/payment-reconciliation-worker/index.ts`.
- Source commits: `358462e0deaa5aed337af6193f3a76d52d414a20`, `fcfea2f359f435d314fc7d4f4cffaccb59478add`, final worker commit `467f62549299280a47f9f31f1052e60c6d527056`.
- E2E regression spec: `tests/e2e/payment-reconciliation.spec.ts`, commit `4a0fcd1b09e1d72e7d9b265b91b2702a01c81608`.
- Worker now dispatches verified source references through existing completion contracts: guest screening order, live order, event contribution, or personal-wallet top-up. It completes the reconciliation job only after the source fulfilment call succeeds. Ticket integrity is checked before successful completion; guest claim emails are retried on delivery failure. Existing order/wallet/hold/ticket records remain authoritative.
- Reconciliation job completion is protected by worker ordering, but **there is not yet a database-level guard** preventing another privileged caller from marking a job completed without source fulfilment. Add that guard with a forward-only migration and regression tests before certifying P0.
- Live Supabase Edge Function `payment-reconciliation-worker` is ACTIVE version 10. RUN/HTTP readback compared deployed entrypoint content byte-for-byte with the exact `main` source blob `953b7bc9e63a144767745240a43f4989fd263ae9`: exact match. Edge deployment workflow run `50734563551` completed SUCCESS for the worker source change. This is deployment/source parity, not runtime payment E2E.
- E2E spec now asserts source order paid state, exactly one ticket or wallet credit/hold, then a second independent reconciliation job for the same provider transaction to check idempotency. Test requires an operator-provisioned isolated test-mode transaction and is deliberately skipped when those credentials/fixtures are absent. It has **NOT BEEN RUN**.
- RUN/PG read-only inventory: `payment_reconciliation_jobs=0`, `guest_payment_orders=0`, `live_payment_orders=0`, `event_contributions=0`, `wallet_topup_orders=0`, `payment_intents=0`, `ledger_entries=0`, `events=0`, `event_split_rules=0`, `live_streams=0`; `screenings=5`. No real job existed for safe end-to-end execution; no order, ticket, wallet or journal row was changed.
- Remaining P0: map source orders to one `payment_intents` row; connect event split rules and balanced journal projection; add database guard; build durable guest-email delivery lease/outbox (the current guest screening email claim uses `email_sent_at` and has a crash-recovery window); run test-mode duplicate/order/retry/lease drills; prove zero financial difference. Do not mark PAY-001/PAY-003 fixed yet.

### Verification run 50734573175 — failed before suites

- GitHub Actions full repository verification run `50734573175` ended FAILURE at local Supabase migration replay startup.
- Actual failure: `ERROR: relation "cron.job" does not exist (SQLSTATE 42P01)` while applying `20261220156000_schedule_push_notification_worker.sql`. The run never reached `npm run verify:all`; no lint, typecheck, build, Deno, Playwright, SQL lint or pgTAP result was produced.
- Production readback confirms `pg_cron` 1.6.4 in `pg_catalog`, `pg_net` 0.19.5 in `public`, and one active `degame-push-notification-dispatch` schedule. The local baseline did not recreate these extensions.
- Local-only fix: baseline now creates the same `pg_cron` and `pg_net` extensions before replay. This is a test-replay baseline correction, not a production migration or extension mutation.
- Full `verify-all` is changed to manual dispatch only to stop every main commit from launching the 90-minute suite. The threshold is unchanged; a release candidate still requires one explicit full run.

### Cost-control incident — repeated pushes

- Three worker-source commits each matched `.github/workflows/deploy-edge-functions.yml` and caused three automatic Edge Function deployment runs (`50734497573`, `50734552763`, `50734563551`); all reported SUCCESS. This happened because the connected repository's push trigger deploys changed Edge Function directories.
- The `Verify all` push workflow was also triggered repeatedly; two runs were cancelled by its concurrency group and the final run `50734573175` failed at local extension setup. This was an avoidable cost/CI-churn mistake during this execution. No manual workflow dispatch, Vercel build, payment or provider activation occurred.
- Future source changes should be bundled into one cohesive commit; full verification is now manual-only. No further workflow was dispatched in this pass.


## DEG-LIVE-P3 — HMAC attestation and first-party media source (2026-12-22)

- **Status:** PARTIALLY_COMPLETED; source implementation committed; runtime/production readiness NOT VERIFIED.
- **Starting HEAD:** `332a83e5c81f5d6d3f59b610aa14f5cc098718e`.
- **Scope:** server-side SFU HMAC attestation; contract tests; Pion WebRTC SFU source; ephemeral TURN REST credential adapter; release-gate documentation.
- **No production changes:** no Supabase SQL, data, Auth, secrets, deployments, Vercel settings or media infrastructure were mutated.

### Exact single-file commits on main
1. `ae9723d0c96d8a8f9a7320b686059e605f6c913a` — `supabase/functions/_shared/live-sfu-attestation.ts`
2. `13c130d8f08245ca4479429b79791bd42751303b` — `supabase/functions/_shared/live-sfu-attestation.test.ts`
3. `96119d86843edfc4a554ab6cab9eae7b16812b6a` — expiry test correction
4. `fc97caeff024bc4e3992aef0cfb9ba6e77c95351` — `supabase/functions/live-sfu-attestation/index.ts`
5. `7c083e8438f0adb055b981b69a1df0fa10bb3854` — `services/degame-sfu/go.mod`
6. `61fd9062b361348241011a7cc5d1338076488d7c` — `services/degame-sfu/main.go`
7. `65b28cd1cf376d1535937f37b7f66b8973239b1c` — cryptographic nonce correction
8. `d6e7e843fb1a2a58484b01a661c3bcac4ae50c93` — `services/degame-relay/go.mod`
9. `cc89d51482775854c6ec61d49c6ee09bfdc76e1d` — `services/degame-relay/main.go`
10. `a219d8a97db5b369623785109564a35d2d603dde` — `services/degame-relay/main_test.go`
11. `4c810d4ce81bc966f8023b48f1473d7219babf83` — `services/degame-sfu/main_test.go`
12. `e1771518a701eb8a7b4c6baca7dbb7f73b122e81` — verify HMAC before session lookup
13. `5ca4a08f1eec0a2ed568d376ea3eb37d27f853bc` — `package.json` test script
14. `5b184514bd56b37661ccf4fa159660c71bfec717` — SFU README
15. `8c0ffb7c4f0eea4e697afd9ce342098163c75437` — Relay README
16. `38668916705cf3a45080571ef2a8df6fb7189ccc` — SFU import correction
17. `7f31c20f2d7d88d2158e5eecd82d5bd5bba8ca8a` — deterministic signature test
18. `7b1de2904a10bc039a6231551f58f12acf49fdae` — `supabase/config.toml` HMAC endpoint config
19. `212c00f8c8545d199b3a3110eabdeca963fde56c` — SFU health bearer validation
20. `3620cba341eb12cf93eca1794fa2e19bfae5309b` — Relay API bearer validation
21. `e580b0af5674a87ac5bfd74111633999e2b2d244` — queue status
22. `9c49581d8aee3ee45244156d8c398a658095593f` — state status
23. `e097d4727019ed82cf674262366c77ef6e246b90` — state exact SHA correction

### Verification record
- **T1:** selected changed source and docs read back from GitHub. Exact final HEAD read-back is required after the final governance update.
- **HMAC contract harness:** 8/8 passed on Node v22.16.0 in an isolated temporary harness using the committed verifier/test logic. This is not a claim that the repository npm script ran.
- **Repository npm test:** NOT RUN; repository checkout/dependencies not mounted locally.
- **Go test/build:** NOT RUN; Go 1.23.2 exists, but no local repo worktree and outbound GitHub/module access is unavailable.
- **Docker:** NOT INSTALLED.
- **Chromium:** installed; WebRTC service/browser runtime not running, so media forwarding E2E NOT RUN.
- **Deno/Edge runtime:** NOT INSTALLED; function runtime NOT RUN.
- **P2 authenticated Studio lifecycle:** NOT TESTED; no approved isolated test identity/database available.
- **PG:** NOT APPLICABLE to source-only slice; production DB was not touched. Existing RPC/table permissions were read-only inspected in the prior P2 checkpoint; no new DB evidence was generated here.
- **T5:** BLOCKED — no runnable SFU/relay deployment or browser media session.

### Residual product boundary
The SFU is a publisher/subscriber SDP+RTP forwarding skeleton, not a certified production SFU: trickle ICE, late-subscriber renegotiation, reconnect, teardown, quota/rate controls, metrics, TLS/network hardening and real packet tests remain. Relay issues credentials but does not relay packets; a self-hosted TURN daemon and integration tests remain mandatory. Public LIVE remains NO-GO.


### DEG-LIVE-P3 verification addendum — 2026-12-22
- `services/degame-relay/main.go` blob `08263d4a183dfebe862c1781dc35c08b44fa6cc4`, `main_test.go` blob `0d68a6a52e8f5b4d5397dc13a51c0c45bef59b62`, and `go.mod` blob `30e19f3f553cece2a66fc79cac3c5613de980fcf` were reproduced locally; `git hash-object` matched all three GitHub blob hashes exactly. `go test ./...` PASS; `go build ./...` PASS on Go 1.23.2.
- HMAC suite logic: standalone Node v22.16.0 harness PASS 8/8. The committed package script was not executed in a repository checkout.
- SFU compile remains NOT RUN: Go is installed but Pion WebRTC v4.0.13 is not cached and outbound module download is unavailable.
- Docker absent; Chromium installed; Deno absent. No browser WebRTC, Edge Function or live service runtime tests.
- Additional commits after the initial sequence: `23675a0147afbf2b5eba079a869ad6817bc1e5b2` (SFU io import); `139f4535416e4b024888a2c2b8e0159a500fe7b9` (state verification addendum); `00a7ee5a27f45c67678a8b76aba95a84288a5576` (queue verification addendum); this ledger addendum is the current evidence update.
- **Latest prior source SHA:** `23675a0147afbf2b5eba079a869ad6817bc1e5b2`. Final HEAD will be read back after this governance commit.


### Final source/readiness addendum — 2026-12-22
- Additional source commits: `fbf0bd8741247e370cd8451a12ec44b67b87b940` (typed Supabase control-plane adapter without stale generated DB types); `5d86e9452564e27b0759b9b759f5c6af71f1f34c` (absolute 60s expiry bound); `1d2528f219bd8bcc344bbaa991d93b21bfc2e95c` (future-expiry regression case).
- Additional evidence/governance commits: `4023de489439702b497fd64a724215b6f06ac1c5` (NAV_MAP); `23675a0147afbf2b5eba079a869ad6817bc1e5b2` (SFU import fix); `139f4535416e4b024888a2c2b8e0159a500fe7b9` (STATE verification addendum); `00a7ee5a27f45c67678a8b76aba95a84288a5576` (QUEUE verification addendum); `e51415b7c741adb9687849da2c749ee36d878685` (LEDGER addendum); `eba6a996ea71a33eeed943773798a9e61c1d01a8` (STATE final attestation); `d6a6b18c54b3bb4d3ee9f6f1cd9db3d983f22970` (QUEUE final attestation).
- The final Node contract harness rerun after the absolute expiry check passed 8/8. The relay's exact source blobs passed local Go tests and build as recorded above.
- Final canonical `main` HEAD is the commit produced by this ledger update; all implementation files were read back at the then-current exact HEAD in the final T1 pass.

### DEG-PREVIEW-002 — Home banner readable in preview; clean npm install restored (2026-12-22)

- Base SHA: `93791f4827e3d975db496ac703387b62d7531be7`. Changed paths: `src/pages/Index.tsx`, `package.json`, `bun.lock`, `src/routeTree.gen.ts` (generated).
- Root cause: `BrandingProvider` sets `--primary-foreground` to black for contrast on the brand red; the home hero used `text-primary-foreground` for text on the dark page background (loader, countdown, empty state), so with no featured premiere the first screen rendered black-on-black. Fix: those six classes now use `text-foreground`.
- Clean install: `npm install` failed ERESOLVE (`@vite-pwa/tanstack@0.0.4` peerOptional `nitro@^3.0.0-0` vs pinned `nitro@3.0.261211-rc`). Fix: npm `overrides` maps that peer to the root `$nitro`; no `--force`/`--legacy-peer-deps`.
- [RUNTIME-LOCAL] Playwright at localhost:8080: home hero heading computed colour `rgb(245, 245, 245)`; `/auth` renders; wrong-credential sign-in reaches Supabase Auth (HTTP 400) and shows the rejection. [STATIC-VERIFIED] build log `build OK` (2026-12-22T07:04:48Z); `npm install --package-lock-only` and `npm ci --dry-run` exit 0; `bun install --frozen-lockfile --dry-run` exit 0.
- [UNVERIFIED] Successful sign-in with a real account (sandbox cannot mint sessions for the user-managed Supabase project; no test user created, per the no-auth-mutation mandate). Hosted preview host not inspected (behind Lovable login). No migration, database, `native/` or `services/` change.

### DEG-AUTH-001 — public Supabase email callback origin safety (2026-12-22)

- **Status:** PARTIALLY IMPLEMENTED; T2/T4/T5 BLOCKED/NOT TESTED.
- **Starting source HEAD:** `cd1b645565f9d6501cbb10f2a70760ddbc492892`.
- **Source commits on main (single-file commits):**
  - `b7472c97214044367fd27d89810a60694cf53bba` — added `src/lib/auth-redirect.ts`, requiring an explicit public callback origin on deployed hosts and allowing current-origin fallback only for localhost development.
  - `48df77159bac37dbc89f574eeda72d42331d699c` — added `tests/unit/auth-redirect.test.ts` for local fallback, explicit public origin, missing deployment configuration, invalid origin shape, HTTPS requirement and internal return destination.
  - `0a56dcf4ff57bdac471e9adfe9094f40d53002d8` — signup, resend verification and password-recovery links now use the shared callback URL builder.
  - `6575290b2fd58889f65a8fa1cba38fa3111fd6b8` — the auth hook's default signup redirect uses the same resolver.
- **T1 source read-back:** all four changed files were fetched from their exact commit refs; expected helper references and callback environment variable were present. Auth callback construction no longer infers a deployed callback URL from `window.location.origin`.
- **T2:** NOT RUN — this GitHub-connected session has no mounted repository checkout/dependency install/runtime in which to execute lint, typecheck, focused tests or build. No GitHub Actions workflow was dispatched; commits use `[skip ci]`.
- **T3/PG:** NOT APPLICABLE to this source-only slice. No database schema, migration, Auth settings, user record or production setting was changed.
- **T4:** NOT TESTED — committed Node/tsx unit tests have not been executed; no signup, verification, resend or recovery browser journey was run.
- **T5:** BLOCKED — no authorized running web runtime or public callback domain verification is available in this session.
- **Configuration dependency:** deployed environments must set `VITE_AUTH_CALLBACK_ORIGIN` to the externally reachable public DeGame web origin and allow that exact redirect in the existing Supabase Auth URL configuration. No environment or Supabase setting was changed here. Until configured and verified, deployed signup/resend/recovery intentionally fail with a configuration error instead of issuing an email link to an inferred deployment-preview origin.
- **Security boundary:** the supplied one-time verification token was not reused. No production Auth mutation, email resend, customer data mutation, deployment or domain change occurred.

## DEG-ELORAE-RECON-001 — Elorae clean-room extraction and DeGame live/global experience

- **Status:** PARTIALLY_IMPLEMENTED; T1 partial; T2 blocked; T3/PG read-only partial; T4 not tested; T5 blocked.
- **Source snapshot:** `Mr-Right-Concept-Com/elorae-livestream-ai@794968feed0d617edb8db8f5beaffd4bf6e1fccb` (253 tree entries). Capability map: `docs/architecture/ELORAE_CAPABILITY_RECONCILIATION.md`.
- **Changed source paths:** `src/pages/LiveDiscover.tsx`, `src/routes/live/index.tsx`, `src/components/layout/Navbar.tsx`, `src/pages/Index.tsx`, `src/pages/Cinema.tsx`, `src/pages/Producers.tsx`, `src/routes/__root.tsx`, `public/manifest.webmanifest`, `src/components/video/LiveReactions.tsx`, `src/pages/LiveWatch.tsx`.
- **Tracking paths:** `docs/architecture/ELORAE_CAPABILITY_RECONCILIATION.md`, `docs/governance/QUEUE.md`, `docs/governance/STATE.md`, `docs/governance/LEDGER.md`, `docs/governance/NAV_MAP.md`.
- **Implementation commits (direct main, single-file commits):** `7b384e287b2f2934ee29dff704f0bad2543966d1`, `05d0ba9a68a9207b6bb0541c88023a337b28d5ae`, `b8d58869614ed1a11730bdbd9cd807327db54f9e`, `05b83c84fefa9ad1908fa2b97c376d08f8d21afd`, `4eb0e1dfb4128bc021533389b1f7942952fdc2af`, `ddb481050b6e890dcb81f9627a67d899586b7d72` (temporary duplicate reaction component, subsequently removed), `2acdfcfbccaca868bc6e600bffe77f8cfdcc3a8a`, `56147064b234d428e328dda4f5784917428b58e2` (removed duplicate component), `e85360275d5bcd6dc559c2535b192b27ced3d565`, `0fde95f5af23fb0e5a5b548c591b4b44f8e7a24c`, `2e42facb7eba5ff1380f20b7bc2aab3e9ac5f5cc`, `69c2fcc9179ae64e8013504e9aed1e47e896fb26`, `4734b21d0a93d72792d6aeb7a81521ee717c09a7`, `d274e3ed9c5ff121504bf97b55824f0c277f0650`, `54c40a6763e79b6f3e6f1915e926dfb348039466`, `a7fec591c8979a79e7a88d36ecb7e48c84d4a381`, `ab4099845be7ad484be5cffc281c81c145bdc38b`, `4d3c46e80279dadab4e3d0c754e95b7514fb5a02`.
- **T1 source:** PARTIAL — GitHub API read-backs confirmed selected changed files after writes; complete final changed-path read-back and diff review still required.
- **T2 static:** BLOCKED — no local execution runtime. No typecheck, lint, tests, build, accessibility or dependency/security commands ran for this pass.
- **T3 / PG:** READ-ONLY PARTIAL — canonical Supabase `dxijsbbdtwtbwdaajiyn`, ACTIVE_HEALTHY. Read-only inspection confirmed `live_reactions` RLS enabled; authenticated SELECT/INSERT grants; INSERT policy requires `user_id = auth.uid()`; authenticated SELECT policy exists. The `supabase_realtime` publication contains none of the inspected live chat/poll/reaction tables. The public catalogue has 2 published live-type upcoming records and 8 film-type upcoming records. No DDL, migration, data or provider mutation.
- **T4:** NOT TESTED — no authenticated browser/API interaction or denied-path test executed.
- **T5:** BLOCKED — existing Vercel sandbox unavailable; no other authorized app runtime attached.
- **Outcome:** live discovery and existing reaction UI are source-integrated; chat/polls/seat reservation/Page/follow reuse canonical DeGame systems. KICK/Twitch OAuth, token refresh, destination webhooks, provider-confirmed simulcast, clips, full creator content parity and end-to-end engagement remain open. Elorae fake AI/media metrics and unverified payment/webhook patterns were excluded. Public LIVE remains NO-GO; Paystack remains disabled.

## DEG-CREATOR-DISCOVERY-001 — Canonical public creator directory

- **Status:** PARTIALLY_IMPLEMENTED; T1 source read-back completed; T2 blocked; T3/PG read-only partial; T4 not tested; T5 blocked.
- **Files:** `src/pages/CreatorDirectory.tsx`, `src/routes/creators/index.tsx`, `src/components/layout/Navbar.tsx`.
- **Commits:** `1a0c5c3c57a60cf5219306ec2c47755b80ca0cca`, `a77fbbb3d8dd9bdcc647530274077342bae38bb9`, `503972b884581e79751cd29f069f86c3e438c035`.
- **Source contract:** public Pages only (`visibility='public'`, `archived_at IS NULL`, not suspended); uses existing `pages` RLS and anon SELECT grant; links to canonical `/creator/$slug` storefronts. Search, loading/error/empty states and creator onboarding entry included. No duplicate creator identity, profile or follow graph.
- **PG read-back:** `pages` anon SELECT grant present; public visibility policy present; 2 public non-archived Page records. Read-only only.
- **T1:** GitHub exact-commit read-back of all three changed files succeeded.
- **T2/T4/T5:** NOT RUN/BLOCKED — no local static/build/test environment, authenticated browser or runtime.
- **Limit:** source implementation only; no production certification or claims about actual follow, content publishing or notification journeys.

## DEG-SEC-AUDIT-2026-12-24 — Supabase security/performance advisor review

- **Status:** READ-ONLY AUDIT RECORDED; remediation NOT APPLIED.
- **Artifact:** `docs/audits/2026-12-24-supabase-advisor-review.md`.
- **Security findings:** 28 RLS-enabled/no-policy INFO; 1 extension-in-public WARN; 27 anon and 89 authenticated GraphQL-visible objects; 7 anon and 70 authenticated SECURITY DEFINER functions; leaked-password protection disabled.
- **Performance findings:** 93 unindexed FKs; 14 RLS initplan warnings; 76 unused indexes; 90 multiple-permissive-policy warnings. Health advisor returned no lints.
- **Sample review:** all 7 anon SECURITY DEFINER functions and four authenticated admin/Page functions were inspected; sample bodies contain explicit visibility or caller/role checks. The full 70 authenticated function set and object-level grant/RLS review remain open.
- **Safety:** no SQL DDL, grants, policies, extension moves, Auth settings, data, credentials or provider changes. No broad policies were added to silence linter counts.
- **Release effect:** T3/PG remains PARTIAL; this review adds release gates. Public LIVE NO-GO and Paystack disabled.

## DEG-CREATOR-DISCOVERY-002 — Persistent creator storefront navigation

- **Status:** SOURCE_COMMITTED + GITHUB READ-BACK; T2/T4/T5 NOT VERIFIED.
- **File:** `src/routes/creator/$slug.tsx`.
- **Commits:** `e295ff935f5b22c2a92e3ac6935e20ec787f9acc`, `3b71269c602fdc9efe8f6b0acd9e9747cf174031`, `8883349362a3ce507760865898cfa2af04528d6e`.
- **Change:** Creator storefront now uses the persistent `MainLayout`; internal sign-in and published-content links use router SPA navigation. External mailto contact remains a normal link.
- **Read-back:** exact GitHub blob SHA `4ab8d8aced89ea4e78171f687b2d879a74432c2d`; internal `Link` elements and balanced closing tags confirmed. No local typecheck/build or browser runtime was available.

## DEG-CI-001 — GitHub-native source verification pipeline

- **Status:** WORKFLOW COMMITTED; EXECUTION NOT OBSERVED.
- **Files:** `.github/workflows/degame-source-verification.yml`, `scripts/tanstack-start-smoke.mjs`.
- **Commit:** `1e566d68c83583b97fe00c4ca27456635b8cb831`.
- **Pipeline:** `npm ci`, ESLint, TypeScript, live contract/P2/SFU-attestation/P4/stop tests, provider-fabric/webhook tests, production build and Cloudflare Worker SSR smoke. No deployment step. Uses dummy public Supabase values only; no service-role, production auth, provider, payment or Vault secrets.
- **Route smoke additions:** `/live`, `/creators`, `/creator/ssr-smoke`.
- **Execution evidence:** `fetch_commit_workflow_runs` returned no workflow runs for the commit at inspection time. Combined status returned only Vercel success, not CI test results.
- **Disposition:** T2 remains BLOCKED. Do not claim tests/build/SSR passed until a real Actions run is visible and all gates pass.


## DEG-FINALIZE-001 — Founder finalization scope and workflow budget control
- **Status:** CONTROL DOCUMENTED; implementation and release NOT VERIFIED.
- **Mandate:** docs/governance/FINALIZATION_MANDATE_2026-12-25.md.
- **Workflow trigger control:** .github/workflows/degame-source-verification.yml changed to manual-dispatch only; commit 42cacf542842b5c4735d8c239c2417456ebed8da; exact-main read-back confirmed. Do not run until final production-certification checkpoint.
- **Mandate commit:** 9ca63e7d18ac6b99298a800a8024dd4455bfd647; exact-main read-back confirmed.
- **Scope:** 17-screen interaction/responsive/visual E2E; Elorae capability E2E; unified content/live creation through publication; creator OAuth/integrations; outbound email and provider fabric; runtime provider interchange through Admin Vault without rebuild; architecture/control reconciliation; security and production readiness; exact-main Cloudflare deployment after certification.
- **Execution rules:** main only; no branches/PRs/fresh clones/new sandboxes; one-file commits and read-back; no routine GitHub Actions runs; preserve production migration, payment, provider and deployment locks.
- **Baseline:** latest source implementation commit observed before these control changes was ac373f8c5c510d676d388325d463d02d97c75a73. Current read-only Supabase snapshot: 124 public tables, all RLS enabled, 18 FORCE RLS, 180 public policies, 336 migration records. These counts are inventory, not acceptance evidence.
- **Limit:** only workflow-trigger configuration and control documents changed in this ledger entry. No app code, production schema/data, migration history, provider credential, payment state or deployment changed. Local T2, browser T4 and runtime T5 remain blocked by unavailable existing executable checkout/sandbox. T3/PG remains read-only partial.


## DEG-UI-E2E-RESP-001 — Responsive overflow assertions for 17-screen routes
- **Status:** SOURCE IMPLEMENTED; EXECUTION NOT TESTED.
- **Commit:** f05b67c96e4469882f4f31b69c62a7be6797fbad.
- **File/blob:** tests/e2e/17-screen-and-creation-flow.spec.ts / ce0f9772a6d1f5c44c8acdba8d93432a38538048.
- **Change:** add Playwright horizontal-overflow assertions for all existing route entries at mobile 375×812, tablet 768×1024 and desktop 1440×900.
- **T1:** exact-main source read-back confirmed.
- **T2/T4:** NOT RUN. **T5:** BLOCKED because the existing executable runtime is unavailable. No GitHub Actions dispatch.
- **Limit:** does not provide screenshot comparison, accessibility proof, per-screen interaction completion, authenticated workflow proof or runtime acceptance. No database/provider/production mutation.


## DG-LIVE-EXT-RESEARCH — Kick and Twitch capability reconciliation
- **Date:** 2026-12-25
- **Status:** RESEARCH AND CONTROL DOCUMENTATION COMMITTED; IMPLEMENTATION NOT STARTED/NOT VERIFIED.
- **Artifact:** `docs/product/KICK_TWITCH_CAPABILITY_RECONCILIATION.md`
- **Commit:** `96fb76d6a3bec10336dcf1763cf12aa84c11fc95` (initial research artifact; subsequent governance synchronization commits are recorded by Git history).
- **Scope:** Kick channel page, live/VOD/clips, moderation, public API/OAuth/webhooks; Twitch Helix, OAuth/EventSub, clips, Creator Dashboard, roles and monetization/growth patterns; mapping into existing DeGame canonical domains and marketing/education surfaces.
- **Queue:** DG-LIVE-EXT-01 through DG-LIVE-EXT-11 added as a dependency-ordered workstream subordinate to the Obi 22-step queue.
- **Verification:** Research/source references documented. No code, schema, migration, provider binding, credential, deployment or workflow changed/run. T2/T4/T5 NOT RUN. No parity or production-readiness claim.
- **Safety:** External providers remain optional and inactive pending exact scopes, consent, Vault handling, signature/challenge verification, replay protection, idempotency, sandbox evidence and Admin approval.


## DEG-RUN-20261225 — autonomous engineering preflight and blocked execution
- **Date:** 2026-12-25
- **Status:** FAILED IMPLEMENTATION RUN; zero product slices implemented.
- **Master Prompt:** `docs/MASTER_PROMPT.md` complete read-back, 222 lines, blob `16f2fedbd78ddfe57567249ae6de9059a740c656`.
- **Repository:** `Mr-Right-Concept-Com/degametv`, `main`, HEAD `ffdde92e9f3e337e76798e78336a11abc328da6f`; repository API reports admin/push permission and branch unprotected.
- **Preflight evidence:** package scripts/toolchain declaration read; no actual install/lint/typecheck/test/build/E2E command executed. No executable checkout/runtime or GitHub Actions dispatch action available. Current HEAD combined status reports Vercel build-rate-limit failure; no manual workflow run exists for current HEAD.
- **Database:** read-only canonical Supabase snapshot: PostgreSQL 17.6; 124 public base tables, RLS 124/124, FORCE RLS 18, 180 public policies, 195 public functions, 51 public triggers, 336 migration records. No DDL/DML/migration mutation. Counts are inventory only.
- **Queue refill:** not required; existing queue contains multiple unfinished independent product journeys and defined acceptance work. No artificial items added.
- **Product slices:** 0 implemented, 0 verified, 0 partial. This is not a successful audit or product delivery.
- **Exact blocker:** GitHub API write access does not execute code; current session lacks the established checkout/runtime, and connected GitHub tools do not expose workflow_dispatch. The sole source-verification workflow is final-certification-only under the governance controls. ADR-017 requires evidence-backed disposition after each slice; source-only speculative changes would violate the stop-line rule.
- **T1:** repository metadata and documentation read-back partial; no product source changes to verify. **T2:** NOT RUN. **T3/PG:** read-only inventory partial; full schema/grant/policy/hash/behavior review incomplete. **T4:** NOT TESTED. **T5:** BLOCKED.
- **Commit:** this ledger record is committed separately with the run ID prefix; no product implementation commit is claimed.
- **Next:** restore executable checkout/runtime or expose compliant Actions runner dispatch; resume the ordered queue. No production mutation, provider activation, payments, LIVE enablement or deployment.


### DEG-RUN-20261225-UNBLOCK-02 — renewed execution attempt
- **Outcome:** BLOCKED / FAILED IMPLEMENTATION RUN; 0 product slices implemented or verified.
- Complete Master Prompt re-read: 222 lines, 27,789 characters; blob `16f2fedbd78ddfe57567249ae6de9059a740c656`.
- Exact main HEAD inspected before this ledger commit: `4168dc3ccefae485bae3e001cc5be16ab1cc9d14`. GitHub Actions run queries for both `push` and `workflow_dispatch` at that SHA returned no runs. Available GitHub tools expose run inspection and failed-job reruns only; no workflow-dispatch operation is exposed. Existing manual-only `degame-source-verification.yml` is reserved for final certification and was not triggered.
- Exact-HEAD combined status includes Vercel build-rate-limit failure; supplementary status only.
- More than five substantive unfinished journeys remain in the ordered queue; no refill or filler items required.
- Canonical DB read-only inventory remains PostgreSQL 17.6, 124 public tables, RLS 124/124, FORCE RLS 18, 180 policies, 195 public functions, 51 public triggers, 336 migration records. No database mutation.
- T1: documentation/metadata read-back partial. T2: NOT RUN. T3/PG: inventory-only; full policy/grant/migration/behavior verification not run. T4: NOT TESTED. T5: BLOCKED (no executable runtime).
- Exact blocker: no approved persistent checkout/runtime and no connected workflow-dispatch operation; no exact-HEAD run exists to rerun. Creating a new Vercel sandbox is prohibited and not the founder-approved Actions replacement. Source-only edits cannot satisfy ADR-017.
- No product commits, deployment, branch/PR, sandbox, workflow run, production DDL/DML, auth mutation, provider activation or payment action.
- Next: expose approved Actions dispatch/runner capability or restore established persistent runtime; resume queue in order with T1–T5 + PG.


### DEG-RUN-20261225-PREFLIGHT-03 — Master Prompt execution attempt
- **Outcome:** BLOCKED / FAILED IMPLEMENTATION RUN; 0 product slices implemented or verified.
- **Master Prompt:** complete 222-line read; blob `16f2fedbd78ddfe57567249ae6de9059a740c656`. Governance read includes root agent instructions, Control Index, source-of-truth overlay, Finalization Mandate, queue, ADR-017 verification requirements and ADR-021/022/024.
- **Main baseline:** `de197d903c548bd70321d4596c075ba3d5a3f6d8`; branch writable/unprotected per repository metadata. GitHub Contents API works; no local checkout or working-tree diff available.
- **Runtime recovery:** attempted resume of existing named sandbox `degame-p0-run-20261222`; Vercel returned HTTP 402 `payment_required`, Hobby usage limit exceeded until stated reset 2027-01-01T00:00:00Z. No new sandbox created; no Vercel CLI installed for fallback.
- **Actions:** manual-only `degame-source-verification.yml`; no exact-HEAD `push` or `workflow_dispatch` run. Connected GitHub actions provide inspection/rerun only, not dispatch. No workflow run triggered.
- **T1/T2:** documentation and metadata read-back partial; lint, typecheck, tests, build and install/lockfile checks NOT RUN. Declared npm 10.9.4 / Node >=22.22.0. Container's Node 22.16.0 and lack of checkout make it unsuitable as project runtime.
- **T3/PG:** direct read-only PostgreSQL 17.6.1.054 inventory: 124 public base tables; RLS 124/124; FORCE RLS 18; 180 policies; 195 public functions; 51 non-internal public triggers; 336 migration records. Full security/migration hash and behavioral checks remain incomplete. No DB mutation.
- **T4:** NOT TESTED. **T5:** BLOCKED by Vercel 402 and absence of another authorized runtime.
- **Queue:** more than five substantive items remain in the ordered queue; no QUEUE REFILL. No product source, schema, route, API, provider or NAV_MAP changes.
- **Exact failure:** the established Vercel sandbox cannot resume due to plan usage limit (402), no executable project checkout is available, and the GitHub integration exposes no workflow-dispatch operation. Zero slices is a failure, not success. Source-only edits cannot satisfy ADR-017/024.
- **Safety:** no clone, branch, PR, sandbox, workflow, deploy, DDL/DML, migration, auth/provider/payment action or customer communication.

## DEG-EMAIL-ACK-001 — fail-closed outbound email acknowledgement

- **Status:** PARTIALLY_IMPLEMENTED; no production-send enablement.
- **Source commits (single-file):** `fffcc2e0908c81b29996e1fc9e5ac79611247ee4` (`supabase/functions/_shared/email-delivery-adapter.ts`); `3a5bf89caee6c3b81da014d53000e099437ed27c` (`supabase/functions/_shared/email-delivery-adapter.test.ts`); `0d85959f6b660478512c1015dbee38026c70457a` (`supabase/functions/dispatch-email/index.ts`).
- **Exact blobs:** adapter `b7b505b231db86a525aed8ef2a92c0b3e49b2a20`; tests `005c2af24111b9d58dc6857f767b64c6505926d5`; dispatch `9f78a0689236a634848f665e8584bf0923285a86`.
- **T1:** PASS for exact-commit read-back at `0d85959f6b660478512c1015dbee38026c70457a`. Eight independent source-contract assertions passed: helper export, Resend acknowledgement, Postmark acknowledgement, SendGrid 202 behavior, generic exact configured acknowledgement, negative/positive regression tests, dispatch wiring and response-ID normalization.
- **Independent behavior probe:** 12/12 PASS for Resend/Postmark/SendGrid positive and negative cases, generic nested exact-value acceptance, mismatch, missing contract, unsafe prototype path, error payload and non-2xx rejection. This is a standalone V8 contract probe, not execution of the repository TypeScript test file.
- **T2:** repository command `npx tsx --test supabase/functions/_shared/email-delivery-adapter.test.ts` NOT RUN; lint/typecheck/build NOT RUN. Added regression tests are committed but not executed.
- **T3/PG:** NOT APPLICABLE; no SQL, schema, migration, grant, RLS or database contract changed.
- **T4:** NOT TESTED against authenticated Edge Function or real provider sandbox. No real email was sent.
- **T5:** NOT TESTED; no deployed/runtime delivery observation.
- **Safety:** no secret values read, no provider binding enabled, no Vault mutation, no customer communication, no DB mutation and no deployment.
- **Next:** execute the committed repository test and full local checks; verify configured generic-provider response paths and one isolated provider-sandbox delivery with tracking/webhook reconciliation before unlocking outbound production sending.
### DEG-EMAIL-ACK-001 continuation — generic response-ID tracking

- **Additional source commits:** `62f3fe56be21f23cd1c1293d5eeeec240d5c3c74` (adapter), `82336718b1366fdcfaf5d8f155c772cfa402516f` (tests), `4946ab32e29260db44f054b5c6be849cece2e451` (dispatch).
- **Exact blobs:** adapter `f8d31925ace9f0ad8c862eb481d4cfa2dbe7db8f`; tests `9fd26a211b5e628fa43f7e795218d525e6cdf64e`; dispatch `804dbaa0ceb74452b369aa2ef999f0acba4624f6`.
- **T1:** exact-main read-back at `4946ab32e29260db44f054b5c6be849cece2e451`; eight source assertions PASS. Dispatch passes provider settings into generic response normalization and persists the normalized provider message ID through the existing tracking table.
- **Behavior evidence:** 11/11 cases PASS by executing the extracted committed helper bodies in the self-contained V8 verifier: provider-specific acceptance, generic exact response contract, unsafe/inherited path rejection, nested generic message ID normalization, unsafe ID path rejection and blank-ID rejection.
- **T2:** committed Node/TypeScript regression file remains NOT EXECUTED by the repository runner; lint/typecheck/build NOT RUN. The V8 source-function probe is focused behavioral evidence, not a substitute for the repository test command.
- **T3/PG:** NOT APPLICABLE; no DB contract changed.
- **T4/T5:** authenticated function execution, provider sandbox acceptance, webhook reconciliation and real user-visible receipt tracking NOT TESTED. No live email sent.
- **Disposition:** source-level generic acknowledgement and message-ID normalization are implemented; slice remains PARTIALLY_IMPLEMENTED until repository test and real provider/runtime evidence are available. Production sending remains gated.
## OBI-02-PREF-001 — account-backed first-session preferences

- **Status:** PARTIALLY_IMPLEMENTED; source-level wiring complete; deployed/authenticated journey not verified.
- **Single-file source commits:** `a86b8386030f32f200121bb933b507addf86d20f` (`src/lib/account-preferences.ts`); `624d8bcf85bb1e36dbe8498312d4881abc912167` (`tests/unit/account-preferences.test.ts`); `0e3f99db19a738327c8e2fec3b6b97187d5df692` (`supabase/functions/update-account-preferences/index.ts` initial); `fdf8ebb825762cafaca2447242f182174be0aeef` (`src/pages/Start.tsx` wiring); `214e8f969af2432138d13724f9de089ecafd00a8` (profile upsert correction).
- **Exact blobs at `214e8f969af2432138d13724f9de089ecafd00a8`:** account preference contract `714f5a5546e482a3aca73f08ee8f54c8f89d4e66`; tests `e36fb95ed163d1669d0646d786e8470292b8f0e1`; Start page `d423a1cc412c6b6652f8baf761975f4295333b4c`; Edge Function `fe975e9aa4311c60776a816a8b8ccea709c6bb07`.
- **T1:** exact-source read-back; 11 source assertions PASS covering schema validation, completed account preference precedence, tests present, account/local read merge, authenticated API invocation, no client-side profile update, caller token verification, user-scoped profile upsert, Auth metadata merge and strict request body.
- **T3/PG:** canonical `profiles` table schema read-only inspected. It contains unique `user_id`, `display_name`, `full_name`; RLS is enabled. Direct grants readback returned authenticated SELECT only, no authenticated UPDATE grant. Edge Function uses service-role write only after `auth.getUser(token)` and constrains the row to that user's ID. No DDL/DML or grants changed.
- **T2:** committed `tests/unit/account-preferences.test.ts` NOT EXECUTED; lint/typecheck/build NOT RUN.
- **T4/T5:** no authenticated function invocation, auth metadata/profile read-back, browser refresh/cross-device test or runtime test; Edge Function is not deployed.
- **Data policy:** display name is written to the existing profile; interests and notification-choice values are stored in Auth user metadata. These are user-editable preferences, not authorization inputs. Notification delivery is not yet gated by these preferences; contact-change and enforceable profile privacy controls are not implemented by this slice.
- **Safety:** no production DDL, grant changes, user record mutation, email, provider activation or deployment. Source is committed only.
- **Approval gate:** function deployment and authenticated end-to-end verification are required to close the slice.

## 2026-12-25 — deployment-state correction — OBI-02-PREF-001 deployment read-back

A fresh read-only Supabase Edge Function inventory for canonical project `dxijsbbdtwtbwdaajiyn` returned `update-account-preferences` as **ACTIVE, version 1, verify_jwt=false**, with entrypoint `supabase/functions/update-account-preferences/index.ts`. The deployed handler performs its own Supabase Auth bearer-token validation via `admin.auth.getUser(token)`; therefore `verify_jwt=false` at the gateway is not, by itself, an unauthenticated-write authorization path. This corrects earlier statements that the function was not deployed. The inventory does not prove that the deployed artifact matches current `main` source, nor does it prove authenticated success/denial, profile/Auth metadata read-back, browser refresh or cross-device persistence.

**Updated disposition:** deployment is OBSERVED ACTIVE; authenticated T4/T5 and exact deployed-source parity remain NOT TESTED. Do not redeploy merely to clear the ledger. The next gate is a real authenticated test using an authorized existing production test identity, followed by independent profile and Auth metadata read-back. No user record, schema, grant, secret or provider was changed during this inventory. The function must remain fail-closed for missing/invalid bearer tokens.


## DEG-EMAIL-ACK-001 continuation — capability-neutral test routing and live Resend audit (2026-12-25)

- **Source commits (single-file, direct to main):**
  - `dc0227b395a6ce0e9fb6a1ad5f56c8215c5fb981` — added `supabase/functions/_shared/service-provider-mode.js`.
  - `8b604272feced8eedd5700d719c371aa4f27860b` — added `supabase/functions/_shared/service-provider-mode.test.ts`.
  - `454c039e110f63a549b0b31e90129270ea94351e` — `dispatch-email` now uses the capability-neutral service-provider test-mode gate and `DEGAME_ALLOW_TEST_SERVICE_PROVIDERS`, rather than a payment-specific test flag.
- **T1:** exact-main read-back completed for all three files. Source behavior probe: 10/10 PASS; dispatch/test source assertions: 4/4 PASS. These are source-extracted checks, not a substitute for the committed Node/Deno test suite.
- **Resend account evidence:** `mail.degametv.com` is verified; sending is enabled; DKIM, SPF MX/TXT and return-path CNAME records are verified. One Resend webhook is enabled at the canonical Supabase `provider-webhook/email/resend` endpoint for sent, delivered, delayed, bounced, complained, failed, suppressed, opened and clicked events. The webhook signing secret has a corresponding Vault secret reference. No sent emails or webhook events exist yet.
- **Canonical database evidence (read-only):** the sole `email/resend` binding is disabled, non-live and unhealthy. A test credential reference exists; no live credential reference exists. The test binding health error is `resend_api_http_400`. No email delivery message rows exist. The provider webhook dispatch cron is active every minute; no email webhook receipts are queued.
- **Resend API key metadata:** one key named `degame-production-sending` exists in Resend, but its last-used time is not recorded. The key value is not retrievable through the list operation and was not exposed or copied. The existence of this key does not prove it is installed in the canonical Vault.
- **T2:** committed adapter and new runtime-mode Node test suites, lint, typecheck and production build NOT RUN. The source-extracted probes do not certify the repository test command.
- **T3/PG:** read-only schema, binding metadata, Vault secret names/references, message counts, webhook queue and cron schedule inspected. No database or Vault mutation.
- **T4/T5:** no authenticated admin-provider test, provider API-key acceptance, isolated delivery to Resend's test recipient, webhook receipt/reconciliation, or deployed user-visible email journey executed. The connected Resend send operation requires a user-supplied sender and recipient; neither was supplied for this run. No customer email was sent.
- **Safety/status:** no provider enabled, no live credential added, no webhook rotated, no production send, no deployment. DEG-EMAIL-ACK-001 remains PARTIALLY_IMPLEMENTED; production outbound sending remains gated.
- **Next exact unblock:** use a valid domain-scoped Resend sending credential in the canonical live Vault slot, execute the provider test through the authenticated admin control plane with a safe test recipient, verify provider message ID and webhook-to-delivery status reconciliation, then run the committed repository tests and full applicable checks. Do not enable production routing until these pass.


### Deployment read-back correction — 2026-12-25

- Supabase reports deployed `dispatch-email` version 391. Its deployed file bundle contains the payment-specific mode helper and does not contain `service-provider-mode.js`; it does not match the latest `main` source.
- The capability-neutral source change is therefore **committed but not deployed**. Do not assume the production function uses it. No deployment was attempted because committed repository tests and the required provider acceptance checks have not passed.
- The next deployment bundle must include the exact-main `dispatch-email/index.ts` and its new `_shared/service-provider-mode.js` dependency, plus the exact current shared dependencies. Verify the deployed bundle read-back after deployment.


## 2026-12-25 — DEG-AUTH-002 token-hash callback implementation

- Added a strict parser for Supabase Auth email OTP callback query values. It accepts only the documented OTP type set, requires a non-empty token hash and bounds token length; it does not persist or log the token.
- `src/pages/Auth.tsx` now calls `supabase.auth.verifyOtp` for token-hash callbacks and preserves existing PKCE-code and implicit access-token callback handling. Signup/invite failures expose the existing resend path; success is handed to the canonical Supabase Auth session listener and existing safe internal return route.
- Added parser regression cases for signup, recovery, invite, missing/empty/oversized tokens and unsupported OTP types.
- Exact-main read-back: helper blob `c78a3c92040c57af76c4598d21ce1ca3d2937ab6`; Auth page blob `624c21aaa0c7e0dedd3dae756643e94d6838f0da`; test blob `a170cd823e3c053a2f3e6a47045e3b3bb65c822f`.
- Commits: `b6480ee5c1485d313bc81f8369cb7e5152b554ef`, `cc811aee7c38c829d18b02e208393555954a3d6f`, `261a65ce31465386eb48ab29dbb9ae5b6312aa7d`.
- T1 source read-back PASS; repository test execution, lint, typecheck and build NOT RUN. T3/PG not applicable. T4/T5 actual signup/email/callback/onboarding NOT TESTED. No live Auth settings, users, email credentials or production data were mutated.


### DEG-AUTH-002 — source-extracted parser probe and email runtime recheck
- Extracted the committed `parseAuthEmailOtpCallback` implementation from exact-main source and ran a self-contained behavior probe: 7/7 PASS (signup, missing token, unsupported type, empty token, oversized token, recovery and invite). This is not the repository Node test runner or a browser/Auth runtime test.
- Read-only Supabase Auth logs show a successful existing password login (HTTP 200) on 2026-12-24; no signup, confirmation or SMTP event was found in the inspected log window. This does not certify signup delivery.
- Resend recheck: `mail.degametv.com` verified and sending-enabled; webhook remains enabled with delivery, bounce, complaint, failure, suppression, open and click events; Resend still reports no sent emails.
- Supabase provider binding remains disabled/non-live/unhealthy, no live Vault credential reference, test credential reference present, health error `resend_api_http_400`. No credential or binding was changed.
- Supabase `dispatch-email` is now ACTIVE version 392. Exact deployed read-back matches main `dispatch-email/index.ts` byte-for-byte and includes `service-provider-mode.js` byte-for-byte. This resolves the prior dispatch bundle-parity observation only; it does not prove a successful provider send.


## 2026-12-25 — DEG-EMAIL-UNIFY-001 single-provider email routing

- Added `supabase/functions/auth-email-hook/index.ts`: verifies the Supabase Auth Send Email Hook signature, validates event payload and action type, creates branded action-specific email content, appends the Supabase token hash/type to the allowlisted redirect destination, and forwards to the existing `dispatch-email` endpoint using the service-role-only internal call and deterministic idempotency key. The provider is resolved at runtime through the same registry/Vault as all platform email.
- Added click-to-verify handling for token-hash callbacks in `src/pages/Auth.tsx`; added deliberate recovery-link verification in `src/pages/ResetPassword.tsx`. This prevents the client from consuming these token-hash links merely by loading the page.
- Added the single-provider architecture and activation runbook at `docs/operations/DEGAME_SINGLE_EMAIL_PROVIDER.md`.
- Commits: `08c00cad4af20dbdc2f9f12cc991e388c746710a`, `c365d42b2d62d930671674636eedb2e598cf5a7f`, `3d55136b798fd5df58a47666d8f4543966b121f0`, `b6afc4b3cd74d30f3fe6a89ab604492f3e48b62f`.
- Deployed `auth-email-hook` v2; exact-main source parity PASS (7,251 bytes). Handler uses `verify_jwt=false` only because it performs Standard Webhooks signature verification itself. No secrets are included in source.
- Repository test runner/lint/typecheck/build not run. Auth Hook configuration and secret injection unavailable via connected Supabase operations; provider binding still requires credential repair and health test. T4/T5 and actual email delivery remain NOT TESTED. No user/customer email sent, no DB mutations.


### DEG-EMAIL-UNIFY-001 — shared template extraction and callback coverage
- Extracted `buildAuthEmail` and stable SHA-256 idempotency-key generation into `supabase/functions/_shared/auth-email-template.ts`; added `auth-email-template.test.ts` for preserving configured return paths, action token parameters, HTML escaping, HTTPS redirect enforcement and idempotency determinism.
- Added `reauthentication` to the Auth token-hash callback allowlist and tests. Self-service resend is restricted to signup links; expired invites no longer call the signup-resend endpoint.
- Commits: `c3eeacaaecd62f84259e70cc4b5f24d5746bb1a3`, `6b105ba2cd81bedb25b7d50c7d6028c2e73fa0a9`, `5d3d1f0c902256029389cc2656b5cf2a5cd26975`, `54d17ca7a6bebc20e31236f875982463df79fffb`, `4859f4253ed97d210418b0eae16dbffaa677b226`, `46b2b5a42752286e588ba5215985b8b7951aaab2`.
- Deployed hook v3 includes both `index.ts` and shared template helper. Exact deployed-main parity confirmed for both files. Function remains fail-closed until hook secret and Auth hook setting are installed.
- Deno tests are committed but not executed in this session; frontend tests/lint/typecheck/build also not executed. No end-to-end email test or production send.


#### DEG-EMAIL-UNIFY-001 latest verification snapshot
- Current `auth-email-hook` deployment read-back: ACTIVE v4, `verify_jwt=false`; exact deployed-main byte parity PASS for `functions/auth-email-hook/index.ts` and `functions/_shared/auth-email-template.ts`.
- Source-extracted callback parser behavior probe: 8/8 PASS (signup, missing, unsupported, empty, oversized, recovery, invite, reauthentication). Auth and recovery callback UI contains deliberate user-click verification controls. This is not a repository test or live browser journey.
- Latest Supabase provider-binding SQL follow-up timed out; last known successful state remains disabled/non-live/unhealthy, test credential health HTTP 400, no live Vault credential ref. Auth Send Email Hook project setting and `DEGAME_AUTH_EMAIL_HOOK_SECRET` are not configured through the connected tools. No live signup or email delivery test; no DB mutations or customer email sends.


## 2026-12-25 — DEG-EMAIL-SOVEREIGN-001
- Implemented DeGame-owned template registry, six original Resend design imports (published v2), shared renderer, unified Auth event assignments, five-tab admin management, Vault-backed provider editing, isolated test-send gate, attempt ledger and webhook reconciliation. RLS and immutable version policies were applied.
- Edge Functions ACTIVE and exact-main source parity checked: dispatch-email v411, auth-email-hook v11, email-admin-management v5, dispatch-provider-webhooks v32, admin-provider-control v492.
- Existing mail.degametv.com remains verified; mail.degame.tv is created but DNS pending. No email sent and no live provider enabled.
- Not yet operational: hosted Auth Send Email Hook + DEGAME_AUTH_EMAIL_HOOK_SECRET, replacement Resend test credential and HTTP 200 health, all end-to-end journeys, alternate-domain DNS, frontend build and repository test suite. See operations runbook.
- SMTP/SES adapters and historical retry are not complete; no raw recipient or one-time token is retained in attempt ledger.


## 2026-12-25 continuation — DEG-EMAIL-SOVEREIGN-001
- Provider health probe now extracts only short, safe upstream diagnostic fields, redacts the configured credential, suppresses opaque token-like values, and returns the HTTP status. Admin provider card displays the persisted health diagnostic.
- Added Deno test coverage for 400 diagnostics, credential redaction, opaque-token suppression and healthy response-contract handling. Tests are committed but not executed in this environment.
- Redeployed and verified exact-main source parity: `admin-provider-control` v497 (2/2 relevant files), `dispatch-email` v413 (2/2), `auth-email-hook` v14 (2/2), `email-admin-management` v8 (1/1), `dispatch-provider-webhooks` v35 (1/1). All ACTIVE.
- Rechecked canonical binding: Resend remains disabled/non-live/unhealthy; test Vault reference exists; live Vault credential reference is absent. Existing verified `mail.degametv.com` remains intact; `mail.degame.tv` remains not_started pending DNS. Existing Resend webhook remains enabled with delivery/bounce/complaint/failure/suppression events.
- The new health diagnostic is deployed but cannot be invoked through the available Supabase connector actions in this session. The replacement test key must be entered through Admin → Email Management → Email Provider Settings; no key was generated or exposed in chat. Hosted Auth Send Email Hook and its matching `DEGAME_AUTH_EMAIL_HOOK_SECRET` are still not configurable through the available connector actions.
- All five email registry tables retain RLS enabled. No outbound email was sent and no live binding was enabled.


## 2026-12-25 continuation — DEG-EMAIL-SOVEREIGN-001 (controlled credential certification)
- Admin-only `email-admin-management` now performs one-message test sends directly through the selected Vault credential and DeGame renderer, with recipient suppression checks, hashed-recipient attempt logging, provider message ID tracking and no changes to live routing. Admin can explicitly choose Test or Live credential; selecting Live requires a browser confirmation and sends only to the entered test recipient.
- `admin-provider-control` recognizes Resend's documented `401 restricted_api_key` response as an expected sending-only scope restriction, not as an invalid credential. It does not treat that response alone as successful delivery health; a real controlled send is required.
- Live activation is server-gated until test-credential deliveries for `auth.verify_email`, `auth.password_reset`, `auth.invite` and `payment.receipt` are reconciled to `delivered`, and one live-credential test send is also reconciled to `delivered` by the signed webhook processor.
- Deployed ACTIVE after this continuation: `admin-provider-control` v505 and `email-admin-management` v15. Exact source parity and UI source assertions remain to be rechecked. Function bundling/deployment succeeded; repository Deno tests and frontend build remain unexecuted.
- No test message was sent in this session; no live provider was enabled. The existing test key remains in its Vault reference and must be replaced from the admin panel if its HTTP 400 is confirmed by the newly surfaced diagnostic.


## 2026-12-25 continuation — DEG-EMAIL-SOVEREIGN-001 (designer + draft test path)
- Shared renderer now exposes `renderEmailTemplateById` for saved draft/published template previews while normal dispatch remains assignment-bound and published-only. Admin test-send accepts an optional saved template ID, so a draft can be sent to the explicitly entered test recipient without publishing or changing event assignments.
- Admin Email Management Template Designer now exposes a branded test-send control; the template editor also exposes a saved-template test action. Test/live credential selection is explicit; live credential use requires confirmation and never enables routing.
- Latest exact-main deployed source parity: `admin-provider-control` v507 (2/2), `email-admin-management` v18 (5/5), `dispatch-email` v418 (2/2), `auth-email-hook` v19 (2/2), `dispatch-provider-webhooks` v40 (1/1). All ACTIVE. Edge Function bundling/deployment succeeded.
- DB readback: 6 owned templates, 1 brand theme, 12 immutable published snapshots, 11 event assignments, 0 outbound attempts. RLS is enabled on all five email management/ledger tables; policy predicates are restricted to `super_admin`; published version history exposes only SELECT/INSERT policies.
- Resend remains disabled/non-live/unhealthy (`resend_api_http_400` last stored state), test Vault reference present, live credential reference absent. `mail.degametv.com` remains verified; `mail.degame.tv` remains pending DNS. No outbound message was sent and no live provider was enabled.
- Remaining proof: enter/replace credentials in Admin, execute four test-credential journeys plus one explicit live-credential test, reconcile signed delivery webhooks to `delivered`, configure hosted Auth Send Email Hook and matching secret, then enable live. Full Deno test suite, frontend typecheck/build and browser verification have not been executed.

## Execution record — 2026-12-26 — implementation A–C continuation

**Repository:** `Mr-Right-Concept-Com/degametv`, `main` <br>
**Source HEAD at the start of this record:** `70f10144855c4830357af03dd884dbe00263936f` <br>
**Execution environment:** existing primary Vercel sandbox; reused in place. No clone, branch, PR, or new workspace.

### Code changes committed

- Provider/email contracts and administration UI typing; email renderer and auth-template tests; provider health, webhook, payment, media authorization, service-provider fabric, creator-team permissions, and admin analytics type hardening.
- Generated Supabase database types and TanStack route tree refreshed; onboarding draft state typing corrected; npm and Deno lockfiles/artifact ignores normalized.
- Auth signup mode toggle is disabled until client hydration, preventing the pre-hydration click race.
- Challenge lifecycle now preflights malformed request envelopes and create payloads before optional npm imports or Supabase calls. The submit schema no longer places a `ZodEffects` refinement inside a discriminated union; the content-source requirement is retained as a preflight/post-parse guard.
- Challenge scoring now checks the related `challenge_entries` array correctly and rejects an entrant scoring their own submission.
- Commits were made directly on `main`, one file per commit, with slice IDs in commit messages.

### Verification evidence

- Node tests: **119 passed, 0 failed**.
- Deno tests: **105 passed**.
- Deno type-check: **PASS** for the changed shared/Edge Function files.
- TypeScript: **PASS**.
- Production build: **PASS** after stopping the local Wrangler prerender server once prerender completed; no production Worker was touched.
- `npm ci --dry-run --ignore-scripts --no-audit --no-fund`: **PASS**.
- Provider/Obi verification: **15/15 PASS**.
- Lint: **0 errors, 56 warnings** remain.
- Full Playwright run before the auth fix: **28 passed, 18 skipped, 2 failed**. The signup hydration failure is fixed; the targeted signup test passes. The remaining production challenge negative-path test still receives HTTP 503 from the deployed Supabase Edge Function. A local Deno runtime smoke test against the committed source returns HTTP 400 for the malformed create payload.

### Read-only production findings and safety

- Live Supabase migration reconciliation: 68 local SQL files (baseline + 67 incremental); 341 live ledger rows; 65 live rows in the local incremental window; 35 exact overlaps; 32 local-only versions; 30 live-only versions. Full version lists are in [MIGRATION_DRIFT_AUDIT_2026-12-26.md](./MIGRATION_DRIFT_AUDIT_2026-12-26.md).
- No production DDL, migration application, migration-history mutation, destructive data change, credential rotation, provider activation, payment activation, customer communication, or funds movement occurred.
- Email provider remains disabled/not live with no live credential reference. Paystack remains disabled.
- Existing `degametv.com` and `www` HTTPS origins and public read routes were reachable. `/api/health` is not an implemented endpoint and returned 404. No Cloudflare production deployment was performed.

### Release disposition

**NO-GO.** Migration divergence, the deployed challenge Edge Function 503, missing authorized authenticated E2E identities, incomplete 17-screen interaction/device acceptance, and outstanding Elorae/creation/OAuth/outbound-email gates remain open. Cloudflare deployment and any Supabase Edge Function deployment remain withheld pending reconciliation, evidence, and the separately required approval.


## 2026-12-26 — DEG-SCREEN-001 continuation, release verification and live-service incident

**Verified source snapshot:** `8ee8b1300150ed6779444801c323824632c417f3` on `main`
**Repository synchronization:** local `main` is 38 commits ahead of the last fetched `origin/main` (`38000af023650400a406c2ec97a04e0fc00961d3`); direct-main push remains pending.
**Production certification:** NOT GRANTED · **Public LIVE:** NO-GO · **Paystack:** disabled.

### Source and local verification

- `npm run typecheck` — PASS.
- `npm run lint` — PASS, 0 errors and 56 existing warnings.
- `npm run build` — PASS; production Worker/SSR artifact generated.
- Node unit/contract suite — 119 passed, 0 failed.
- Deno Edge Function/shared test suite — 105 passed, 0 failed; Deno check passed for `challenge-lifecycle/index.ts` and its request-preflight helper.
- Provider/OBI focused verification — 15/15 PASS.
- `npm run test:a11y` — PASS across 8 public routes; 0 serious/critical accessibility violations. The audit runner was corrected to launch Wrangler directly on its dedicated port rather than inheriting the package preview script's fixed port.
- `npm run test:e2e:17` — 8 passed, 1 skipped. Coverage now includes all documented route variants for screens 1–17, hydration-safe isolated route checks, 375×812 / 768×1024 / 1440×900 overflow checks, cinema live-filter/reset, content-detail failure/retry, ticket checkout fail-closed when no provider is enabled, live-viewer guest denial without a playback authorization call, creator Page follow-to-sign-in, and signed-out Creator Studio/admin route boundaries.
- The skipped Create workspace positive journey requires an approved existing production creator identity. No test identity was created and no credentials were printed or fabricated.
- Latest full Playwright suite before the focused screen expansion: 29 passed, 18 skipped, 1 failed. The sole failure was the live challenge-lifecycle security probe receiving HTTP 503 where 400/401 is required; the focused screen suite has since passed independently.

### Live Supabase / Cloudflare observations — read-only

- Supabase project `dxijsbbdtwtbwdaajiyn` reports critical service health: Auth 100% failing across 281 requests and Data API 100% failing across 5 requests in the observed health window.
- `/auth/v1/health` timed out from the development runtime. Supabase edge logs show HTTP 522 on Auth user lookups; PostgreSQL logs show statement timeouts. The Auth service logs show a managed GoTrue restart/startup, but the later health window remained critical.
- Cloudflare `degame-api` workers.dev `/healthz` returned HTTP 200 and reports the database binding configured. During the same incident window, DB-backed `/api/domains/resolve` and `/api/discovery/events` requests timed out; do not treat the healthz response as proof of database query health.
- `degame-site` and `degame-api` Workers, domain routes, Hyperdrive and R2 bindings exist. No Cloudflare deployment or production configuration change was made in this pass.
- The deployed Supabase `challenge-lifecycle` function remains behind the local source preflight fix and returned HTTP 503 in the live security E2E. The local preflight guard is type-checked and unit-tested; Edge Function deployment requires its separate approval and must wait for Auth service recovery.

### Migration and release blockers

- Read-only migration reconciliation remains unresolved: 341 live migration-ledger rows versus 68 active repository SQL migrations; 32 local-only versions and 30 live-only versions. The 30 live-only SQL files were not found in the archive or any reachable Git object. No migration history repair, DDL, reset, or migration application occurred.
- Authenticated positive journeys remain unverified because the existing approved production test identity is not available in the sandbox secret environment and Supabase Auth is currently failing.
- Outbound email readiness, creator/destination OAuth lifecycle, full Elorae capability extraction, complete 17-screen authenticated interactions, and final visual/state-preservation acceptance remain open in QUEUE.md.
- No payment, payout, customer communication, Supabase production mutation, Edge Function deployment, or Cloudflare production deployment occurred.

**Disposition:** Continue source-only work and control-document reconciliation. Pause live authenticated E2E and all production mutations/deployments until Supabase Auth/Data API/PostgreSQL health recovers, migration history is reconciled, required identity/provider evidence is available, and the release protocol grants GO.

- Direct push to origin/main was attempted and failed because the sandbox has no GitHub HTTPS credentials. Remote main remains 38000af0; current local main is 3e826ea5 (46 commits ahead). No remote ref changed and no branch/PR was created.
- git diff --check passed across the 46-commit range. A high-confidence secret-pattern scan of 33 changed files found 0 hits.

## 2026-12-26 follow-up evidence

- Checkout resumed: `/vercel/degametv`, branch `main`; code verification HEAD `db9ccb5ca8e1c5c15f9b9b8560d4ccc1c25db913`; six subsequent documentation-only commits advanced latest checkout to `80864dc0`, 61 commits ahead of last fetched `origin/main`; working tree clean; `git diff --check` passed. No remote push, clone, branch or PR.
- Committed one file per commit: homepage contrast; AuthProvider initial-session transition; RuntimeConfigProvider bootstrap transitions; BrandingProvider bootstrap transitions; TenantProvider bootstrap transitions.
- Typecheck PASS; production build PASS; lint PASS (zero errors); focused 17-screen suite PASS (8 passed, 1 skipped); a11y PASS (8 routes, zero serious/critical); provider-fabric/email tests PASS (35/35); live-stream stop contract PASS (3/3).
- The route matrix initially reproduced React #421 across lazy route Suspense boundaries. Initial auth, runtime-config, branding and tenant bootstrap updates were transitioned; after rebuilding, the full 17-screen route matrix passed and the focused suite completed 8 passed/1 skipped.
- Live challenge-lifecycle security E2E: 3 passed, 1 failed. The malformed-request case still receives HTTP 503 from deployed function v75 rather than the expected 400/401. Local source preflight fix is present; no Supabase Edge Function deployment was performed.
- Current Supabase health issue feed returned no critical issues. This does not override the live function 503 or certify all authenticated journeys.
- Read-only schema inspection confirmed `email_brand_themes`, `email_templates`, `email_template_versions`, `email_event_assignments`, `email_delivery_attempts`, `email_delivery_messages`, `email_delivery_events`, `email_delivery_suppressions` and `release_domains` exist. RLS is enabled on all inspected tables; delivery messages/events/suppressions are FORCE-RLS with no client policies. No DDL was applied.
- Current migration reconciliation: 341 live ledger rows, 68 active repository SQL migrations, 33 active local-only versions at current HEAD, and 30 live-only SQL sources still unrecoverable from repo/archive/Git history. No migration history repair, reset or production DDL was performed.
- Resend domain state: `mail.degametv.com` verified; `mail.degame.tv` not started/unverified. No customer email sent. The verified .com sender is the temporary operational default only; sender domain remains a runtime binding.
- Cloudflare production deployment not performed. Public LIVE remains NO-GO; Paystack remains disabled.

## DEG-PHASE2-ADMIN-001 — Admin route tree, provider control plane and persistent shell (2026-12-28)

**Disposition: IMPLEMENTED SOURCE / T1 PASS / T2-T5 PARTIAL / NOT RELEASED.**

- Phase 1 release was independently confirmed: `cae1657c0eb2b503a6ee1deb9da5d84a9ea65076`; Cloudflare build `e70dc411-f8c2-4d9b-b2f6-567f5c633a2f` reports `build_outcome=success`.
- Added route modules and regenerated TanStack route tree for `/admin/providers`, `/admin/live`, `/admin/ott`, `/admin/marketplace`, `/admin/monetization`, `/admin/developer`, `/admin/xr`, `/admin/ticketing`, `/admin/analytics` and `/admin/creators`.
- Updated `AdminSidebar` to surface the modules and consolidate provider navigation. `/admin/settings/payment-gateways` now redirects to `/admin/providers`. Provider Control Plane exposes payment/email provider capability panels and links to DeGame-owned email-template administration and separately privileged Godmode.
- Godmode frontend route now uses a super-admin-only, cached, fail-closed guard. Existing `admin-godmode` Edge Function source independently verifies `super_admin`; its role and audit controls were inspected, not modified. Provider Registry tab was removed from Godmode.
- Admin route parent now owns a persistent `AdminRouteShell`; page-level `AdminLayout` calls update shared header metadata and no longer remount sidebar/header on admin child transitions. Admin and Godmode role lookups are cached with 30-second staleness.
- Exact implementation HEAD before the governance append commits: `5f797fa105b9d75de3ea7d0ae2b6a62ae7f53446` (23 commits ahead of origin). The subsequent STATE, QUEUE, LEDGER and NAV_MAP evidence commits are recorded in Git history; current release SHA must be read with `git rev-parse HEAD`. `supabase/.temp/` remains untracked.

### T1 verification
- `npm run typecheck`: PASS (exit 0).
- `npx eslint` on all 20 Phase 2 source files: PASS (exit 0).
- `npm run build`: PASS (exit 0). Existing chunk-size and upstream `use client` directive warnings remain non-fatal.
- `DEGAMETV_E2E_BASE_URL=https://degametv.com npm run test:e2e:public`: 7 passed, 0 failed. This tests the already-deployed Phase 1 production site, not the unpushed Phase 2 source.
- Local Playwright without configured real Supabase URL/key stopped at configuration validation (exit 1); no placeholder credentials were introduced.

### PG / authorization read-back (read-only)
- Canonical Supabase `dxijsbbdtwtbwdaajiyn`: `ACTIVE_HEALTHY`, PostgreSQL 17.6.
- Aggregate counts: 8 profiles, 12 screening tickets (9 completed), 10 screenings, 6 filmmaker submissions, 2 audit rows.
- Inspected tables had RLS enabled; FORCE RLS was false for the listed tables. `service_provider_bindings` has zero direct table policies and remains service-role/Edge-Function controlled. `audit_logs` SELECT is super-admin-only; the system insert policy is present. No DDL, policy or grant changes were made.
- A current authorization mismatch is confirmed: `ProtectedAdminRoute` permits `platform_admin`, but some dashboard direct reads (including all-ticket SELECT) are super-admin-only. These browser queries can return filtered/incomplete results for platform admins. This must be resolved through a server-side authenticated tenant-scoped read contract and migration/RLS review, not by broadening browser grants.

### Not verified / release blockers
- No authenticated production admin/creator E2E, no Godmode negative/positive route browser tests, no route-by-route visual/responsive matrix, no management-action persistence read-back and no complete tenant-isolation test.
- No full audit of all admin mutations or Zod/API crash boundaries is complete.
- Phase 2 source commits remain local and have not been pushed or deployed. Do not describe Phase 2 as shipped or production-verified.

## 2026-12-28 — DEG-LIVE-3A — First-Party Media Sovereignty and Ads boundary

- **Disposition:** Stage 3A documentation and contract reconciliation complete. No runtime implementation or deployment is claimed.
- **Baseline:** Persistent existing checkout /vercel/degametv, branch main, clean pre-change HEAD 15afe87241904e04fdac4bf4c11f59910e6e4785.
- **Artifacts:** ADR-026; docs/architecture/DEGAME-LIVE-3A-CONTRACT-RECONCILIATION.md; docs/product/DEGAME-ADS.md; ADR register and STATE/QUEUE/NAV_MAP updates.
- **Read-only live evidence:** Confirmed live_broadcast_sessions.lifecycle_state CHECK values; exact stream_status enum labels (scheduled, live, ended, cancelled); exact broadcast_lifecycle_status labels; FK relationships; transition guard and updated-at triggers; relevant live/session/ticket RPC inventory. No SQL mutation was issued.
- **Contract evidence:** Inspected current src/lib/live/ports.ts signatures for ingest, SFU, signaling tokens, relay credentials, transcoding, recording, simulcast, CDN signing, DRM and playback. Recorded gaps in session-wide ingest/token/playback/relay revocation and idempotency.
- **Architecture:** DeGame Native is the primary engine. LiveKit, mediasoup, Cloudflare Stream, Mux and other media providers are optional secondary adapters. Active sessions are pinned; failover to a secondary is for new sessions unless an explicit tested migration protocol exists.
- **Ads:** DeGame Ads recorded as a first-party provider-independent product; external ad networks are not mandatory dependencies or the source of truth for campaign, inventory, delivery or attribution.
- **Safety:** No production DDL or data writes; no media or Cloudflare deployment; no provider binding changes; Paystack remains disabled; public live email routing remains disabled; Public LIVE remains NO-GO.
- **Verification:** git diff --cached --check passed; documentation consistency review passed; committed locally on main as 4df462c94d5a0f136b228d78aba1a70e2e01c4f6. Working tree clean after commit.

## 2026-12-28 — DEG-LIVE-3B — Native Signaling & SFU private vertical slice

- **Disposition:** Core private vertical slice implemented; Stage 3B remains IN PROGRESS and is not production certified.
- **Base:** Stage 3A e86eb79a60dc0ac1dd04b4492e84fc64eb5e0aab pushed to origin/main before Stage 3B edits.
- **Artifacts:** services/degame-native-media; src/server/live/native-media-adapters.ts; src/server/live/native-live-ports.ts; src/routes/api/live/sessions.$id.signal-token.ts; canonical lifecycle and RelayCredentialPort contract updates; Stage 3B architecture document and governance updates.
- **Security:** EdDSA JWTs are 60–120 seconds and audited with live_audit_signaling_token. live_authorize_signaling uses the authenticated user context. Media node has only the JWT public key and narrowly scoped control/attestation secrets; startup rejects Supabase service-role/secret keys, the control-plane signing private key and TURN shared secret.
- **Wire compatibility:** WebSocket upgrade uses the existing degame.live.v1 + bearer.<JWT> subprotocol. Server-initiated offers and version-1 envelopes are covered by integration test.
- **SFU evidence:** Room creation, participant auth, track forwarding, participant removal, emergency close, node health and existing Edge Function attestation verification are covered. NativeSfuControlAdapter exposes attestRoom; TURN credential format is unit-tested; no coturn server is deployed.
- **Verification:** 12 native tests passed; native and root TypeScript checks passed; modified-file ESLint passed; npm run build exit 0; git diff --check passed; live P2, attestation, P4 and live-contract test scripts passed.
- **Known limits:** In-memory room/JTI state; no multi-node placement; no adaptive simulcast layer selection/congestion control; no coturn deployment; no browser/mobile/OBS certification; Native port factory not yet wired to Admin Vault/capability registry or full live-session orchestration. The existing media-provider-control create_live 503 remains intentionally unchanged; full durable takedown orchestration remains open.
- **Safety:** No production DDL, live Supabase data writes, media/Cloudflare deployments, provider-binding changes or public LIVE activation. Paystack and public live email routing remain disabled.
- **Audit:** One high Zod advisory remains on existing zod@3.25.76; available remediation is a major version migration and is tracked separately.
- **Commit:** Committed directly to local main; not pushed. origin/main remains at the Stage 3A commit e86eb79a60dc0ac1dd04b4492e84fc64eb5e0aab to avoid triggering any production deployment. Final repository state is clean.


## SCOPE-2026-12-29 — Founder product and Trust & Safety scope reconciliation

- **Status:** DOCUMENTED; implementation NOT VERIFIED.
- **Artifact:** docs/product/FOUNDER_SCOPE_RECONCILIATION_2026-12-29.md
- **Commit:** 451bcaabf10c5f09d4cfcb3c331f396ab2c753e0
- **Scope:** global DeGame brand/product positioning; responsive modular/bento UI/UX and five-destination mobile navigation; universal creation/content identity; creator/channel/organisation; Twitch/Kick-class live; hybrid open-to-ticketed live; monetisation, ads, Premium, gifts, tips and tickets; platform-wide Trust & Safety reports/manual review/appeals; moderation rules, provider-agnostic AI moderation and age assurance; Obi canonical 22-step case study; Elorae clean-room workstream.
- **Trust & Safety design:** one unified report/review queue and server-authorised action model; immutable audit; proposed schema/RPC contracts require reconciliation against actual canonical tables, functions, RLS, grants and migration history before implementation.
- **Safety disposition:** no production DDL, data mutation, provider/credential activation, Paystack activation, public live email routing, funds movement or deployment occurred.
- **Evidence limitation:** this commit records scope only. It does not prove UI, database, AI, moderation, age verification, live, commerce or E2E implementation.


## SCOPE-GAP-2026-12-29 — Second-pass historical scope recovery
- **Status:** DOCUMENTED; no implementation claim.
- **Artifact:** `docs/product/HISTORICAL_SCOPE_GAP_REGISTER_2026-12-29.md`
- **Commit:** `c0695a8862d05d5061f9dd0130497a66ca08af5b`
- **Method:** reviewed current main-branch canonical product inventory, Master Product Spec, founder requirements register, 17-screen references/audit, Obi case study/tracker, architecture/domain/bridge/provider contracts, live/ticketing/ads/Elorae specs and ADR-026.
- **Recovered scope:** guest-first checkout, canonical tickets, seat holds, private screenings/preorders, protected playback/DRM, KYC/KYB, Pages/teams, badges/milestones/plaques, creator progression/referrals, simulcast OAuth, double-entry multi-currency ledger/splits/reserves/payouts, Advertiser Studio, Expo/native continuity, notifications/privacy/SEO, independent hosting/API bridge and operational recovery.
- **P0 discrepancy:** J22 heading undefined but body contains auth/pass/playback/native OTA and cross-device recovery scope; inventory item 22 is cross-device journey repetition. Canonical mapping requires source-backed reconciliation. Elorae clean-room definition still requires authoritative recovery.
- **Safety:** no application source, DB schema/data, provider binding, credential, payment, email routing or deployment changed.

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

Commerce/ledger implication: ticket settlement, refunds, chargebacks, reversals and payout eligibility remain on canonical transaction/ledger paths. Live entry is an entitlement decision linked to the settled ticket and live session; never issue a second charge or duplicate ticket merely because the Event transitions to Live. Replay/VOD entitlement follows the purchased/bundled offer terms.


## LIVE-3B2 — Durable takedown caller wiring — 2026-12-29
- Source: `admin-creator-verification` invokes `runDurableTakedown` with `creator-disabled:<case-id>` idempotency; admin session takedown endpoint accepts an explicit idempotency key and resolves canonical `live_broadcast_sessions`.
- Media runner state: `closeRoom`, `revokeIngest`, `stopRelays`, `revokePlayback`, and `realtimeBroadcast` explicitly fail while Native is not ready; their failed/pending states are persisted. `auditLog` appends a security audit record. No placeholder success is emitted.
- Limitation: this is a safe readiness-gated integration, not operational media-node takedown. Unit/build verification and remote deployment must be recorded separately after execution.

## LIVE-3B2 — Sandbox verification evidence — 2026-12-29
- Reopened the existing Primary-account `degame-sandbox` persistent snapshot and resumed its existing checkout on `main`; no new clone or branch.
- Targeted durable-takedown wiring assertions: 2/2 PASS. Native media tests: 11/11 PASS. Live-stop contract tests: 3/3 PASS. Targeted ESLint: 0 errors / 0 warnings. Root TypeScript: PASS. `npm run build`: exit 0. `git diff --check`: PASS.
- Deno CLI is unavailable; changed Supabase Edge Functions have not been Deno type-checked or runtime-executed. Wiring assertions are source-level and do not prove PostgreSQL persistence/retry or authenticated HTTP behavior.
- Migration remains unapplied; no production DB mutation, Edge Function deployment, Cloudflare deployment, provider activation or public LIVE enablement. Native operations intentionally remain not-ready until the private media runtime is accepted.

### 2026-12-29 — Stage 3C Native Ingest source foundation
- Added runtime-configured Browser WebRTC / WHIP / RTMP / RTMPS adapters, EdDSA scoped JWT issuance, SHA-256 stream-key lifecycle and durable takedown binding.
- Tests: 5/5 Stage 3C unit tests; targeted ESLint; root TypeScript check; production build `EXIT=0`.
- No database DDL/migration, Edge Function deployment, provider activation or public LIVE enablement. Cloudflare Workers Builds build `b8ed48bc-f418-4576-8764-a812fe09901c` succeeded from `main` at this commit and deployed `degame-site` (deployment `4fc1ca9d-c466-497d-81a7-ee0d416ec53e`, version `5d891536-846a-4906-922f-614429aac85e`). `degame-api` was not rebuilt because its path filter does not include `src/server/live/**`. Stream-key store adapter expects `live_ingest_stream_keys`, which does not yet exist in the live schema by design. Media-node implementation/interoperability remains incomplete. Cloudflare build logs reported 3 dependency audit findings (2 moderate, 1 high); no dependency remediation was attempted.

## 2026-12-30 — Central Vault foundation
- Added AES-256-GCM encrypted provider secret records, KV persistence adapter, version rotation/rollback, super-admin write gate, and redacted audit events.
- Provisioned Cloudflare KV namespace `degame-central-vault`; bound it to `degame-api`; Worker secret bindings provisioned for vault encryption and runtime service authentication.
- Removed credential RPC calls from `admin-provider-control`; moved email dispatch provider selection to non-secret DB metadata and runtime Central Vault lookup.
- No provider key was entered, no email was sent, and Resend remains disabled pending inbox delivery verification. No DB DDL/migration, Supabase secret storage, Paystack activation, or public LIVE activation.
- Verification in progress; Cloudflare Workers Builds deployment and Edge Function runtime secret configuration remain outstanding.


## Ledger — 2026-12-30 Central Vault boundary fix
Committed directly to main: `3356941d` removes test/live credential and webhook-secret arguments from `admin_configure_service_provider_modes_with_priority`; provider settings are sanitized before forwarding. `f06415dc` adds a regression test asserting that the legacy RPC argument object contains no credential, webhook-secret, API-key, password, or token fields. No production DB DDL/migrations, provider activation, or real credentials were used. Runtime deployment/verification remain outstanding.

## 2026-12-30 — remove legacy provider RPC dependency
- Replaced `caller.rpc("admin_configure_service_provider_modes_with_priority", ...)` with service-role `service_provider_bindings.upsert` using only non-secret provider metadata.
- Preserved Central Vault as the sole credential/webhook-secret store. Added metadata-only `provider.configured` audit event.
- No schema changes, live migrations, provider activation, email sending or public LIVE gate changes.

- Verification/deployment result: tests 5/5, typecheck, targeted ESLint, diff check and production build (`EXIT=0`) passed. `admin-provider-control` active Edge Function version 529 verified (SHA `7653985ae2c6fde66db999ebd0b88283346411a35a1ed32779c153f0ff054dcc`; complete 10-file bundle). No live DDL/migrations or Cloudflare Worker source changes.

## 2026-12-30 — Central Vault portability and Admin controls
- Implemented SecretStoreAdapter runtime factory (cloudflare_kv, http_vault, memory).
- Added authenticated Worker diagnostics and Vault revoke action used by dummy self-test cleanup.
- Added Admin readiness indicators, save/resolve/delete self-test with unauthenticated 401 check, and gated one-message test-email action.
- Hardened dummy cleanup: mark cleanup required before the save attempt and retry deletion once if the first cleanup request fails.
- Added delegated Admin JWT credential resolution for internal email test dispatch for Admin-triggered test-email dispatch; no secret is surfaced.
- Verification at this point: targeted Vault tests 9/9, app typecheck pass, targeted ESLint pass, production build exit 0. Cloudflare API and site Worker Builds succeeded for worker-source commit a1bef8ae (API version 3c5958d9-43af-48be-98e4-1319efb0e296; site version 934be363-a22f-4af2-b933-f93661345d0d). Supabase admin-provider-control active version 532; dispatch-email active version 429. The follow-up cleanup commit only changed Edge Function source, tests, and docs, so it did not require another Worker build.
- No live DB DDL/migrations and no real Resend key/test email.


## 2026-12-30 — Stage 3C ingest-key schema and durable revocation

**Verified source SHA:** `4b9fa2b7f45c2ff007012e49d280e3d10cf43966` (before governance-only commits). All implementation commits were written directly to `main`, one file per commit, and used `[skip vercel]`; no branch or PR was created.

### Commits
- `a91f9b9b` — add staged `live_ingest_stream_keys` migration.
- `8dcae840` — test the ingest-key persistence/schema contract.
- `436b1f82` — add idempotent session/creator ingest-key revocation runner.
- `7e38e650` — test session and creator key revocation paths.
- `714a3d3b` — correct durable takedown step-result JSON typing.
- `aa41205f` — wire ingest-key revocation into admin session takedown.
- `6e81fb4a` — wire ingest-key revocation into creator suspension.
- `4b9fa2b7` — assert both takedown paths use the real revocation runner.

### Source changes
- Migration: `supabase/migrations/20261230180002_live_ingest_stream_keys.sql`. Schema binds keys to `live_broadcast_sessions`, stores only unique lowercase SHA-256 hashes, includes session and active-key indexes, enables RLS, revokes all client/service defaults, then grants service_role only SELECT/INSERT/UPDATE. No anon/authenticated policies or grants.
- Helper: `supabase/functions/_shared/live/stream-key-revocation.ts`. Session targets revoke active keys for that session; creator targets query all creator sessions then revoke active keys. The update filters `revoked_at IS NULL`, so retries are safe. Missing target and database errors fail closed.
- Wiring: `admin-live-session-takedown` and `admin-creator-verification` now use the real `revokeIngest` runner. Other media operations (close room, stop relays, revoke playback, realtime broadcast) remain unavailable until private media runtime acceptance; durable takedown therefore remains partial/503 rather than falsely reporting completion.
- `durable-takedown.ts` now types step result metadata compatibly with the generated JSON column type, preserving `completedAt`, `failedAt` and error details.

### Verification evidence
- T1 source read-back: GitHub blob SHA matched the expected content SHA for each of the six helper/test/Edge Function files after direct-main commits; migration and its schema-contract test were also read back.
- T2/T4: `npx tsx --test tests/unit/central-vault.test.ts` — 11/11; `npx tsx --test tests/unit/native-ingest.stage3c.test.ts` — 7/7; `npx tsx --test supabase/functions/_shared/live/durable-takedown-wiring.test.ts supabase/functions/_shared/live/stream-key-revocation.test.ts` — 6/6.
- Static checks: targeted ESLint PASS; `npm run typecheck` PASS; `npx --yes deno@latest check --no-lock supabase/functions/admin-live-session-takedown/index.ts supabase/functions/admin-creator-verification/index.ts` PASS; `git diff --check` PASS; worktree clean at the verified SHA.
- PostgreSQL read-only check: `public.live_ingest_stream_keys` remains absent; the parent `live_broadcast_sessions` relation exists. No migration was applied, no migration history was modified, and no production DDL/DML was run. Local PostgreSQL/Docker validation was unavailable in this sandbox.
- T5: no Edge Function deployment or live runtime execution was performed. No moderator/owner JWT was available for authenticated endpoint smoke tests. No Cloudflare deployment, provider activation, email send, payment or production mutation occurred.

### Release disposition
- Migration is staged, not applied. Deploying the Edge Function changes before the table exists would fail; wait for explicit production-DDL authorization and PostgreSQL validation.
- Native media engine remains `enabled=false`, `readiness_state=not_ready`; public LIVE remains NO-GO and `create_live` remains 503. Paystack and Resend remain inactive.
- Outstanding: private media-node close/relay/playback/broadcast runners, protocol interoperability, authenticated positive/negative endpoint tests, full Edge Function runtime certification and final live safety gate.

### 2026-12-30 — Central Vault runtime provider-consumer migration

- Exact main SHA: `89f521e3e0f06406e71f40b3a95d774b7700e558`.
- Changed paths in this source slice:
  - `supabase/functions/_shared/payments/registry.ts`
  - `supabase/functions/_shared/service-provider-runtime.ts` and `service-provider-runtime.test.ts`
  - `supabase/functions/authorize-live-playback/index.ts`
  - `supabase/functions/convert-currency/index.ts`
  - `supabase/functions/dispatch-push-notifications/index.ts`
  - `supabase/functions/domain-control/index.ts`
  - `supabase/functions/get-playback-url/index.ts`
  - `supabase/functions/list-payment-methods/index.ts`
  - `supabase/functions/media-ingest-control/index.ts`
  - `supabase/functions/media-ingest-worker/index.ts`
  - `supabase/functions/media-provider-control/index.ts`
  - `supabase/functions/personal-wallet-topup/index.ts`
  - `supabase/functions/process-live-payment/index.ts`
  - `supabase/functions/process-payment/index.ts`
  - `supabase/functions/provider-webhook/index.ts`
  - `supabase/functions/run-business-provider/index.ts`
  - `supabase/functions/run-identity-provider/index.ts`
  - `supabase/functions/test-email-provider/index.ts`
- Implementation: provider routing metadata is read from `service_provider_bindings`; credentials and optional webhook secrets are resolved only from DeGame Central Vault using the provider binding's exact live/test mode. No fallback to Supabase Vault or secret-returning provider RPC remains in the migrated consumers. Payment registry and historical provider lookup now use Central Vault.
- T1: exact main SHA read back; worktree clean.
- T2: Deno check across 25 affected files PASS, 0 TypeScript errors; `npx tsx --test` Central Vault/provider runtime suites 7/7 PASS; targeted ESLint PASS; `npm run typecheck` PASS; `npm run build` PASS (exit 0); `git diff --check` PASS.
- PG: no production DDL/DML or migration-history edits. No secret values were read or written. Canonical DB was not modified.
- T3/T4/T5: runtime acceptance remains UNVERIFIED. No Edge Function deployment, authenticated owner JWT test, Vault runtime self-test, provider API call, Cloudflare deployment, email send, or payment operation occurred. Presence of `DEGAME_API_URL` / `DEGAME_VAULT_SERVICE_TOKEN` across all affected Edge Functions remains unconfirmed.
- Blocking exception: `live-destination-oauth` still has Supabase-Vault-backed provider/connection/relay/session-target secret RPC calls. Its staged migration `20261224180000_live_destination_oauth_connections.sql` creates Supabase Vault secret references. Read-only canonical DB inspection found none of its related tables/functions and confirmed the migration is unapplied. This feature must remain undeployed until PKCE, OAuth tokens, relay credentials, and ingest URL/stream-key bundles are migrated to Central Vault with metadata-only DB persistence.
- Release boundary unchanged: Paystack disabled, Resend inactive, public LIVE NO-GO, `create_live` 503, `enabled=false`, `readiness_state=not_ready`.

### 2026-12-30 — Runtime configuration and deployed-function read-back

- Cloudflare read-only Worker settings inspection: `degame-api` has `DEGAME_CENTRAL_VAULT` KV binding, `CENTRAL_VAULT_KEY` secret binding, and `DEGAME_VAULT_SERVICE_TOKEN` secret binding. Values were not read.
- Supabase read-only Edge Function inventory: affected functions remain on older ACTIVE deployed versions; their deployed source hashes differ from the new repository source. No deployment was performed.
- `live-destination-oauth` is ACTIVE version 49 (`verify_jwt=false` with handler-level POST authentication). Its deployed handler calls `consume_live_destination_oauth_state`, `get_live_destination_provider_secrets`, `save_live_destination_connection`, and other destination RPCs. The canonical live database read-only inspection found none of the required destination tables/functions. The feature is not operational on the current DB and must not be released until its Supabase Vault token design is replaced with Central Vault token bundles and metadata-only persistence.
- Supabase Edge Function runtime env names/values for `DEGAME_API_URL` and `DEGAME_VAULT_SERVICE_TOKEN` are not exposed by the connected read-only actions; presence remains UNVERIFIED. No secret values, database writes, DDL, migration application, Edge Function deployment, or Cloudflare deployment occurred.

### 2026-12-30 — Provider binding schema and legacy-secret read-back

- PG read-only check confirmed the service_provider_bindings columns used by the Central Vault metadata loader exist: capability/provider key, enabled/is_live, priority/health, base URL/endpoints/settings, removed_at, default flag, supported currencies and regions. The loader does not select secret-reference columns.
- Five active/non-removed bindings were observed: email/resend, payments/paystack, payments/stripe, payments/flutterwave, payments/mobile_money. All have enabled=false. Health is unhealthy for Resend/Paystack/Stripe/Flutterwave and unknown for Mobile Money.
- Legacy Supabase Vault reference counts: generic credential 1; generic webhook 1; test credential 4; live credential 0; test webhook 2; live webhook 1. Only boolean presence counts were read; no secret values were selected or exposed.
- Legacy secret-returning provider RPCs remain present in the database (get_service_provider_admin_secret, get_service_provider_routing_config, get_service_provider_runtime_config, get_service_provider_webhook_config). Migrated runtime source no longer uses them, but do not drop them until the live-destination consumer and all legacy refs have been migrated through an audited Admin workflow.
- No database mutation, secret deletion, provider activation, or migration application occurred.

### 2026-12-30 — Provider binding schema and legacy-secret read-back

- PG read-only check confirmed the service_provider_bindings columns used by the Central Vault metadata loader exist: capability/provider key, enabled/is_live, priority/health, base URL/endpoints/settings, removed_at, default flag, supported currencies and regions. The loader does not select secret-reference columns.
- Five active/non-removed bindings were observed: email/resend, payments/paystack, payments/stripe, payments/flutterwave, payments/mobile_money. All have enabled=false. Health is unhealthy for Resend/Paystack/Stripe/Flutterwave and unknown for Mobile Money.
- Legacy Supabase Vault reference counts: generic credential 1; generic webhook 1; test credential 4; live credential 0; test webhook 2; live webhook 1. Only boolean presence counts were read; no secret values were selected or exposed.
- Legacy secret-returning provider RPCs remain present in the database (get_service_provider_admin_secret, get_service_provider_routing_config, get_service_provider_runtime_config, get_service_provider_webhook_config). Migrated runtime source no longer uses them, but do not drop them until the live-destination consumer and all legacy refs have been migrated through an audited Admin workflow.
- No database mutation, secret deletion, provider activation, or migration application occurred.

### 2026-12-30 — Sandbox recovery and independent re-verification

- Resumed the existing persistent Vercel development sandbox from its latest snapshot in the newly connected Vercel project. No replacement sandbox or production deployment was created. Repository remained on main at exact HEAD 17dc67f29751c8d160cb3c05c652d1057383737b with a clean worktree; the earlier safety stash remains preserved.
- Re-ran Deno type checking across 23 Central Vault/provider-consumer Edge Function and shared files: PASS.
- Re-ran Central Vault and provider-runtime unit suites: 7/7 PASS.
- Re-ran targeted ESLint: PASS; root TypeScript check: PASS; production build: PASS (exit 0, local Worker started and prerendered / with HTTP 200); git diff --check: PASS.
- Read-only live endpoint check: unauthenticated POST to https://degametv.com/api/admin/providers/vault returned HTTP 401 with Authentication required. This verifies the unauthenticated boundary only; it does not certify authenticated service-token resolution or provider operations.
- Full live-destination OAuth remains the only Edge Function consumer found by repository scan still calling legacy Supabase secret-returning RPCs. No direct Supabase Vault calls were found in Edge Function source outside the staged migration. The OAuth function/migration redesign is still required before the provider-secret migration can be considered complete.
- No production DDL/DML, secret changes, provider activation, Supabase Edge Function deployment, Cloudflare deployment, email send, payment operation, or live-broadcast enablement occurred. Public LIVE remains NO-GO.

### 2026-12-30 — Restricted Central Vault service writes

- Main commit sequence: 2bc0b9116ff3787ec8776e072824d58157752197, 6e168e6d6358295d5624bd286f13c18ac6657bfa, 0f03e617ca9dd48fe6b7d8a67788ce0f5f7a723a, bce87c463e1ff73d7550b8cbcf8b3418a7f65bee.
- Changed paths: src/worker/index.ts; src/worker/index.test.ts; supabase/functions/_shared/central-vault.ts; supabase/functions/_shared/central-vault.test.ts.
- Worker route now accepts service_save/service_delete only with the internal service-token header and only for the explicit capability/key namespaces: live_destination_oauth state_/connection_, live_destination_relay relay_, live_destination_session target_. Requires a valid actor UUID, live secret kind and a <=64 KiB secret; invalid/mismatched requests return 400, missing service token returns 401. Vault's existing encrypted versioned storage and redacted audit log are reused.
- Added Deno helpers to save/revoke scoped secrets from Edge Functions without Supabase Vault or DB secret values. Unit tests cover request shape, actor/key validation, revocation, worker authentication and cross-capability prefix rejection.
- T2 at exact final main SHA bce87c463e1ff73d7550b8cbcf8b3418a7f65bee: worker + Central Vault tests 18/18 PASS; targeted ESLint PASS; Deno check PASS; npm run typecheck PASS; npm run build PASS (exit 0, prerendered / with local Worker HTTP 200); git diff --check PASS; worktree clean.
- T3/T4/T5 production acceptance is not claimed. No Cloudflare deployment, Supabase Edge Function deployment, DB migration, authenticated service-token runtime mutation, OAuth integration, provider activation, email send, payment, or live operation occurred.
- Remaining P0: live-destination-oauth still calls legacy secret-returning RPCs; migrate it and the related PKCE/token/relay/target data model to Central Vault before declaring provider credential migration complete.


## 2026-12-31 — Founder-approved full production readiness programme recorded

Added [PRODUCTION_READINESS_PROGRAM_2026-12-31.md](./PRODUCTION_READINESS_PROGRAM_2026-12-31.md) as the canonical implementation scope for the complete screenshot-led production-readiness audit. It extends existing governance, product specifications, ADRs, domain contracts, Obi journey, provider fabric and verification protocol; no historical scope was removed. Recorded PRP-00 through PRP-13 covering baseline reconciliation, Vault/API defects, Creator Management authorization, Admin route/control-plane wiring, authentication, universal asset upload and secure optional URL ingestion, responsive/accessibility, viewer, creator/Studio, Admin operations, Zod/forms/copy, live/commerce/provider certification, PWA/native/desktop parity and final independent release certification. Bound provider/vendor agnosticism, runtime swappability/removability, no hardcoding, no production mocks/placeholders, Cloudflare-only deployment, main-only work, migration/live DB safety and existing safety locks. Baseline verdict remains NO-GO; findings must be revalidated. Documentation update only; no code, database, provider activation or deployment changes. Programme creation commit: `33d73f3c1e497b907a57f2d0162698cc6e6c08c5`.


## 2026-12-31 — Control index and current source-of-truth overlay synchronized

Published [SOURCE_OF_TRUTH_RECONCILIATION_2026-12-31.md](./SOURCE_OF_TRUTH_RECONCILIATION_2026-12-31.md) as the current status overlay and updated [CONTROL_INDEX.md](./CONTROL_INDEX.md) to point to it. Reaffirmed the application audit baseline SHA `317317a827811014509f290253587448651e461b` and distinguished it from documentation-only commits. The production-readiness programme and existing controls remain additive; no application code, DB, provider or deployment changes were made. Source overlay commit: `406be27d3e7d7bfbcc1b335efefaa18dab59ea64`; index synchronization commit: `ae844016ac3488e24e99a828e54ee715a68ce081`; overlay metadata correction commit: `16457f2c9fd78a2d3aa206b3875cd4653af7b716`.

## GOV-PRP-EXPANSION-2026-12-31 — Founder scope expansion
- **Date:** 2026-12-31.
- **Status:** CONTROL DOCUMENTATION UPDATED; application implementation NOT VERIFIED.
- **Requirements:** Twitch/Kick/YouTube Live/TikTok LIVE capability parity while retaining DeGame's existing features; Monzo-inspired premium clarity with responsive bento UI/UX and platform-wide copy cleanup; WordPress-class first-party Admin CMS/control plane targeting ≥90% routine no-code management; UUID-addressable CRUD/resource lifecycle; governed God Mode.
- **Artifacts extended:** ADR_REGISTER (ADR-027), COMPETITOR_BENCHMARK, DESIGN_SYSTEM_PREMIERE_NIGHT, MASTER_PRODUCT_SPEC, PRODUCTION_READINESS_PROGRAM (PRP-14–16), MASTER_PROMPT, QUEUE (DEG-PRP-14A–16C), ROADMAP, CONTROL_INDEX, SOURCE_OF_TRUTH_RECONCILIATION, STATE and NAV_MAP.
- **Preservation:** prior requirements, history, domain contracts, audit evidence, migration evidence and release gates retained. No production DDL/data mutation, provider activation, secret change, source implementation or deployment is claimed.
- **Architecture:** one canonical system per domain; vendors/providers/database/hosting behind DeGame-owned typed runtime-swappable adapters; no hardcoded vendors, credentials, URLs, IDs or environment endpoints; no duplicate CMS/provider/media/identity/wallet/ticket systems.
- **Security:** God Mode is not a bypass; server-side RBAC/ABAC, tenant/object scope, step-up auth, time-bound elevation, reason capture, immutable audit, dual control and rollback.
- **Next cursor:** re-read current main; PRP-00 revalidation, then existing PRP-01/02 runtime and Creator Management stabilization. PRP-14–16 are dependency-ordered and do not bypass safety gates. Production remains NO-GO.


## 2026-12-31 — Twitch × Kick product-control reconciliation (documentation only)

- Added `docs/product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md` — complete capability inventory, screen inventory, 30 DG-TK E2E journeys and acceptance rules.
- Added `docs/governance/TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md` — additive scope/architecture reconciliation and PRP-17 control authority.
- Added `docs/governance/PRP-17_TWITCH_KICK_QUEUE_ADDENDUM.md` — PRP-17A–17K implementation work packages.
- Added cross-links to CONTROL_INDEX, STATE and ROADMAP. The NAV_MAP was intentionally not changed because no new route/API/schema/provider/runtime topology was verified.
- GitHub main commits: blueprint `e889d059da471ce92e99f513e076f5a6133c9e0d`; control overlay `ff44f98e2d6032f0c26b2e047209c864fcb86c5c`; queue addendum `79633ea98a11971955062118906a8f1848f3fd72`.
- Status: documentation and scope reconciliation only. No product source code, schema, migration, provider, secret, payment, deployment or runtime was changed or certified. PRP-17 remains OPEN / NOT IMPLEMENTED AS A WHOLE.


## 2026-12-31 — Master control cross-link completion

- Cross-linked the Twitch × Kick blueprint from `docs/product/MASTER_PRODUCT_SPEC.md` (commit `cfe7ecd81cfccd394bf6ad452675e92c94159e4d`), `docs/product/COMPETITOR_BENCHMARK.md` (commit `40275f257f522c4eeb1c5cc3e20da63d83989c18`) and `docs/MASTER_PROMPT.md` (commit `70691f61d88077c9339501d445244427b61423c3`).
- Finalized overlay cross-reference (commit `e5fcb6f40e7e6af5f761f4a0234bf1c5787db3d6`).
- Read back all ten changed/new control files from `main`; all expected blueprint/PRP-17 references are present. The final write in this pass is the overlay commit above; later state/ledger writes will advance main again.
- No source implementation or runtime verification was performed.


## 2026-12-31 — Existing ordered queue cross-link

- Updated existing `docs/governance/QUEUE.md` to point to PRP-17A–17K and its detailed acceptance contract. Commit: `b4aba3c9670f19e21f4b6bf081610410576efd2b`.
- This preserves the existing Obi queue and all prior tasks; it adds a linked scope extension rather than replacing or reordering historical work.


## 2026-12-31 — Twitch × Kick second-pass completeness reconciliation (documentation only)

- Re-read the complete founder-supplied Twitch × Kick research against the existing PRP-17 blueprint, overlay, queue and master controls.
- Extended `docs/product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md` with mandatory §9.1–§9.11 detail and supplemental acceptance checks. Blueprint commit: `510d4f9b96119fb4ca5972a48e7031b86dfac7e7`.
- Extended `docs/governance/TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md` and `PRP-17_TWITCH_KICK_QUEUE_ADDENDUM.md` with row-level completeness requirements. Commits: `6e21d6a154d69ecddc3d32d98431cfd23445391a`, `0aba4854142b4fb273da5961a89a2e9d2c2f1efe`.
- Synchronized Master Product Specification, Competitor Benchmark, QUEUE, STATE and Control Index with the second-pass acceptance authority.
- No source implementation, schema/migration, provider activation, secrets, payment/payout operation, deployment or runtime certification occurred. PRP-17 remains OPEN / NOT IMPLEMENTED AS A WHOLE. NAV_MAP intentionally unchanged because no runtime topology was verified.


## 2026-12-31 — Twitch × Kick final completeness recheck (documentation only)

- Added `docs/governance/TWITCH_KICK_FINAL_RECHECK_2026-12-31.md` with final findings FRC-01–FRC-07 and the DG-LIVE-EXT-01–11 → PRP-17A–N crosswalk.
- Extended the PRP-17 addendum with PRP-17L external integrations, PRP-17M public marketing/help/creator education and PRP-17N cross-cutting assurance.
- Updated the blueprint with final cross-document precedence and Page terminology; synchronized QUEUE, ROADMAP, STATE and CONTROL_INDEX.
- Preserved all DG-TK-01–30 journeys, Obi 22-step, 17-screen/82-route, PRP-00–PRP-16, accepted ADRs, integration security requirements and release gates. Bigo Live and YouTube research unchanged.
- No application source, schema/migration, provider/secret, payment, production data, runtime or deployment changed. NAV_MAP intentionally unchanged because no verified topology change occurred.
- **Status:** documentation gaps FRC-01–FRC-07 resolved; product implementation remains NOT CERTIFIED and PRP-17 remains OPEN / NOT IMPLEMENTED AS A WHOLE.

## 2026-12-31 — ADR-028 deployment portability and API-first execution rule

- Added accepted ADR-028 at `docs/architecture/ADR-028-DEPLOYMENT-PLATFORM-PORTABILITY.md` (commit `edb7af232544430338743ed3da69d32e5198a87d`).
- Registered the decision in `ADR_REGISTER.md` (commit `106902552aae397bb7a2495ca02354e546793c69`), linked it from `CONTROL_INDEX.md` (commit `2d00c2932deb07f81b8c96fbb1e1bbfd6de9170a`) and made it binding in `docs/MASTER_PROMPT.md` (commit `e649f038cbc85df6ea4e78aba02b54374827848`).
- Added DEG-DEP-001 as a TODO implementation item in `QUEUE.md`; its implementation remains open and must follow ADR-017 evidence requirements.
- Exact-main read-back verified the ADR and its references in the four control documents. No application source, runtime, database, credentials, provider activation or deployment was changed. No tests/builds were run because this was a governance-only change.
- Vercel sandbox was intentionally not resumed: GitHub API access was sufficient, and no filesystem/local-runtime task required checkout.

## 2026-12-31 — DEG-VAULT-DP-001: signed Central Vault workload access and creator isolation

- Reconciled the resumed existing `degame-main-workspace` sandbox with current GitHub `main`; preserved the existing in-progress changes and used one-file-per-commit discipline.
- GitHub main commits: `405923a61e521e6613900245bb43c3dad5daaeb4` (actor-bound HMAC worker route/storage isolation), `6867074a99c8aae2d28ea53bbf6864420dd8c3be` (actor-isolation and compatibility tests), `ff71bbe024753258347a4661f283b493ac718fdf` (HMAC Deno client), `66a86fd01fc2ad221aafe4483ae182e414a65fa7` (signed creator-resolution tests), and `35d4a7bc5eb40f5a3bb64d6d36ab10922b847db8` (runtime HMAC-key selection). Each commit changes one file and carries `[skip vercel]`.
- HMAC assertions bind the exact request-body hash, action, capability, provider key, secret kind, actor UUID, audience and short expiry. Creator-scoped storage keys include actor UUID. Cross-actor reads return no secret; global resolve cannot access creator namespaces. Raw static service-token header remains rejected. The old env name is only an HMAC-key alias.
- Evidence: `npx tsx --test src/worker/index.test.ts supabase/functions/_shared/central-vault.test.ts` — 27/27; targeted ESLint — pass; `npm run typecheck` — pass; targeted `tsc` for shared Central Vault client — pass; `npm run build` — EXIT=0; `git diff --check` — pass.
- Cloudflare API read-only secret inventory for `degame-api` returned `CENTRAL_VAULT_KEY` and `DEGAME_VAULT_SERVICE_TOKEN`; secret values were not accessed. Supabase API read-only inventory reported `live-destination-oauth` ACTIVE version 49; its secret metadata was not exposed by the connector.
- No migrations, database writes, secrets, provider modes, payments, Edge Functions, Workers or production deployments were changed. Next step remains live-destination-oauth metadata-only migration and integration, which requires explicit approval.


## 2026-12-31 — DEG-VAULT-DP-002 signed workload consumer cutover

- Migrated remaining shared Central Vault workload resolver consumers to the HMAC assertion contract. Source commits on main: `30d95162` (`live-stream-webhook`), `23c3f1d0` (`platform-ai`), `0ffe41d8` (`media-provider-control`), `3cecbd17` (`email-admin-management`), `668b17b7` (`authorize-live-playback`), `59e63fab` (`ai-concierge`), and `16af1962` (`admin-provider-control` static-header removal).
- Completed email dispatch HMAC resolver migration in `da81d1a663944d1c17811f631008bd08ea41ba5f`; corrected admin HMAC diagnostics in `0ebb99d734214b57ff35620e901f69a42a4abbbf); added regression tests in `1c325c4bc45c8ef407f2abd61f540566b560f02c`.
- Admin Vault control-plane calls continue to use the authenticated admin JWT. Workload calls use signed HMAC assertions. `DEGAME_VAULT_SERVICE_TOKEN` remains only a temporary HMAC signing-key environment alias, never a bearer header. Email dispatch no longer accepts a caller-selected API URL.
- Verification at exact source HEAD `1c325c4bc45c8ef407f2abd61f540566b560f02c`: Deno check passed for 8 Edge Functions; 10/10 Central Vault and consumer tests passed; targeted ESLint passed; root TypeScript passed; `git diff --check` passed. Production build had passed earlier in the same source sequence before the final admin diagnostics-only adjustment.
- No Supabase Edge Function was deployed; no production DDL, secret read/rotation, provider activation, payment enablement or Cloudflare deployment occurred.
- Current canonical Supabase project status read as `ACTIVE_HEALTHY`. Last-24-hour unified logs showed zero 5xx/timeouts in the filtered query. Direct Auth health was not certified: the sandbox request lacked an API key and returned 401.
- Remaining in-progress item: `live-destination-oauth` still uses legacy secret-returning Supabase Vault RPCs, and the live database has no OAuth state/connection/session-target tables. The old migration drafts are not applied. A new forward-only metadata-only migration and Central Vault token/PKCE/session secret integration remain required. No isolated PostgreSQL engine is installed in the resumed sandbox (no Docker/Podman/`psql`/`pg_ctl`), so production DDL and function deployment remain blocked pending isolated migration validation and exact runtime acceptance.

 
## 2026-12-31 — DEG-PRP-02A/B Creator Management access boundary

- Read-only live database evidence: `studio_accounts` RLS enabled; FORCE RLS false; authenticated table-level SELECT/INSERT/UPDATE/DELETE all false; service_role SELECT and UPDATE true. Existing policies include owner read/insert/resubmit, super-admin manage, and super/platform-admin review SELECT. No DDL or grants changed.
- Read-only live function inspection confirmed `review_studio_account(uuid,text,text)` is SECURITY DEFINER with authenticated EXECUTE. It requires super_admin/platform_admin, a 10–1000 character reason, prevents self-review, requires the applicant's creator identity role, checks business rights declaration and owned non-archived CAC storage object, restricts state transitions to pending/rejected, and inserts an audit log.
- Source commits: `e4121d57ba3527ac52f4453ba0990fc9456d6756`, `fd282bd49fc402cc0f356c43fb2333ee0ff9d21b`, `1207bc9cf71b1ce8cfb020f80f74ffc0edd0801c`, `1e9e27835c492bcf53058a2b7977faa62db97d74`, `e6b4b6ed4bad970b29334d60b010edbd9fbf5e91`, `056f3008127acb31671bb6b8e448f5d5972d2f7e`, `5baac55cd87552c0c9aceb4b5e80d0432d1bdfe9`, `094c5d3743d601dc4fb2ba7ef81cc6b719728db2`.
- Deployed `admin-studio-management` Edge Function v1, JWT verification true, deployed bundle SHA-256 `b0b1560ab1f65f205031d0e675a317d4ddc38c298cf92454d60987fe63fb45db`; exact entrypoint/shared helper read-back passed. Unauthenticated POST returned HTTP 401.
- T1 verification: Deno check PASS; 5/5 targeted unit/contract tests PASS; ESLint PASS; root TypeScript PASS; production build EXIT=0; diff check PASS. No migration, DDL, role grants or secret changes.
- T2 remains PARTIAL: authenticated super/platform admin success, non-admin 403 and signed CAC document retrieval/review E2E were not executed because no authorized test JWT/session was available. Do not label LIVE-VERIFIED.


## 2026-12-31 — DEG-PRP-03A local implementation

- Added canonical Admin route/permission/navigation registry and registry-driven Admin sidebar.
- Added route inventory and mobile drawer regression tests. T1 results recorded in QUEUE.md.
- Local main commits: a3416ca2, a32345e7, d3197d44, 6859562b.
- Remote synchronization is unconfirmed and must be completed before treating this work as integrated. No deployment or production schema change was performed in this slice.

## 2026-12-31 — DEG-PRP-03B Admin mobile drawer accessibility

- `6eed43bc` — `src/components/admin/AdminLayout.tsx`: both mobile Admin drawer dialogs now include screen-reader-only `SheetTitle` and `SheetDescription`; existing menu trigger and close-on-navigation behavior preserved.
- `6cff3e55` — `src/lib/admin/adminRouteRegistry.test.ts`: regression test covers both drawer instances, accessible dialog naming/description, menu trigger label and navigation close callback.
- T1 evidence: `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` (6 passed, 0 failed); `npx eslint src/components/admin/AdminLayout.tsx src/lib/admin/adminRouteRegistry.test.ts` (PASS); `npm run typecheck` (PASS); `git diff --check` (PASS).
- T2: browser/mobile runtime and assistive-technology verification NOT TESTED. No claim of full mobile acceptance.
- GitHub push is BLOCKED by missing GitHub CLI credentials in the resumed sandbox. Local commits preserved; remote main not mutated by this attempt. No production or database action.

## 2026-12-31 — PRP-03B production build verification

- Exact local HEAD at build: `3d27c5ec8d0eceaab24e15ae679f77429e4f9f15`.
- Command: `npm run build` — exit code 0. Read-back: `dist/server/index.mjs` exists (80 KB).
- Scope: T1 build evidence for the current Admin shell changes. Browser/mobile T2 and authenticated Admin positive/negative workflows remain NOT TESTED; no runtime deployment or production change.

## 2026-12-31 — Main divergence read-back and sync gate

- GitHub API `branches/main` read-back: `a81ed4dfae786e1f0d237ee92a075520c13a2520`.
- Local `main` before correction: `513c3f0e5d8da2ddf51fa0411c5ea8500029f928`; common ancestor `e9f42e5939a1075cc63d76f38907ac08e5102f10`; `git rev-list --left-right --count <remote>...<local>` = `18 17`.
- Diff summary against remote main: 10 files differ across governance, Admin registry/sidebar/tests, Auth and the local Obi tracker. Do not assume local commits are already remote or that local is a safe fast-forward push.
- Push attempt failed because GitHub CLI has no authenticated host in this resumed sandbox. No force-push, reset, history rewrite or blind cherry-pick was performed. Remote write and PRP-03B integration remain BLOCKED pending deliberate reconciliation and authenticated write access.

## 2026-12-31 — Autonomous batch continuation: Admin control plane and auth form

**Baseline:** fast-forwarded local `main` from `624a1e44` to `dafd2df6`; working tree was clean before implementation. No branch switch, reset, force-push or production deployment.

### Source commits

- `84d8795c` — add Admin route registry invariant tests (unique IDs, valid layout/index path pairs, route-file existence, alias targets, explicit owner/guard).
- `900c4257` — make Admin sidebar navigation consume `ADMIN_NAVIGATION_SECTIONS` instead of a separate hardcoded section list.
- `dba34ba0` / `04e95a91` — add canonical route-active matching and targeted tests for trailing slash and sibling-prefix behavior.
- `df8ab55f` — use canonical route-active matching in Admin sidebar.
- `91223cd9` — test internal navigation-to-route coverage.
- `2196f98f` / `41416fbe` — ensure the Admin dashboard item does not become active on every nested Admin route; regression test added.
- `89f4e89d` — test Admin/God Mode privileged guard coverage.
- `b932976b` — add browser autofill and required-field semantics to Auth name/email/password/confirmation inputs.
- `aede1c45` — test navigation section order and duplicate destinations.

### Verification evidence

- `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts`: **9 passed, 0 failed**.
- `npx eslint src/lib/admin/adminRouteRegistry.test.ts`: PASS.
- `npx eslint src/components/admin/AdminSidebar.tsx`: PASS.
- `npx eslint src/pages/Auth.tsx`: PASS.
- `npm run typecheck`: PASS after Admin sidebar and Auth changes.
- `git diff --check`: PASS.
- Full `npm run build`: attempted but NOT VERIFIED. The sandbox retained an orphaned local Wrangler/workerd prerender child; no `dist/server/index.mjs` artifact was produced. Do not infer build success.
- Browser E2E and exact deployed-runtime T2: NOT RUN.

### Security and release boundary

- Read-only Supabase SQL against canonical project `dxijsbbdtwtbwdaajiyn` returned no `public.live_destination_%` tables and no definitions for the legacy OAuth state/provider-secret/connection-secret RPCs. No schema or migration mutation was made.
- PRP-01 / DEG-VAULT-DP-002 remains blocked: Central Vault currently has creator-scoped secret save/resolve/revoke contracts; platform ownership for provider OAuth client credentials is not accepted. Do not use a creator UUID as a substitute platform principal.
- No production DDL/DML, migration application, secret read/write/rotation, provider activation, Edge Function deployment, Worker deployment, payment, payout, DNS or production configuration change.
- PRP-02A/B positive Admin E2E remains unavailable without an authorized Admin test identity. PRP-03 and PRP-04 are PARTIALLY_IMPLEMENTED / UNVERIFIED, not certified.

## 2026-12-31 — Batch push confirmation

- The 15-commit batch (11 source/test commits plus QUEUE, STATE, LEDGER and NAV_MAP records) was pushed directly to GitHub `main` using the authenticated `mrrightconcept` session.
- Remote read-back matched local HEAD at `4046fa14d257c3ab1cb003f7bff9b6ab6c1e07b1`; branch was clean and equal to `origin/main` at verification time.
- A subsequent STATE correction commit records the successful push and exact read-back. No matching GitHub Actions run was returned for the batch HEAD; latest visible DeGame Live CI runs were on earlier commits. Exact-commit CI remains outstanding.
- No production deployment or database/provider mutation occurred.


### PRP-03C — Admin registry-to-router parity guard (2026-12-31)

- **Status:** PARTIALLY_COMPLETED. T1 static regression evidence passes; T2 authenticated Admin workflow and real runtime authorization are NOT TESTED. PRP-03 remains IN_PROGRESS.
- Added a regression test that reads every registered Admin route module, extracts its literal TanStack `createFileRoute` path, and compares it with the canonical registry path after trailing-slash normalization. This prevents registry/route-tree drift; it does not certify page data/actions or server authorization.
- Changed: `src/lib/admin/adminRouteRegistry.test.ts`.
- Evidence: `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` — 12/12 PASS; targeted ESLint — PASS; `npm run typecheck` — PASS; `npm run build` — exit 0; `git diff --check` — PASS. Existing build warnings: chunk size and upstream TanStack module-level directives.
- T3/PG: NOT APPLICABLE; no database contract/schema changed. T4: static route declaration regression test only. T5: authenticated browser/runtime journey NOT TESTED.
- No database, migration, provider, secret, payment, deployment or production runtime changes.
- Next: PRP-03D — route-to-data/action/authorization and loading/empty/error/retry evidence for operational Admin routes.


### PRP-03D — Admin authorization lookup recovery state (2026-12-31)

- **Status:** PARTIALLY_COMPLETED. T1 source/lint/typecheck evidence passes; T2 authenticated role-denial and transient-service-failure browser tests NOT TESTED. PRP-03 remains IN_PROGRESS.
- Changed `src/components/auth/ProtectedAdminRoute.tsx`: distinguish a failed administrator-role lookup from a confirmed non-admin result. A failed lookup now renders an accessible fail-closed alert with a retry action; it does not silently redirect the administrator away. Retry re-runs the same server-backed Supabase role query, disables while fetching, and does not grant access. Confirmed non-admin remains redirected.
- Verification: targeted ESLint PASS; `npx tsx --test src/lib/admin/adminRouteRegistry.test.ts` — 12/12 PASS; `npm run typecheck` PASS; `git diff --check` PASS. Production build from preceding PRP-03C source baseline passed; not rerun after this isolated guard UI change.
- No schema/RLS/policy change, no database mutation, no provider/payment/secret/deployment change. The client role lookup is still not a substitute for server-side authorization on each protected operation; that mapping remains open.
- T1: PARTIAL PASS. T2: NOT TESTED. Next: PRP-03D remaining route-to-data/action/server-authorization mapping and positive/negative browser proof.

### PRP-03E — Admin route guard/feature-gate parity — 2026-12-31

- Added a registry-driven regression test to `src/lib/admin/adminRouteRegistry.test.ts` that checks each registered route module for its declared `ProtectedAdminRoute`/`ProtectedGodmodeRoute` boundary and matching `FeatureGate` key. Redirect/NotFound routes and inherited Outlet layouts are explicitly treated as such.
- Verification: targeted test 13/13 PASS; targeted ESLint PASS; application typecheck PASS; `git diff --check` PASS.
- Scope limitation: no page-level data/action/server authorization proof or authenticated browser journey was produced. PRP-03 remains IN PROGRESS. No DB, migration, provider, secret, payment, deployment or production mutation.


## 2026-12-31 — ADR-017 amended: risk-proportionate verification

- Founder directed amendment to remove the blanket T1–T5 + PostgreSQL stop-the-line requirement after every slice.
- New rule: T1 for code read-back; T2 proportionate to executable changes; T3/PG mandatory only for database-affecting contracts; T4 for affected behavior/security; T5 for changed runtime journeys when available.
- Blocked work blocks only real dependents; unrelated development continues. `VERIFIED` requires all applicable checks; `PRODUCTION-CERTIFIED` remains separate. Production DDL, deployment, financial/provider activation and destructive actions remain approval-gated.
- Governance documents updated: ADR_REGISTER, standalone ADR-017, VERIFICATION_PROTOCOL, AGENTS, MASTER_PROMPT, ADR-024, CONTROL_INDEX and NAV_MAP.
- This amendment changes verification workflow, not product completion status or production readiness.


## 2026-12-31 — Admin authorization source-contract slices

- `0cde67b5` — `test(admin): enforce payout endpoint authorization contract`; added three source-contract tests for bearer authentication, persisted super_admin lookup ordering/fail-closed behavior, and Zod action validation. 3/3 pass.
- `4a3b96b3` — `test(admin): cover sensitive function role boundaries`; added four source-contract tests covering platform control, provider control, live takedown and creator verification. 4/4 pass.
- Verification for both commits: targeted ESLint PASS; `npm run typecheck` PASS; `git diff --check` PASS.
- Risk/disposition: application authorization-sensitive static regression coverage; PARTIALLY VERIFIED only. No live identity tests or runtime calls performed. T3/PG NOT APPLICABLE. No production mutation, provider activation, payment activation or deployment.

| 2026-12-31 | Live signaling envelope validation | Hardened required identifiers and timestamp parsing; explicit null payload remains valid. | `src/lib/live/signaling.ts`, `src/lib/live/signaling.test.ts` | 6/6 tests; targeted ESLint; app typecheck; diff check PASS | Parser-only; runtime transport/SFU NOT TESTED |

| 2026-12-31 | SFU health/readiness fail-closed validation | Reject blank identity and non-finite/out-of-range TTL; test readiness gates and health contract. | `src/lib/live/readiness.ts`, `src/lib/live/readiness.test.ts` | 13/13 focused live tests; targeted ESLint; app typecheck; diff check PASS | Runtime SFU/signature verification NOT TESTED |


### 2026-12-31 — DEG-LIVE-SFU-003

- `src/lib/live/sfu-health.server.ts`: added `redirect: "error"` and `cache: "no-store"` to the authenticated SFU health request.
- `src/lib/live/sfu-health.server.test.ts`: 2 tests cover request target/auth headers/options and fail-closed redirect handling.
- Evidence: focused tests 2/2 PASS; targeted ESLint PASS; `npm run typecheck` PASS; `git diff --check` PASS.
- T3 NOT APPLICABLE; no persistence/schema contract changed. T5 NOT TESTED; no live SFU contacted.
- Commits: `faaf31295a4931bd6441fdd510b80decb312628c`, `ca9ec5beb0bef058f6f5486501d2add2ff087f5b`.

### 2026-12-31 — DEG-LIVE-SFU-004

- `src/lib/live/sfu-health.server.ts`: enforce 16 KiB streamed response cap and safe JSON parsing for the authenticated SFU health probe.
- `src/lib/live/sfu-health.server.test.ts`: tests for declared oversize, streamed oversize and malformed JSON; combined live suite 18/18 PASS.
- Targeted ESLint, application typecheck and `git diff --check` PASS. T3 NOT APPLICABLE (no persistence/schema changes); T5 NOT TESTED (no live SFU contacted).

### 2026-12-31 — DEG-LIVE-SIGNAL-002

- `src/lib/live/signaling.ts`: enforce 256-character identifiers and 64 KiB JSON payload limit; reject non-serializable payloads.
- `src/lib/live/signaling.test.ts`: added oversized identifier/payload and circular payload regression tests. Focused signaling suite 9/9 PASS; targeted ESLint, app typecheck and diff check PASS.
- T3 NOT APPLICABLE (no persistence changes); T5 NOT TESTED (no authenticated socket runtime).

| 2026-12-31 | DEG-LIVE-ORCH-001 | `src/server/live/native-live-orchestration.test.ts` | Private provisioning compensation + emergency takedown failure isolation | IMPLEMENTED / PARTIALLY VERIFIED | 30/30 focused live tests; targeted ESLint; application typecheck; diff check | T1/T2 PASS; T3 N/A; helper-level T4 PASS; T5 NOT TESTED | No running SFU, production persistence, durable idempotency proof or public broadcast certification. Public LIVE NO-GO. | `923999c2` and follow-on governance commits |
| 2026-12-31 | DEG-LIVE-SIGNAL-002 | Outbound LiveSignalClient envelope validation | IMPLEMENTED / PARTIALLY VERIFIED | 12/12 signaling tests; ESLint, typecheck, diff check PASS; runtime transport NOT TESTED |
| 2026-12-31 | DEG-LIVE-TOKEN-001 | Signaling grant adapter preflight validation | IMPLEMENTED / PARTIALLY VERIFIED | Adapter contract tests and focused live suite PASS; ESLint, typecheck, diff check PASS; runtime/SFU verification NOT TESTED |
| 2026-12-31 | DEG-LIVE-TOKEN-002 | EdDSA grant signing contract | IMPLEMENTED / PARTIALLY VERIFIED | 5/5 adapter tests; independent Ed25519 signature and claim verification; ESLint, typecheck, diff check PASS | T1/T2 PASS; T3 N/A; deployed SFU verifier/revocation/runtime NOT TESTED | Control-plane signing is verified only; Public LIVE NO-GO. |
| 2026-12-31 | DEG-LIVE-SFU-TOKEN-001 | Native SFU EdDSA claim validation hardening | IMPLEMENTED / PARTIALLY VERIFIED | Native media tests 12/12; service typecheck and diff check PASS | T1/T2 PASS; T3 N/A; deployed verifier/key distribution and multi-node revocation NOT TESTED | Local SFU verification only; Public LIVE NO-GO. |
| 2026-12-31 | DEG-LIVE-JOIN-ROLLBACK-001 | Native SFU participant join compensation | IMPLEMENTED / PARTIALLY VERIFIED | 13/13 native media tests; service typecheck, ESLint and diff check PASS | T1/T2 PASS; T3 N/A; distributed replay and deployed runtime NOT TESTED | Local join failure compensation only; Public LIVE NO-GO. |
| 2026-12-31 | DEG-LIVE-SOCKET-JOIN-ORDER-001 | Gate WebSocket signaling on participant join | IMPLEMENTED / PARTIALLY VERIFIED | 13/13 native media tests; service typecheck, ESLint and diff check PASS | T1/T2 PASS; no DB contract changed; deployed runtime NOT TESTED | Public LIVE remains NO-GO. |

| 2026-12-31 | DEG-LIVE-JOIN-002 | Clean up a socket disconnect that occurs before grant-backed participant join settles | IMPLEMENTED / LOCALLY VERIFIED | Native media integration suite; service typecheck; targeted ESLint; diff check PASS | Local delayed-join/disconnect cleanup tested; deployed SFU NOT TESTED | 01ddf850 |
| 2026-12-31 | DEG-LIVE-JOIN-003 | Prove participant transport cleanup after disconnect during pending join | IMPLEMENTED / LOCALLY VERIFIED | Native media integration suite 19/19 final batch; peer close and subscriber count zero asserted | Local runtime only; multi-node state NOT TESTED | 8869eae0 |
| 2026-12-31 | DEG-LIVE-RATE-001 | Add a monotonic token-bucket signaling rate limiter | IMPLEMENTED / LOCALLY VERIFIED | Deterministic limiter tests; final native media suite 19/19 | Per-connection only; distributed/IP-level limits NOT IMPLEMENTED | 3e67ebe7 |
| 2026-12-31 | DEG-LIVE-RATE-002 | Cover burst, refill, cap, clock rollback, retry and invalid options | IMPLEMENTED / LOCALLY VERIFIED | 6/6 limiter tests; final native media suite 19/19 | Unit contract only until server integration | 42cd6761 |
| 2026-12-31 | DEG-LIVE-RATE-003 | Apply rate limiting and bound inbound signaling dispatch | IMPLEMENTED / LOCALLY VERIFIED | Native WebSocket burst integration; service typecheck; ESLint; diff check PASS | Local node only; distributed admission NOT TESTED | 66cfad0c |
| 2026-12-31 | DEG-LIVE-RATE-004 | Verify WebSocket burst rejection with close code 4429 | IMPLEMENTED / LOCALLY VERIFIED | Native media integration suite; final suite 19/19 | Local service integration only | c5aac975 |
| 2026-12-31 | DEG-LIVE-RATE-005 | Validate runtime-configurable signaling burst/refill thresholds | IMPLEMENTED / LOCALLY VERIFIED | Config defaults/custom values/invalid values tested; typecheck PASS | Runtime deployment configuration NOT changed | 7fc0ec3d |
| 2026-12-31 | DEG-LIVE-RATE-006 | Wire validated rate thresholds into the native WebSocket server | IMPLEMENTED / LOCALLY VERIFIED | Native service typecheck, ESLint and final 19/19 suite PASS | Deployed node NOT TESTED | de1c73a2 |
| 2026-12-31 | DEG-LIVE-RATE-007 | Test rate-limit configuration and invalid values | IMPLEMENTED / LOCALLY VERIFIED | Final config and native service suite PASS; initial test-isolation failure corrected in 92f41cd5 | No production configuration changed | 5413f7f0; correction 92f41cd5 |
| 2026-12-31 | DEG-LIVE-RATE-008 | Document signaling admission thresholds and node-local limitation | IMPLEMENTED | README configuration and limitations recorded; diff check PASS | Documentation only | 9cc99a4c |
| 2026-12-31 | DEG-LIVE-SIGNAL-003 | Fail closed on invalid/unsupported signaling envelopes | IMPLEMENTED / LOCALLY VERIFIED | Server typecheck/ESLint; integration rejection test added | Negotiation/device compatibility on deployed SFU NOT TESTED | 938e23f1 |
| 2026-12-31 | DEG-LIVE-SIGNAL-004 | Prove invalid participant/session envelope closes with 4400 | IMPLEMENTED / LOCALLY VERIFIED | Native media integration suite; final 19/19 PASS | Deployed runtime NOT TESTED | 227915b2 |
| 2026-12-31 | DEG-LIVE-QUEUE-001 | Add validated runtime configuration for maximum pending signaling messages | IMPLEMENTED / LOCALLY VERIFIED | Defaults/custom/invalid bounds tested; native typecheck PASS | Production runtime config NOT changed | f170e8b6 |
| 2026-12-31 | DEG-LIVE-QUEUE-002 | Enforce configured per-socket pending message bound | IMPLEMENTED / LOCALLY VERIFIED | Native service typecheck/ESLint; final suite 19/19 | Distributed queue coordination NOT IMPLEMENTED | d829b6d3 |
| 2026-12-31 | DEG-LIVE-QUEUE-003 | Test pending signaling queue configuration | IMPLEMENTED / LOCALLY VERIFIED | Native config and service suite PASS | No production config mutation | f99a4713 |
| 2026-12-31 | DEG-LIVE-QUEUE-004 | Verify queue overflow closes 4429 and cleans up pending join | IMPLEMENTED / LOCALLY VERIFIED | Local WebSocket overflow/join cleanup integration; final suite 19/19 | Multi-node queue and deployed runtime NOT TESTED | 8c86ca88 |
| 2026-12-31 | DEG-LIVE-QUEUE-005 | Document bounded queue configuration and limitations | IMPLEMENTED | README updated; diff check PASS | Documentation only | 93a48ef9 |


## 2026-12-31 — DEG-PRP-03F–03X Admin route resilience and loading standardization

- **Disposition:** IMPLEMENTED / T1 VERIFIED for 19 source/test slices; PRP-03 overall remains IN PROGRESS.
- **Source commits (one file per commit):** 561be8fa (shared Admin error boundary); e2ac1d93 (failure recovery regression); 81309abc (accessible shared loading state); 65a8dcab (loading semantics regression); 5b0455a5 (dashboard); 8bb9dd93 (analytics); de0420e3 (creators); 8c2c58e4 (creator applications); 9de12848 (Studio applications); 0c047f88 (live); f6d64897 (screenings); 0b72218f (ticketing); c9921563 (tickets); 6bdb221f (users); 41d4aefc (payouts); 23fe104f (sales); 59cce32d (promo codes); 9e86987b (gifts); 0450d0d6 (route adoption regression).
- **Changed paths:** src/components/admin/AdminLayout.tsx; src/lib/admin/adminRouteRegistry.test.ts; 14 route modules under src/routes/admin/.
- **Evidence:** registry suite 16/16 PASS; targeted ESLint PASS; root typecheck PASS; production build EXIT 0; diff check PASS.
- **Risk/evidence boundary:** no DB contracts or persistence changes (T3 NOT APPLICABLE). Authenticated Admin browser/device and assistive-technology runtime proof NOT TESTED. Error-boundary regression is static source wiring evidence, not a browser fault-injection test.
- **Remaining:** 15 other Admin route modules retain legacy fallback markup; route-to-data/action/server-permission mapping, operational Admin E2E, authorized positive/negative roles and mobile runtime acceptance remain open. No production mutation/deployment. Public LIVE NO-GO.


### CI result — run 53041405337

- Exact run for the pushed main revision failed at the TanStack Start post-build prerender hook: Vite preview server could not start under nitro:preview. Earlier workflow steps (route generation, import inventory, lockfile validation, npm ci) passed.
- The same source revision passed local production build in the Vercel sandbox. CI cause is unconfirmed; keep the workflow failure open rather than attributing it to the source or calling CI green.


## PRP-03 Admin loading continuation — DEG-PRP-03Y01–03Y12 (2026-12-31)

- 5d9d30a9 — src/routes/admin/developer.tsx — shared AdminRouteLoading adoption.
- 6fdedc2c — src/routes/admin/filmmaker.tsx — shared AdminRouteLoading adoption.
- b03f6596 — src/routes/admin/godmode.tsx — shared AdminRouteLoading adoption.
- add0cd74 — src/routes/admin/marketplace.tsx — shared AdminRouteLoading adoption.
- 72482750 — src/routes/admin/monetization.tsx — shared AdminRouteLoading adoption.
- a35a9667 — src/routes/admin/ott.tsx — shared AdminRouteLoading adoption.
- 076f72cd — src/routes/admin/providers.tsx — shared AdminRouteLoading adoption.
- d67919fa — src/routes/admin/settings/brand-profiles.tsx — shared AdminRouteLoading adoption.
- ffc4a297 — src/routes/admin/settings/branding.tsx — shared AdminRouteLoading adoption.
- 22a59728 — src/routes/admin/settings/email.tsx — shared AdminRouteLoading adoption.
- e0031002 — src/routes/admin/settings/verification.tsx — shared AdminRouteLoading adoption.
- 339df287 — src/lib/admin/adminRouteRegistry.test.ts — regression coverage for all 11 route integrations.
- Verification at source HEAD 339df2874807ef9bace4b903174996c5250337aa: Admin registry suite 17/17 PASS; targeted ESLint PASS; npm run typecheck PASS; CI=true npm run build EXIT 0; git diff --check PASS.
- T3/PG NOT APPLICABLE; no DB contract changed. T5 authenticated Admin browser/device, screen-reader and action authorization E2E NOT TESTED. Four legacy route modules remain. PRP-03 remains IN_PROGRESS.
- CI run 53041405337 previously failed during Nitro prerender after Wrangler preview reported ready. Local CI=true build passes; root cause of the GitHub-only failure remains unconfirmed pending rerun.


### TanStack prerender preview-port CI recheck — 2026-12-31

- GitHub Actions 53044258588 — exact main source c9b9744d3c6b9bc53301508681de02cdb238bf0e — FAILED at Vite prerender preview startup.
- Failure detail: GetPortError; timeout waiting for ephemeral port 37401 after 20 retries at 500 ms. Setup, route generation, import inventory, lockfile check and npm ci passed.
- Run 53044253616 (push-triggered) was cancelled by concurrency when the manual run started.
- Local CI=true npm run build on the same source completed with exit 0 and prerendered one route. This does not satisfy GitHub CI.
- Root socket/bind cause remains unconfirmed. Next action: deterministic preview host/port configuration plus regression and exact-main rerun. CI gate remains open.


## 2026-12-31 — PRP-03 final Admin loading route slices

- `fad35ec9` — `src/routes/admin/settings/index.tsx`: shared AdminRouteLoading fallback.
- `c27ff687` — `src/routes/admin/support/index.tsx`: shared AdminRouteLoading fallback; ProtectedAdminRoute preserved.
- `91898dab` — `src/routes/admin/support/knowledgebase.tsx`: shared AdminRouteLoading fallback; ProtectedAdminRoute preserved.
- `d3d27ab4` — `src/routes/admin/xr.tsx`: shared AdminRouteLoading fallback; ProtectedAdminRoute and FeatureGate preserved.
- `442e59fc` — `src/lib/admin/adminRouteRegistry.test.ts`: regression coverage for the four final routes; Admin route registry suite 18/18 PASS.
- Four route ESLint checks PASS; test ESLint PASS; application typecheck PASS; CI=true production build EXIT 0; diff check PASS. Build reports memory working set >=90% of 4 GiB container, but exits successfully.
- T3/PG NOT APPLICABLE. T5 authenticated Admin runtime/device/screen-reader/action authorization NOT TESTED. This is route loading UI only.

### DEG-PRP-03Y preview host experiment
- `9272e089881e5673739f5729db31d7e08d6f5b99` — `vite.config.ts`: set Vite preview host to `127.0.0.1` for TanStack prerender's ephemeral preview server.
- Exact-main workflow run `53044689655` FAILED with `GetPortError: Timeout waiting for port 33901 after 20 retries with 500ms interval`. This experiment did not resolve the failure; do not claim CI recovery. Further diagnosis of TanStack/Vite ephemeral-port acquisition remains required.


### Exact-main TanStack CI run after PRP-03Z
- Run `53046416128` on exact SHA `685160e060cae9c201ca77477b7d97a19bd60d2a`: FAILED at `Verify TanStack production build and generate route tree`; nested cause `GetPortError: Timeout waiting for port 43619 after 20 retries with 500ms interval`.
- Checkout, Node setup, route generation, React Router import inventory, lockfile validation and npm ci passed. The loopback host setting did not resolve the failure. Local typecheck and CI build passed, but do not substitute for GitHub exact-main CI.


## 2027-01-01 — TanStack/Nitro CI recovery and main synchronization

- **Cause:** exact-main run `53157314271` showed the preview worker could not acquire its ephemeral port within Nitro's retry window because `npx wrangler` was downloading Wrangler on demand during prerender. The log showed the preview process became ready only after the port wait had timed out.
- **Fixes committed directly to `main`, one file per commit:** `349977097495ece310155361523464fecc40c078` (`tests/tanstack-preview-host.test.ts`); `43eaf327d376cf7d5b586c618f68a3c254e4d915` (workflow pins `HOST=localhost`); `dddb7977e339078713d96b754f53e02671ff32eb` (test covers pinned Wrangler); `06222485359255dce998cbcc1b194a5af0869435` (workflow preinstalls `wrangler@4.177.0` before prerender); `e425238172617845064967f9216921db0beebb3b` (lint-safe contract test and deterministic extraction); `fb2c533e3e60e51ca50b5857198734e3820a8e4a` (workflow reruns when the regression test changes).
- **Admin registry test:** commit `f17c3d35` adds a route-component resolution regression test to `src/lib/admin/adminRouteRegistry.test.ts`. Prior local evidence: 19/19 registry tests passed and TypeScript passed. This is static component resolution coverage only; PRP-03 remains IN_PROGRESS.
- **CI certification:** run `53158543916` (run 461), exact pushed main SHA `fb2c533e3e60e51ca50b5857198734e3820a8e4a`, SUCCESS. All configured stages passed: route generation, zero remaining direct React Router imports, lockfile validation, `npm ci`, pinned Wrangler install, preview-host contract, production build/prerender, typecheck, public viewer tests, Nitro SSR/PWA smoke, and TanStack navigation E2E.
- An earlier attempt `53157314271` failed at the build because Wrangler was not preinstalled; it is retained as historical failure evidence. The successful run after the fix is the current CI certification.
- Governance follow-up commits: `30e75049` updates `STATE.md`; `3290ca2b` updates `QUEUE.md`. NAV_MAP was not changed because this CI/runtime correction does not alter user-facing routes or navigation topology.
- **Safety:** no production DDL/DML, migration application/history repair, Supabase or Cloudflare deployment, payment/provider activation, or Public LIVE enablement. Overall release remains NO-GO; Paystack remains disabled.

## 2027-01-01 — PRP-01 Central Vault response-contract hardening

- **Implementation SHA:** `325be4db10dea53a0ad34ccf7ce42be2e97de544` (pushed to `main`).
- Added shared Zod contracts for Central Vault diagnostics and successful self-test responses; wired the Admin Provider Registry panel to validate unknown API payloads before rendering or unlocking test-email actions. Invalid/partial responses now fail closed with generic UI errors rather than being trusted through casts or exposing raw response text.
- Added contract tests for the Worker readiness shape, missing/unknown readiness values, and the self-test round-trip/cleanup requirements.
- **Commits:** `c7f835f9` (`src/lib/admin/providerVaultContracts.ts`), `a1320640` (`src/components/admin/ProviderRegistryPanel.tsx`), `325be4db` (`src/lib/admin/providerVaultContracts.test.ts`); one file per commit.
- **Verification:** contract + Worker suites **26/26 PASS**; targeted ESLint PASS; `npm run typecheck` PASS; `npm run build` EXIT 0; `git diff --check` PASS.
- **T1 disposition:** source-level response validation verified. No database, migration, provider, secret, deployment or production runtime mutation.
- **Not certified:** no exact-SHA GitHub Actions run was observed for `325be4db`; authenticated deployed Admin→Worker→Vault save/resolve/rotate/rollback/retire E2E, deployed Edge Function parity/configuration, unauthenticated browser denial and secret redaction in deployed logs remain NOT TESTED. `DEGAME_API_URL`/Central Vault runtime configuration and OAuth secret migration remain an explicit approval/configuration gate. PRP-01 remains IN_PROGRESS; PRP-00 baseline revalidation remains open. Paystack remains disabled; Public LIVE remains NO-GO.

## 2027-01-01 — PRP-00–03 continuation, deployed Admin services and source reconciliation

**Pushed code baseline:** `0c6042e6818840ddca3e5dac5d2920af56c5f10a` (`main`). Exact-SHA GitHub Actions run `53194621688` passed its lockfile/build job, generated route checks, TypeScript, viewer contracts, Nitro/PWA smoke and TanStack navigation E2E.

### Implementation commits in this continuation

- `01ae1289` — stabilized uncommitted E2E layout navigation checks.
- `521d18e4` — aligned navigation-stability E2E with the shipped `Discover` label.
- `294fc3b5`, `0d0dc2f0`, `460b7a9f`, `0ae9a024` — introduced analytics role-scope contracts, regression tests, server-side live aggregation and tenant-scope checks; subsequent review aligned the global Admin Analytics surface with the app's platform-admin role contract.
- `58ccca2f`, `618311d7`, `fafd20ea`, `c694c1b1` — aligned platform-admin role semantics, tested denial and aggregation contracts, and simplified bounded analytics reads.
- `0c6042e6` — added the Creator/Live Operations server-boundary regression test.

### Verification

- 39 targeted Node tests PASS across Admin route registry, analytics schemas/aggregation/endpoint and Creator Management service boundaries.
- Targeted ESLint PASS; application typecheck PASS; production build EXIT 0; `git diff --check` PASS.
- Local Playwright navigation-stability journey: 1/1 PASS. Exact-SHA GitHub Actions navigation E2E also PASS.
- Admin analytics aggregates real playback rows with bounded pagination, includes `live` and `combo` ticket types, and does not return partial revenue as a complete total when the row cap is reached. Admin Live Operations and Creator Management reads are routed through authenticated service-role Edge Functions rather than direct browser table reads.

### Live deployment and runtime evidence

- Supabase `admin-provider-control` v554, `admin-studio-management` v10 and `admin-analytics-overview` v107 are active with JWT verification enabled. Deployed entrypoints/shared dependencies were read back and matched the pushed source exactly.
- CORS preflight succeeded and unauthenticated POSTs returned 401 for the deployed admin functions. Cloudflare API Worker `/healthz` returned 200; its protected Vault route returned 401 without credentials.
- Private `platform_settings.degame_api_endpoint` is configured to the API Worker with `is_public=false`. This was a configuration-row upsert; it did not change schema or migration history.
- Live provider bindings remain disabled: Resend, Flutterwave, mobile money, Paystack and Stripe. No payment, refund or payout action was initiated. Public LIVE remains NO-GO.

### Migration and release-safety evidence

- Live `supabase_migrations.schema_migrations`: 348 rows. Current `supabase/migrations`: 76 files; `supabase/migrations_legacy_archive`: 403 files.
- `node scripts/migrations/verify-live-ledger-archive.mjs` PASS: 283 canonical ledger rows, 283 exact executed-body matches, zero unmatched bodies, 32 reviewed token-different dispositions, 75 exact executed-body archive additions.
- The current live ledger has 65 rows beyond the 283-row audited manifest. Timestamp-only comparison also shows 37 current-root migration versions absent from the live ledger; these need exact source/body classification. No production DDL, migration replay, reset or migration-history mutation was made.
- Authenticated positive/negative Admin browser E2E and the complete Vault lifecycle remain NOT TESTED because no dedicated DeGame admin E2E session/credentials were available. Do not treat unauthenticated 401 checks or static tests as authenticated acceptance.
- Release remains NO-GO; PRP-00, PRP-01, PRP-02 and PRP-03 remain IN PROGRESS.

## 2027-01-02 — PRP-00/01 live migration and Central Vault handoff

- Reconciled the authoritative Supabase migration ledger to 352 unique versions. `npm run verify:migrations:live-ledger` reports 352 exact executed-body matches and zero unmatched bodies. The additional Central Vault handoff migration is live as version `20270101213107`; the source was renamed to that exact version and the reconciliation evidence manifest updated.
- Applied four forward-only migrations to project `dxijsbbdtwtbwdaajiyn`: `20270101210522` provider capability registration, `20270101210810` OAuth state/connection persistence, `20270101211029` native ingest stream-key persistence, and `20270101213107` Central Vault handoff. Read-only post-apply checks confirmed the migration records, RLS posture, grants and server-only data tables. No production user, creator, payment, wallet, ticket, entitlement or financial data was seeded or modified.
- Deployed `live-destination-oauth` Edge Function v57. The function now stores OAuth verifier, access/refresh token, ingest URL, stream key and relay credentials in Central Vault and persists only scoped references in Postgres. The function self-authenticates bearer tokens (`verify_jwt=false` is intentional and enforced by its own `auth.getUser()` path). Unauthenticated GET callback probe returned 400 and unauthenticated POST returned 401.
- Cloudflare `degame-api` is deployed with the Central Vault KV binding and a `DEGAME_VAULT_SERVICE_TOKEN` secret binding name. The private `platform_settings.degame_api_endpoint` resolves to the Worker. Secret values were never read or printed. Supabase Edge Function HMAC-key presence/value parity remains unverified by the connected Supabase tooling and is still an explicit release gate.
- OAuth provider-neutral code supports `client_secret_post`, `client_secret_basic` and public PKCE `none` token authentication. The public-client case was added after exact-SHA CI exposed three Deno type errors; the fix and regression tests are in code SHA `33498528a2eebb3f9798535cd575bf9d45aa9597`.
- Verification at that SHA: live-destination/Vault/relay contracts 41/41 PASS; native-ingest 7/7 PASS; Worker Vault 20/20 PASS; targeted ESLint PASS; application typecheck PASS; production build EXIT 0; diff check PASS. Exact-SHA GitHub Actions run `53246524498` was in progress at the time of this entry; do not mark PRP-00 complete until its result is confirmed.
- Live `service_provider_bindings` has zero `live_destinations`/`live_relay` rows, and live OAuth states, connections, targets and ingest-key rows are zero. Real provider client credentials and authenticated creator sessions are not configured; provider OAuth, refresh, destination provisioning, relay and ingest E2E are NOT TESTED. No provider was enabled. Public LIVE remains NO-GO; Paystack remains disabled.
- PRP-00 and PRP-01 remain IN PROGRESS. PRP-01 exit evidence still requires Supabase/Worker HMAC-key parity, authenticated Vault save/resolve/revoke/rotate/rollback/retire, denied-role checks, secret-redacted logs and real provider integration E2E. PRP-02/03 remain in their previously recorded dependency order.

### 2027-01-02 addendum — PRP-00 closure and current deployed versions

- Exact-SHA GitHub Actions run `53246910359` (run 117) for implementation SHA `986c072640b9da0f4bf2318f8f174dce7b59d2dc` completed SUCCESS. Deno edge-function/shared-contract type-check, control-plane/P2 contracts, TypeScript, Go SFU/relay tests and builds, and Docker media image/Compose validation all passed.
- PRP-00 is now COMPLETE. All 65 rows outside the original 283-row manifest have one exact local executed-body path and matching Git blob hash (65/65). The 17 body-mismatch candidates, 3 no-source candidates and 2 normalized-only candidates were resolved by recovering exact executed SQL; 22 bodies are preserved in the reconciled legacy archive. The canonical live ledger remains 352/352 exact, zero unmatched.
- Deployed `live-destination-oauth` v61 and `admin-provider-control` v556. Both entrypoints were read back from Supabase and compared with their corresponding pushed source. Public PKCE token auth (`none`) is supported through the Admin registry and OAuth code/token/revocation flows. The revocation method defaults to the configured token-auth method unless an explicit provider override is present.
- Updated tests: live destination/OAuth/Vault/relay 43/43 PASS; native ingest 7/7 PASS; Worker Vault 20/20 PASS. Runtime probes returned expected unauthenticated results: OAuth callback GET 400, protected OAuth/Admin POST 401, Admin OPTIONS 200.
- PRP-01 remains IN PROGRESS. Supabase Edge Function HMAC-key presence/value parity with the Cloudflare Worker and authenticated Vault lifecycle/denial/redaction E2E remain NOT VERIFIED. Live provider registry has zero `live_destinations` / `live_relay` bindings and no provider client credentials; provider OAuth, destination and relay E2E remain NOT TESTED. No provider was enabled. Public LIVE remains NO-GO; Paystack remains disabled.
