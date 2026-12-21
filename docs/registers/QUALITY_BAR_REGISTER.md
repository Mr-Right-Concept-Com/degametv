# DeGameTV Quality Bar Register
**Refreshed:** 2026-12-21 (UTC) · **Cadence:** monthly, plus trigger refresh on competitor launches, material accessibility/security changes, or benchmark regression. **Owner:** Product Engineering (named accountable individual not yet assigned).

## Non-negotiable release thresholds
- Functional: 100% of mandatory user journeys pass on production-like integrations; no disabled primary checkout, no simulated playback, no client-trusted entitlement.
- Security: every API has authn/authz, object + tenant checks, least privilege, immutable audit trail for staff actions, rate/velocity controls; secrets server-side only; no unresolved critical/high exploitable findings.
- Payments: signed webhook verification, idempotency, ledger reconciliation, refund path, duplicate/replay tests, provider failover or explicit single-provider risk acceptance.
- Playback: origin-verifiable authorization (DRM or equivalent secure delivery), entitlement and expiry enforced at origin, geoblocking/rights windows, no raw source leak.
- KYC: private evidence storage, least-privilege access, explicit consent/retention/deletion, server-side review state machine and immutable reviewer audit.
- Accessibility: WCAG 2.2 AA across key flows; keyboard, screen reader, contrast, focus visibility, target size, captions/audio description, reduced motion, localization and RTL.
- Reliability: SLOs defined and observed; payment/playback availability and failure rates measured; tested retry, idempotency, backup restore, incident response and rollback.
- UX: every failure state preserves progress and gives next action, support path and reference; no dead buttons, spinner-only screens or raw server errors.
- Performance: establish RUM baseline by device/network/market; Core Web Vitals target “good” thresholds at 75th percentile and mobile low-end baseline; record TTFV/task success.
- Release: build, typecheck, lint, unit, integration, contract, E2E, accessibility, security and migration checks required; no skipped tests or severity downgrades.
- Economics: contribution margin measured per title/event, user, transaction and provider; cost attribution by tenant/provider; fraud and refund losses measured.
- Admin: sensitive changes RBAC-gated, reasoned, audited, step-up protected; high-risk changes require two-person approval and reversible rollout.

## Current measured baseline
- Build/test/lint/E2E/visual/device: **NOT TESTED** in this pass.
- Payment success/failure/idempotency: **NOT TESTED**; checkout returns 503 by design.
- Protected playback origin enforcement: **NOT TESTED**; signing query alone is insufficient proof.
- KYC upload/review: **NOT TESTED**; upload handler is intentionally unavailable.
- Supabase security advisor (2026-11-18): 35 anon and 36 authenticated GraphQL exposure notices; one public-schema pg_net extension notice. These are findings to triage, not direct proof of unauthorized row access.
- Lovable/GitHub sync: SHA equality observed for 4297f5c2615a5b713d49dea7562e273eacd7d98f (RUN metadata).

## Metric ownership and gaps
Must-have advantage: trusted, rights-aware African independent cinema screening and monetization with creator-friendly distribution. **UNVERIFIED** until secure playback, successful checkout, verified payouts and rights controls are operational and measured.
Track: guest checkout conversion, time-to-first-play, playback start success, rebuffer ratio, payment success/decline, refund and chargeback rates, creator onboarding completion, median approval time, ticket redemption, creator net revenue, contribution margin, accessibility defects, support contacts and incident recovery time.
No numeric competitor superiority claims until comparable measurements and source methods are available.



## Measurement update — 18 November 2026

### New enforced / proposed gates
- TypeScript: `npm run typecheck` is now an explicit CI step.
- Production build and lint are explicit CI steps.
- Accessibility: axe-core Playwright route audit is wired into CI; execution is NOT TESTED until a GitHub Actions run reports green.
- Private identity uploads: 10 MiB maximum and MIME allowlist on the private identity bucket; server checks ownership and object existence before submission.
- Playback fail-closed invariant: missing origin-verification adapter must not return a media URL or consume ticket stream allowance.
- Database index hygiene: verified duplicate index removed.

