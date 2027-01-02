# Live Migration Drift Audit — 2027-01-01

**Project:** `dxijsbbdtwtbwdaajiyn`  
**Audit mode:** read-only; no production DDL, migration replay, reset, repair or history mutation.  
**Evidence:** [`evidence/live-migration-ledger-2027-01-01.json`](./evidence/live-migration-ledger-2027-01-01.json)

## Current ledger and source inventory

- Live `supabase_migrations.schema_migrations`: **348 rows**.
- Current `supabase/migrations`: **76 SQL files**.
- `supabase/migrations_legacy_archive`: **403 SQL files**.
- The prior 2026-12-20 exact-body manifest covers **283 canonical ledger rows**. The existing verifier confirms 283 exact executed-body matches, zero unmatched bodies, 32 reviewed token-different dispositions and 75 exact executed-body archive additions.
- The 348-row live ledger therefore contains **65 rows outside the 283-row manifest**. Eighteen of these are from 2026-12-20 and have a separate historical reconciliation in [`MIGRATION_RECONCILIATION_20261220.md`](./MIGRATION_RECONCILIATION_20261220.md); 47 are later ledger entries.

## Body-level comparison of the 65 additional rows

All 65 rows have one stored `statements[1]` entry. PostgreSQL `md5(statements[1])` was compared against current and archived SQL file bodies; a second, explicitly weaker comparison removed only leading `--` comment lines and surrounding whitespace.

| Classification | Rows | Meaning |
|---|---:|---|
| Exact body match | 43 | A current or archived SQL file has the exact stored statement body. |
| Normalized match | 2 | A file matches only after the limited leading-comment/whitespace normalization. This is not an exact-byte match. |
| Candidate file, body mismatch | 17 | A file can be associated by version/name, but its body differs from the executed statement. |
| No direct source candidate | 3 | No current/archive file matched by version/name or exact/normalized body hash. |
| **Total** | **65** | |

The 20 body mismatches comprise two 2026-12-20 rows already noted in the historical reconciliation and **18 later rows**. Of the later mismatches, 15 have a version/name candidate whose body differs and three have no direct source candidate. Filename/timestamp matches are not proof of body identity. Conversely, a version/name mismatch does not prove a missing migration: one ledger entry with a different version/name maps to an exact body already present in the current source tree.

A targeted scan of the 20 mismatched statement bodies found no matches for the listed live/test secret prefixes, webhook-secret prefixes, private-key PEM markers, long bearer-token patterns, literal API-key/password assignments, or email-address patterns. This is a targeted pattern screen, not a substitute for a full secrets scanner.

## Required reconciliation before PRP-00 can close

1. Review the 17 candidate-file/body mismatches against Git history to recover the exact source revision where possible.
2. Recover and review the three no-source-candidate executed statements from the read-only migration ledger. Run a full secret/PII scan before archiving any SQL body.
3. Preserve any recovered executed bodies only under `supabase/migrations_legacy_archive/reconciled/`; do not place historical bodies in the active `supabase/migrations` directory.
4. Add explicit per-version source/body dispositions and verify them with a repeatable local script. Do not infer that a migration is pending, applied or safe to replay from timestamp comparison alone.
5. Keep production DDL, `supabase db push`, migration repair, reset and migration-history mutation blocked until this reconciliation is complete and the approved release gate permits it.

**Decision:** PRP-00 remains **IN PROGRESS**. The migration ledger is not yet source-reconciled for release. Public LIVE remains NO-GO and payment providers remain disabled.

## Follow-up — 2027-01-02 live ledger reconciliation

The 348-row count and 65-row delta above are the historical 2027-01-01 audit snapshot, not the current live ledger count. The subsequent PRP-01 rollout applied four forward-only migrations and brought the canonical live ledger to **352 unique rows**. The current reconciliation manifest now verifies **352/352 exact executed-body matches with zero unmatched bodies** using `npm run verify:migrations:live-ledger`.

The four new live migration versions are `20270101210522` (provider capability), `20270101210810` (live-destination OAuth state/connections), `20270101211029` (native ingest stream keys), and `20270101213107` (Central Vault handoff). The source file for the last migration is named with the exact live ledger version to prevent a duplicate pending migration during future `supabase db push`. Its stored statement MD5 and byte length match the source file. No migration history was rewritten and no production user/creator/payment data was seeded.

See `STATE.md`, `QUEUE.md`, and the 2027-01-02 entry in `LEDGER.md` for the remaining PRP-00/01 acceptance gates. Exact-body coverage does not by itself close the historical drift review or certify production readiness.

## Resolution and closure — 2027-01-02

The five required reconciliation actions above are now complete and superseded by the following verified evidence:

- The 65 additional rows from the original 348-row live-ledger snapshot were all reconciled to **one exact local executed-body file and matching Git blob hash (65/65)**. The original 43 exact-body rows remained exact; the 2 normalized-only rows and 17 body-mismatch candidates were resolved by recovering their exact executed bodies; the 3 no-source candidates were recovered from the read-only live ledger and preserved. The exact bodies for the 22 recovered rows are stored only in `supabase/migrations_legacy_archive/reconciled/2027-01-01/executed/`.
- The 2027-01-02 follow-up applied four forward-only migrations. The live ledger now has **352 unique versions** and the current verifier reports **352/352 exact executed-body matches, zero unmatched bodies**. The final Central Vault handoff migration source filename is aligned to its exact live ledger version `20270101213107`.
- Evidence is recorded in `evidence/live-migration-ledger-reconciliation-2027-01-01.json`; the repeatable command is `npm run verify:migrations:live-ledger`. It checks each ledger version's exact local source path and Git blob SHA; it does not infer application state from filenames alone.
- Exact-SHA GitHub Actions run `53246910359` (run 117) on implementation SHA `986c072640b9da0f4bf2318f8f174dce7b59d2dc` completed SUCCESS.

**Disposition: PRP-00 migration baseline reconciliation is COMPLETE.** No migration history was rewritten, repaired or reset. No production user/creator/payment data was seeded. Production DDL remains forward-only and requires a separately approved migration. The historical 2027-01-01 counts above remain as the original audit snapshot, not current counts.
