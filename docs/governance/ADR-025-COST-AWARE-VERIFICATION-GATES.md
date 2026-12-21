# ADR-025 — Cost-aware full verification gates

**Status:** Accepted for repository execution policy  
**Date:** 2026-12-21  
**Scope:** `Mr-Right-Concept-Com/degametv`

## Context

The repository's `verify-all.yml` runs a full repository suite with Node/Deno setup, Chromium installation, local Supabase startup, migration replay, lint, typecheck, build, Deno tests, Playwright E2E, SQL lint and pgTAP. Its timeout is 90 minutes. Triggering it on every small main commit causes avoidable Actions consumption, especially when one logical change is committed file-by-file.

A recent sequence of three worker-source commits triggered three Edge Function deployment runs. The full verification run `50734573175` failed before the test runner because the local baseline did not enable the production `pg_cron` and `pg_net` extensions required by a later migration.

## Decision

1. Full repository verification is `workflow_dispatch` only. It is not triggered by every push.
2. This is a cost-control change only. It does not weaken tests, thresholds, security gates or release criteria.
3. A release candidate must receive one explicit full verification run against the exact candidate commit. A failed or skipped run is not PASS.
4. Edge Function deployment remains path-scoped to Edge Function source/config changes. Related source changes must be bundled into one cohesive commit to avoid repeated deploys.
5. Migration replay remains isolated/local and manual-dispatch-only. It must never connect to production or use production customer data.
6. CI failure caused by missing local extension setup must be fixed in the disposable replay baseline, not by weakening/removing the production migration or skipping database tests.

## Consequences

- Lower automatic Actions churn and fewer accidental sequential function deployments.
- No automatic green/red signal on every push; release owners must explicitly dispatch the full suite.
- Exact-commit evidence is mandatory before release.
- A separate targeted workflow may be added later only when it is genuinely cheaper and tests a complete contract; it must not replace the full release gate.

## Evidence

- GitHub workflow `50734573175`: failed at local replay with `relation "cron.job" does not exist`; test runner was skipped.
- Production PostgreSQL readback: `pg_cron` 1.6.4 in `pg_catalog`; `pg_net` 0.19.5 in `public`; one active push-dispatch schedule.
- Supabase official docs accessed 2026-12-21: Cron installation and `pg_cron` schema/grants; `pg_net` extension setup; CLI local workflow and migration behavior.

## Revisit

Revisit when Actions budget, workflow duration and a stable targeted verification matrix are measured. Do not re-enable push-triggered full verification solely for convenience.