### Current measured status
- Supabase SQL RUN: anon SELECT/UPDATE privileges on `public.profiles` are false after migration.
- Supabase SQL RUN: authenticated UPDATE on `public.profiles` remains true; privileged-column allowlisting is OPEN.
- Supabase SQL RUN: one canonical screening_id btree index remains on `screening_tickets`.
- Supabase SQL RUN: `identity-documents` bucket is private with a 10 MiB cap and image/PDF MIME allowlist.
- Edge deployment RUN: `get-playback-url` ACTIVE version 10; `submit-kyc` ACTIVE (manual caller authentication is implemented even though the deployed function metadata reports verify_jwt=false).
- CI status API returned an empty status list; therefore all build/test/accessibility thresholds remain NOT TESTED, not PASS.
- Browser/device visual QA, WCAG 2.2 AA full conformance, performance budgets and low-end device metrics remain NOT TESTED.

Thresholds are not lowered. A wired CI command is not evidence of a passing run.


### Identity privilege regression gate — 18 November 2026
RUN evidence:
- `has_table_privilege('anon','public.profiles','select') = false`
- `has_table_privilege('anon','public.profiles','update') = false`
- `has_table_privilege('authenticated','public.profiles','update') = false`
- `has_column_privilege('authenticated','public.profiles','kyc_status','update') = false`
- `has_column_privilege('authenticated','public.profiles','full_name','update') = true`
- `has_function_privilege('anon','public.review_kyc_application(uuid,text,text,text,text)','execute') = false`
- `has_function_privilege('authenticated','public.review_kyc_application(uuid,text,text,text,text)','execute') = true`

Browser profile editing and admin review journeys remain NOT TESTED; database grants passing does not establish frontend compatibility.


## Re-audit correction — 18 November 2026

- Current Supabase SQL RUN: all 36 public tables have RLS enabled.
- Current Supabase SQL RUN: client INSERT into `audit_logs` is denied for anon and authenticated; service_role insert remains allowed.
- Current Supabase SQL RUN: `submit_kyc_application` is not executable by anon, is executable by authenticated, checks evidence owner in `storage.objects`, and locks the applicant profile row.
- Source/deployment: `submit-kyc` now uses pinned Zod 3.25.76 and caller-JWT RPC. Signed-in upload/submit/reviewer browser E2E remains NOT TESTED.
- GitHub quality workflow `.github/workflows/quality.yml` now exists and runs npm ci, Playwright Chromium installation, typecheck, lint, build and axe. Workflow execution remains NOT TESTED until an Actions run is observed.
- Supabase security advisor refreshed 2026-11-18 04:20 UTC: 34 anonymous GraphQL visibility notices, 36 authenticated GraphQL visibility notices, 9 authenticated SECURITY DEFINER functions, pg_net public-schema notice and leaked-password protection disabled. Treat visibility as discoverability warnings; prove row access through grants + RLS tests, not by counting advisor warnings alone.
- Function deployment metadata for submit-kyc/review-kyc was inconsistent between deployment responses and subsequent list output. Gateway JWT verification is OPEN pending reconciliation; both function bodies continue explicit bearer-token user verification.


### Final validation and CI configuration update — 18 November 2026
- KYC RPC database boundary now explicitly rejects NULL identity type, MIME and oversized object paths; SQL RUN confirms function grants and these guards.
- Both KYC Edge Functions are configured in `supabase/config.toml` for gateway JWT verification and deployed metadata currently confirms `verify_jwt=true` (submit v9, review v8).
- CI is consolidated in one `quality-gate.yml`; it uses `npm ci` without auto-mutating or pushing package-lock changes. Run was queued/in progress; all test gates remain NOT TESTED until successful completion.


## Re-audit measurement — 18 November 2026 (run 44239321887, commit 4d2e8829159b75ea58067314998b491b25ecd702)

Observed GitHub Actions output (RUN):
- `npm ci`: PASS; 695 packages installed. npm reported **50 dependency vulnerabilities (1 low, 6 moderate, 43 high)**. No automatic remediation was applied because breaking changes and transitive impact require review.
- `npm run typecheck`: PASS.
- `npm run lint`: FAIL — **81 errors and 17 warnings**, primarily `@typescript-eslint/no-explicit-any` across application and Edge Function source.
- Production build, Chromium installation and axe audit: SKIPPED because lint failed. They are not PASS.
- Workflow job: `134583060714`, conclusion failure. This is the first observed full CI execution; earlier “NOT TESTED” statements are superseded for the above steps only.

A follow-up main commit `0d8627bf48709d3955e10e2f97c59669c4697a70` replaces unsafe `any` usage in `src/lib/invokeFn.ts` with unknown-safe response narrowing. It has not yet been re-run by CI at the time of this register update.

