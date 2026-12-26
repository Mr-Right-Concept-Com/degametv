# DeGame Migration Drift Audit — 2026-12-26

**Status: P0 RELEASE BLOCKER — READ-ONLY FINDING.** <br>
**Production DDL or migration history was not changed.** <br>
**Project:** `dxijsbbdtwtbwdaajiyn` (`degametv`) <br>
**Repository:** `Mr-Right-Concept-Com/degametv`, `main` <br>
**Source HEAD at audit:** `70f10144855c4830357af03dd884dbe00263936f`

## Executive finding

The local migration set and the live Supabase migration ledger do not reconcile. This is not a simple count mismatch: there are **32 local incremental migration versions absent from the live ledger** and **30 live ledger versions absent from the repository**. Only 35 incremental versions overlap.

The repository contains 68 SQL migration files: one baseline snapshot (`20261217135129`) plus 67 incremental files. The live ledger contains 341 records overall and 65 records from the first local incremental version onward. The baseline snapshot is intentionally not counted as an applied incremental migration.

| Measure | Result |
|---|---:|
| Local SQL files | 68 |
| Local incremental versions (baseline excluded) | 67 |
| Live migration-history records | 341 |
| Live records since first local incremental version | 65 |
| Exact version overlap | 35 |
| Local incremental versions absent from live | 32 |
| Live versions absent from local repository | 30 |

## Exact version differences

### Present locally, absent from the live ledger (32)

```text
20261221005010
20261221005011
20261221110000
20261221120000
20261221121000
20261221121500
20261221122000
20261221130000
20261221130500
20261221130700
20261221130800
20261221131000
20261221140000
20261221140500
20261221141000
20261221142000
20261221150000
20261221160000
20261221161000
20261221162000
20261221170000
20261221170500
20261221171000
20261222100000
20261222120000
20261224150000
20261224180000
20261225131500
20261225131600
20261225133500
20261225134000
20261225140000
```

### Present in the live ledger, absent from the repository (30)

```text
20261221005958
20261221010105
20261221010416
20261221010918
20261221011040
20261221011141
20261221011223
20261221011653
20261221011731
20261221011820
20261221011831
20261221011858
20261221011917
20261221011927
20261221012004
20261221012103
20261221012212
20261221012313
20261221012408
20261221012434
20261221012803
20261221013121
20261221013129
20261222020057
20261222081648
20261225121524
20261225121554
20261225123526
20261225124705
20261225211144
```

## Required reconciliation procedure

1. Freeze creation, renaming, deletion, replay, and application of production migrations until every version difference is explained.
2. Map each local-only version to its exact SQL content and each live-only version to its originating source/commit or deployment record.
3. Compare affected live schema objects, constraints, indexes, triggers, RLS policies, grants, and function definitions with the repository's baseline and incremental SQL.
4. Produce a source-only reconciliation plan with explicit forward/rollback implications. Do not fabricate missing historical SQL or rewrite migration history to make counts match.
5. Obtain separate, explicit approval before any production DDL, migration application, or migration-history mutation.

The 2026-12-20 reconciliation document remains a historical record of the earlier snapshot. It is superseded for current migration status by this audit.

## Related release evidence

- `npm ci --dry-run --ignore-scripts --no-audit --no-fund`: PASS.
- TypeScript: PASS.
- Production build: PASS; the local Wrangler prerender server was stopped after prerender completion so the build command could exit cleanly.
- Node test suite: 119 passed, 0 failed.
- Deno test suite: 105 passed.
- Deno type-check: PASS for the changed Edge Function/shared files.
- Provider/Obi verification: 15/15 passed.
- Lint: 0 errors, 56 warnings remain.
- Playwright full run before the auth hydration fix: 28 passed, 18 skipped, 2 failed. The signup hydration issue is fixed and its targeted Playwright test passes. The remaining live `challenge-lifecycle` negative-path test still observes HTTP 503 from the deployed Supabase Edge Function; the repository source now rejects malformed create payloads with HTTP 400 before dependency imports, and a local Deno runtime smoke test returned 400. The Supabase Edge Function was not deployed.
- The 17-screen route matrix remains smoke coverage, not full interaction/device acceptance. Authenticated journeys remain skipped because authorized E2E identity credentials are not configured in the sandbox.

## Production safety state

- No production DDL, migration application, or migration-history change was made.
- Email provider remains disabled and not live; no live credential reference is configured.
- Paystack remains disabled. No provider activation, customer communication, or funds movement occurred.
- Cloudflare production was not deployed during this audit. The existing operational site `https://degametv.com` and `www` returned HTTPS 200; `/api/discovery/events` and `/api/domains/resolve?hostname=degametv.com` returned 200. `/api/health` returned 404 and is not a valid health check. The configured API topology remains `/api/*` on the main domain.
- Older control documents still name `degame.tv` as the intended canonical origin. The current operational domain used by the latest deployment instructions is `degametv.com`; canonical-domain documentation must be reconciled before release certification.

**Release decision: NO-GO.** Migration divergence, authenticated-test identity gaps, the deployed challenge Edge Function 503, incomplete 17-screen interaction acceptance, and outstanding finalization gates prevent production certification or Cloudflare deployment.
