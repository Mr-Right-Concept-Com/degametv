# DeGame migration replay and CI control-plane audit

**Date:** 2026-12-17  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch inspected:** `main`  
**Commit inspected:** `8d07ee6f62a44eb040b835efa0a690579b2b0807`  
**Supabase project inspected:** `dxijsbbdtwtbwdaajiyn`

## Executive result

The migration history is not yet safe to replay from a clean database using the repository's ordinary lexical filename order. No production migration was edited, repaired, pushed, or applied during this audit. A custom replay runner is deliberately not marked complete: the complete one-to-one migration mapping and clean replay have not been proven.

## Inventory reconciliation

- Repository SQL migration files: **278**.
- Remote Supabase migration history rows: **276**.
- Duplicate local 14-digit timestamp prefixes: **3 groups**:
  - `20261118133000`: `persist_creator_industry_metadata`, `service_provider_registry_v1`.
  - `20261118140000`: `creator_os_lifecycle_entitlements_and_provider_events`, `secure_business_verification_runtime_material`.
  - `20261118150000`: `qualify_pgcrypto_random_bytes`, `secure_studio_account_self_status_rpc`.
- Exact/fuzzy filename-to-ledger-name reconciliation leaves four remote names unresolved and 18 local filenames unmatched by that matching pass. This is not proof that 18 migrations are unapplied: a number of historic rows use opaque UUID names or version aliases. It is a signal that name-only mapping is insufficient and each candidate needs content/hash and history evidence.

### Confirmed ordering discrepancy

The remote ledger orders:
1. `20261118090706 creator_release_strategy_metadata`
2. `20261118120652 persist_live_event_format_metadata`
3. `20261118122139 persist_creator_industry_metadata`

The corresponding repository SQL files are named:
- `20261118261000_creator_release_strategy_metadata.sql`
- `20261118121500_persist_live_event_format_metadata.sql`
- `20261118133000_persist_creator_industry_metadata.sql`

Thus lexical filename ordering places the release-strategy migration after the live-event-format guard that expects the release-strategy fragment to exist. The stock local replay fails at `20261118121500_persist_live_event_format_metadata.sql` with:

`create_creator_submission metadata contract changed; refusing unsafe replacement`

The live production definition of `public.create_creator_submission(jsonb)` was read-only inspected. It already contains `live_event_format` and `release_strategy` in the expected metadata sequence. This confirms production has the combined contract, but it does not make a clean replay safe.

## Replay decision

Do not edit applied SQL, do not change remote migration history, and do not run `db push` or migration repair to mask the discrepancy.

Before implementing an ordered replay runner, reconcile every local SQL file to a remote ledger version using reliable migration identity evidence, not filename heuristics. The four unresolved remote names and 18 unmatched local paths must be resolved. The runner must then be tested against a fresh isolated database and must prove the creator submission function contract. Until those steps pass, the replay gate remains **BLOCKED**.

## CI OIDC control-plane findings

The latest Quality Gate run inspected was `49953752725` on commit `8d07ee6`.

- Credential-free public Playwright E2E: **4 passed**.
- Accessibility audit: **no serious/critical violations**.
- Edge Function type checks: **passed**.
- Local database replay: **failed** at the migration guard described above.
- Authenticated E2E bootstrap: **blocked** because repository variables were empty.
- Disposable database security job: **blocked** because repository variables were empty.

The workflow logs show all three variables empty:
- `DEGAME_CI_CONTROL_URL`
- `DEGAME_CI_CONTROL_PUBLISHABLE_KEY`
- `DEGAME_CI_OIDC_AUDIENCE`

The configured audience in the Admin UI defaults to **`degame-ci`**. That is the value to use for `DEGAME_CI_OIDC_AUDIENCE` only when the Platform Admin environment is saved with the same audience.

Read-only inspection of the connected Supabase project confirmed:
- `public.platform_test_environments`: absent.
- `public.get_platform_ci_environment(text,text,text)`: absent.
- `public.manage_platform_test_environment(...)`: absent.
- `public.create_creator_submission(jsonb)`: present.
- `vault.secrets`: present.

Therefore adding GitHub variables alone will not activate the CI environment service. The control-plane schema/RPC contract is not deployed in the connected project. The workflow is correctly refusing to proceed without a configured isolated test target. Do not point it at production: the CI function explicitly rejects a target that is the control project.

## Required next work

1. Resolve migration identity and ordering for the entire 278-file / 276-row inventory, including duplicates and opaque legacy names.
2. Build a deterministic replay manifest with per-file raw SHA-256 and ledger mapping; reject unknowns and duplicate versions.
3. Run clean replay on an isolated disposable database and verify `create_creator_submission(jsonb)`.
4. Review the existing CI control-plane SQL design, verify RLS/Vault grants and function signatures, then deploy only through a new additive migration after tests.
5. Configure the GitHub repository variables with the actual deployed control function URL and public publishable key; set audience to `degame-ci` if that exact value is configured in Platform Admin.
6. Rerun Quality Gate and Phase 2 Certification, including authenticated E2E and disposable-database security tests.

## Safety boundaries

This audit did not alter production data or schema, create a Supabase project, modify historical migrations, create branches or PRs, or introduce replacement auth/wallet/ledger systems.