Fresh Supabase security advisor RUN (2026-11-18 04:46 UTC): 12 anon GraphQL-visible objects, 36 authenticated GraphQL-visible objects, and `pg_net` in public schema. The 12 anon-visible objects have public-catalog/read policies in part; advisor visibility is not itself proof of disclosure. SQL policy inspection found anon and authenticated table-level DML grants across these tables, while RLS is relied upon to deny unauthorized writes. Least-privilege grant review and negative role tests remain OPEN.

Live SQL RUN: three rows in `public.payment_gateways` still have non-null legacy `test_secret_key` values. Values were not read. Vault migration remains unapplied because the migration safety gate blocked it. Treat this as an unresolved secret-at-rest finding; do not activate payment gateways.

Source correction: `src/components/kyc/KYCVerification.tsx` does upload ID/selfie objects to the private `identity-documents` bucket and invokes `submit-kyc`; it is not a no-op. `submit-kyc` validates the caller and invokes the atomic RPC. Real applicant/reviewer browser E2E, malware scanning, retention/deletion and provider-portability remain NOT TESTED/PARTIAL.

Lovable/GitHub SHA equality was observed at `4d2e8829159b75ea58067314998b491b25ecd702` before the follow-up commit. Recheck after the latest commit; do not infer synchronization.

Thresholds remain unchanged. No L2/L3 certification or launch approval is granted.

## 2026-12-21 measured status update

- Payment reconciliation worker: SOURCE implementation now fulfils the existing order through canonical completion RPCs before job completion. Deployed source parity RUN/HTTP exact; no provider-backed transaction exists to prove runtime behavior. The regression E2E was authored but NOT TESTED.
- Current live inventory: zero reconciliation jobs, guest/live orders, event contributions, wallet top-ups, payment intents, journal entries, canonical events, split rules and live streams. Five legacy screenings have stale/fixture-like ownership and schedule data; no event mapping or financial mutation was performed.
- Full verification run 50734573175: FAIL before test suites, because local baseline replay reached `20261220156000_schedule_push_notification_worker.sql` without `cron.job`. The suite itself did not execute. The local baseline was updated to recreate the production `pg_cron` and `pg_net` extensions; replay after this correction remains NOT TESTED.
- Current security advisor warnings and the 7 anon / 60 authenticated SECURITY DEFINER grants, leaked-password protection, GraphQL exposure and performance findings remain OPEN for individual review. No blanket grant changes were made.
- WCAG 2.2 AA, payment success/replay/refund, zero-difference accounting, playback origin/DRM, low-end device performance, cross-device UX, fraud drills and vendor swap remain NOT TESTED.
- **Quality bar:** thresholds unchanged; no PASS, L1/L2/L3 certification, launch approval or competitor-superiority claim. DeGame remains behind on proven completeness until real end-to-end payment, entitlement, protected playback and creator settlement journeys pass.


## DeGame Live quality bar refresh — 2026-12-21
- Status: NOT MET / NOT TESTED for production live-broadcast quality.
- Required bar: real browser WHIP ingest where advertised; RTMP/RTMPS and SRT only when provider-advertised; adaptive playback; measured latency/bitrate/FPS/dropped frames; signed playback and ticket authorization; recording/replay finalization; reconnect/failover; chat/moderation safety; WCAG 2.2 AA; low-end mobile performance; load/soak and cost budgets.
- Evidence available: SOURCE inspection confirms RTMP/RTMPS provider provisioning and HLS playback code. It does not prove a real provider, browser publisher, mobile publisher, transcoding, recording/replay, multistream, chat or load acceptance.
- Exit: complete docs/product/DEGAME_LIVE_PLATFORM_BUILD_SPEC.md phases P0–P10 with RUN, HTTP and BROWSER/DEVICE evidence. STATIC is not PASS.


## DeGame Live re-audit — 2026-12-21
- Outcome: NOT PASS; L1 foundations only; not launch-ready.
- New release blocker: clean npm install fails ERESOLVE for `@vite-pwa/tanstack@0.0.4` optional Nitro peer against locked `nitro@3.0.261211-rc`. Reproducible clean install is a mandatory gate; do not use `--force` or `--legacy-peer-deps`.
- StudioLive remains honestly encoder-only (OBS/vMix RTMP/RTMPS); browser WHIP is explicitly unavailable.
- No media capability may be marked PASS without real provider HTTP, browser/device and lifecycle evidence.
- Full audit and prioritized next-build brief: `docs/audits/DEGAME_LIVE_REAUDIT_2026-12-21.md`.
