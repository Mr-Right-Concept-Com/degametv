# DeGame Development State

**Product:** DeGame  
**Primary domain:** `degame.tv`  
**Experience:** The Premiere Night  
**State:** PRODUCT BASELINE DOCUMENTED; CONNECTED BASELINE AUDIT IN PROGRESS; PRODUCTION NOT CERTIFIED.  
**Updated:** 2026-12-15  
**Audited source SHA:** `ece5b9cdea569512a845c126fc0145dcf655e74f`  
**Connected Supabase project:** `dxijsbbdtwtbwdaajiyn` (`degametv`, ACTIVE_HEALTHY)

## 1. Founder-approved product baseline

- Canonical public product name: **DeGame**; primary domain: `degame.tv`. Repository slug `degametv` and database/project identifiers remain technical identifiers.
- Official experience: **The Premiere Night** — Afro-modern cinematic premium, automatically adaptive live/premiere homepage, one canonical pass everywhere, guest-first checkout, creator-led microsites and one Watching/Studio/Admin product shell.
- Complete scope, DeGame USP, competitor benchmark, architecture contracts and acceptance journeys are in `docs/product/`.
- Product approval is not implementation evidence. Capability parity must be measured feature-by-feature.

## 2. Baseline audit evidence

Full initial connected audit: [`docs/audits/2026-12-15-degame-baseline-audit.md`](../audits/2026-12-15-degame-baseline-audit.md).

Verified inventory at audit time:
- Git tree: 919 entries.
- Source/deployed Supabase Edge Functions: 48/48 reported ACTIVE.
- Repository SQL migrations: 274; connected database migration records: 272.
- Connected database: 82 public tables, all RLS-enabled; 65 tables have policies and 17 have no policies but no anon/authenticated table privileges.
- Supabase advisor critical findings: 0; security/performance warnings remain and are itemised in the audit report.
- Payment providers (Paystack, Flutterwave, Stripe) are disabled/non-live. Email provider (Resend) is disabled/non-live. No video storage/scanner/transcoder/delivery binding was enabled.
- Existing route architecture has separate public, Studio and Admin layouts; the shared Watching/Studio/Admin shell is not yet evident.
- Guest live checkout accepts email, but `LiveWatch.tsx` requires an authenticated user before playback authorization. Guest purchase-to-live-entry remains unproven.
- Two wallet ledger tables and multiple provider configuration models coexist; financial canonicalization is not certified.
- PR #2 is draft, not mergeable, and based on an older main commit. Feature-by-feature reconciliation is required.

## 3. Work completed in this execution run

### DEG-BASE-CI-001 — media worker null-owner typecheck blocker
- **Status:** Implemented; exact-commit CI passed; runtime behavior not yet verified.
- **File:** `supabase/functions/media-ingest-worker/index.ts`.
- **Commit:** `ece5b9cdea569512a845c126fc0145dcf655e74f`.
- **T1:** lint, TypeScript typecheck, production build, accessibility audit, shared Deno test and all Edge Function Deno checks passed on the exact commit.
- **T2 limitations:** Playwright reported 1 passed and 5 skipped because Supabase/E2E secrets were empty. Database SQL tests were skipped because CI DB credentials were absent. Media worker was not redeployed or exercised against a real scanner/transcoder/storage provider.

### Audit documentation and controls
- Baseline report commit: `a1a5cf55f6259519adafa28d781bbf3712b73ee4`.
- Queue update commit: `5db973b5fc6cfd0831664146c9e7dd0694ad6e21`.
- The queue cursor is `DEG-BASE-001`, in progress.

## 4. P0 blockers — no shortcuts

1. **Migration history:** 274 local migration files vs 272 remote records; three duplicate local timestamp prefixes and non-one-to-one version/name history. Do not run `supabase db push`, migration repair or remote DDL until a content-level mapping and safe plan are complete.
2. **E2E evidence:** current CI has 5 skipped tests out of 6; provision dedicated disposable identities and provider fixtures, and make skipped critical suites visible as blocked rather than silently treating green CI as full E2E.
3. **Database CI:** SQL security tests skipped due absent `SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`.
4. **Guest access:** prove guest purchase → email pass → live/replay entry without forced sign-in, or explicitly redesign/repair the claim flow.
5. **Provider readiness:** payment/email providers disabled; no media storage/scanner/transcoder/delivery provider bindings. No live sales or provider-backed broadcasting until test-mode integration and reconciliation pass.

## 5. P1 reconciliation backlog

- Consolidate Creator/Business onboarding, KYC/KYB data and review queues without losing existing records.
- Reconcile `process-payment` and `process-live-payment` behind shared checkout orchestration.
- Reconcile `/watch/:watchCode` and `/live/watch/:streamId` into one player experience while preserving aliases.
- Reconcile `wallet_ledger` and `personal_wallet_ledger` under one auditable financial journal/accounting model; do not merge tables without tracing invariants.
- Reconcile `payment_gateways`, `payment_provider_configs` and `service_provider_bindings` into one capability/Vault source.
- Complete live chat/moderation; current live player renders contributions/gifts but does not mount broadcast chat.
- Implement The Premiere Night Home, ticket, checkout, microsite, screening room and three-mode shell against real data.
- Reconcile all remaining PR #2 functionality and unroute/orphaned Admin candidates only after dependency mapping.

## 6. Current execution cursor

1. `DEG-BASE-001` — finish baseline audit and reconciliation. **IN_PROGRESS**.

No product domain phase is yet certified complete. Do not skip to a broad rewrite while migration, identity, financial and provider contracts remain unresolved.

## 7. External dependencies and owner actions

- GitHub Actions secrets for dedicated E2E test identities, Supabase test database and test provider callbacks.
- Paystack/Flutterwave/Stripe test credentials and verified webhook secrets; provider account/terms and local compliance.
- Resend test/live credentials and verified sending domain.
- Video storage, malware scanner, transcoder, delivery/CDN and playback authorization providers with sandbox accounts.
- Twitch/Kick/YouTube developer apps and OAuth review/permissions.
- KYC/KYB provider contracts, privacy/retention policies and legal review.
- Production DNS, TLS and deployment/runtime verification.

## 8. State discipline

Record exact source SHA, migration IDs, provider version, test command, result, skipped tests, database status and runtime limitations. Never claim a capability is complete because it has a route, table, function or design. Keep the evidence ledger append-only.
