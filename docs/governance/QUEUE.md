# DeGame Ordered Execution Queue

**Product:** DeGame | **Domain:** `degame.tv`  
**Authority:** Work the first eligible item in order. Do not skip dependencies or silently reorder. Preserve existing IDs/history. Append new work after existing rows. Blocked items may be bypassed only for independent work, with the reason recorded.  
**Statuses:** `todo`, `in-progress`, `blocked: <reason>`, `done T1+T2`, `done with external dependency unproven`.  
**Current cursor:** Item 1 — repository baseline audit (`in-progress`). Initial GitHub/Supabase/CI audit evidence is recorded in [`docs/audits/2026-12-15-degame-baseline-audit.md`](../audits/2026-12-15-degame-baseline-audit.md); migration-history, full source/SQL inventory and real-system E2E reconciliation remain open. PR #2 feature reconciliation is recorded in [`docs/audits/2026-12-15-pr-2-reconciliation.md`](../audits/2026-12-15-pr-2-reconciliation.md); PR #2 is closed without merge.  
**Important:** This is a target queue. It does not assert that any listed capability is missing or implemented; Phase 0 must inspect before changing code.

## Authoritative scope

Read `docs/governance/CONTROL_INDEX.md` and the complete product specification, design system, competitor benchmark and architecture contracts before selecting work.

## Ordered execution queue

| Order | ID | Work item | Depends on | Status | Exit evidence |
|---:|---|---|---|---|---|
| 1 | DEG-BASE-001 | Full baseline audit: repo, routes, UI, schema, migrations, RLS/RBAC, functions, jobs, clients, providers/Vault, CI, tests, deployments, PRs, secrets exposure and existing product docs; map all current journeys and reconcile target specs. | Governance baseline | in-progress | Initial connected inventory recorded; complete exact migration mapping, source/SQL consumer map, PR #2 reconciliation, runtime/provider proof and real E2E evidence before closing |
| 2 | DEG-IDENTITY-001 | Verify ordinary-user identity, guest/account claim, one Creator/Business application journey, KYC/KYB evidence, unified review queue, approval policy, Studio grants, teams and RBAC. | DEG-BASE-001 | todo | E2E identity/verification/permission evidence and safe migration plan |
| 3 | DEG-CATALOG-001 | Audit and reconcile canonical catalogue, title/event/series/episode/clip contracts, media ingestion/assets, rights, QC, metadata, accessibility and publishing lifecycle. | DEG-BASE-001 | todo | Canonical map and publish journey evidence |
| 4 | DEG-LIVE-001 | Verify live provisioning, browser/encoder/mobile ingest, provider lifecycle, signed webhooks, retries, failover, health, recording and replay processing. | DEG-BASE-001; DEG-CATALOG-001 | todo | Real provider-backed live/record/replay evidence or explicit external blocker |
| 5 | DEG-COMMERCE-001 | Verify checkout orchestration, guest email purchase, canonical tickets, payment reconciliation, refunds, entitlements, wallet/immutable ledger, gifts/tips and settlement invariants. | DEG-BASE-001; DEG-LIVE-001 | todo | Purchase-to-entry and financial reconciliation evidence; no duplicate ledger |
| 6 | DEG-PLAYBACK-001 | Verify unified player, protected playback, entitlement enforcement, storage/CDN, DRM/geo/age/device policy, viewing windows and expiry. | DEG-CATALOG-001; DEG-COMMERCE-001 | todo | Allowed/denied playback E2E, expiry and route-alias evidence |
| 7 | DEG-CREATOR-001 | Verify Studio, guided Create, storefront, content lifecycle, teams, audience, analytics, notifications and creator/business journeys against canonical services. | DEG-IDENTITY-001; DEG-CATALOG-001 | todo | Approved creator/business create-to-publish E2E evidence |
| 8 | DEG-OPS-001 | Verify provider registry/Vault, observability, backups, security operations, incident response, runtime configuration, native clients and deployment foundations. | Prior applicable items | todo | Operational control evidence and dependency register |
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
