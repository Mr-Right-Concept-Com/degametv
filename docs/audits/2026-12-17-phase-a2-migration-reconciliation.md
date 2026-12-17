# Phase A2 — Migration inventory and replay reconciliation

**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch:** `main`  
**Audited commit:** `a7fdd8816ae6920aa7e0f8d2c482a2472d89024c`  
**Supabase project:** `dxijsbbdtwtbwdaajiyn` (`eu-west-1`, PostgreSQL 17.6)  
**Disposition:** REPLAY BLOCKED — evidence recorded; no production DDL, migration-history edits, or historical SQL edits performed.

## Executive result

The current repository and live Supabase migration ledger are not in a state where a complete, trustworthy clean replay can be certified.

| Measure | Current result |
|---|---:|
| Repository migration SQL files | 278 |
| Live Supabase migration ledger rows | 276 |
| Repository files with duplicate 14-digit version prefixes | 3 prefixes |
| Remote rows uniquely matched to one repository file by migration name | 257 |
| Remote rows not uniquely mapped by migration name | 19 |
| Live RPC existence and metadata-contract probe | PASS |

The prior audit's 277-file count is stale. The current main tree has 278 files. The current live ledger has 276 records. Do not reuse old reconciliation totals.

## 1. Exact ordering defect

The relevant remote migration sequence is:

| Remote version | Remote migration name | Repository file | Repository version prefix |
|---|---|---|---|
| 20261118090425 | creator_studio_publish_metadata_contract | `20261118260000_creator_studio_publish_metadata_contract.sql` | 20261118260000 |
| 20261118090706 | creator_release_strategy_metadata | `20261118261000_creator_release_strategy_metadata.sql` | 20261118261000 |
| 20261118120652 | persist_live_event_format_metadata | `20261118121500_persist_live_event_format_metadata.sql` | 20261118121500 |
| 20261118122139 | persist_creator_industry_metadata | `20261118133000_persist_creator_industry_metadata.sql` | 20261118133000 |
| 20261118122201 | validate_creator_industry_metadata | `20261118134000_validate_creator_industry_metadata.sql` | 20261118134000 |

The repository lexical filename order places `persist_live_event_format_metadata` before `creator_release_strategy_metadata`. The live ledger proves the release-strategy migration ran first. The live-event-format migration expects the release-strategy fragment to exist and raises:

`create_creator_submission metadata contract changed; refusing unsafe replacement`

This is not a safe condition to bypass by editing either historical SQL file. It is a repository version-prefix/order reconciliation problem.

## 2. Duplicate repository migration prefixes

Three prefixes occur more than once:

| Prefix | Files |
|---|---|
| 20261118133000 | `persist_creator_industry_metadata`; `service_provider_registry_v1` |
| 20261118140000 | `creator_os_lifecycle_entitlements_and_provider_events`; `secure_business_verification_runtime_material` |
| 20261118150000 | `qualify_pgcrypto_random_bytes`; `secure_studio_account_self_status_rpc` |

These are distinct SQL files sharing the same version prefix. Supabase migration version identity is timestamp-based; therefore a runner must not silently sort these filenames and claim deterministic migration identity. A canonical timestamp reconciliation is required before a clean stock CLI replay can be certified.

## 3. Name mapping exceptions

A name-based join of the live ledger to repository filename suffixes uniquely maps 257 of 276 remote records. Nineteen records remain unresolved:

- Twelve remote rows have empty migration names and no exact same-prefix local filename.
- Four named remote migrations have no exact same-name repository file:
  - `limit_checkout_to_verified_paystack_adapter`
  - `configure_canonical_payment_return_origin`
  - `require_verified_email_live_ticket_claim`
  - `creator_self_publish_content_context_validation`
- Three records are ambiguous because each remote name matches two local candidates:
  - `revalidate_content_settlement_target_updates`: local prefixes 20261120014010 and 20261120014055.
  - `enable_ordered_multi_provider_failover`: local prefixes 20261120024654 and 20261120024733. These two files have the same Git blob SHA-1, `1245b20cf76c1fe8dd6ae441a9957b986c1949e0`, but remain two distinct migration filenames/versions.
  - The two remote failover records each have two local same-name candidates; exact raw SQL hashes and Git history are required to prove which local file maps to each remote record.

A matching migration name is not proof of SQL equivalence. A Git blob SHA-1 is useful for Git object identity but is not the requested raw SQL SHA-256.

## 4. Live contract verification

Read-only query against the existing production project verified:

- `public.create_creator_submission(jsonb)` exists.
- `release_strategy` is present in its definition.
- `live_event_format` is present.
- `industry_metadata` is present.
- `season_number_required` validation is present.
- `episode_number_required` validation is present.
- Identity argument is `_application jsonb`.

This proves the current live RPC has the expected metadata fragments. It does not prove that a clean database can reproduce it from the current repository migration files.

## 5. Hash manifest status

The existing `scripts/migration-content-inventory.mjs` computes raw SHA-256 and a comment/whitespace-stripped normalized SHA-256 for local migration SQL files when run in CI. Its latest Quality Gate invocation completed successfully at the inventory step.

However, the job output did not provide a committed, durable 278-row manifest joined to the remote ledger. The repository currently has no verified complete remote-to-local raw/normalized SHA-256 reconciliation artifact. This remains **NOT COMPLETE**. Do not substitute Git blob SHA-1 values for SQL SHA-256 values.

Normalization in the current script removes SQL comments and all whitespace and semicolons. That is a lossy comparison key (for example, it does not preserve string-literal whitespace semantics); it must not be treated as a cryptographic proof that two SQL programs are semantically equivalent. Raw SHA-256 is the authoritative exact-file digest.

## 6. Replay status and safe next action

A clean local replay is **NOT PASSING / NOT CERTIFIED**. The previous Quality Gate's local Supabase stack failed during startup, before the SQL test command could run. The disposable remote database job also did not start because the GitHub OIDC control-plane URL/publishable-key variables were empty. Neither is evidence of a successful replay.

The normal Supabase CLI applies migrations according to migration version prefixes. A custom runner that reorders or manually executes SQL can be useful for forensic diagnosis, but it is not equivalent to a canonical Supabase migration replay and must not rewrite the migration history table to make it appear successful.

Safe resolution sequence:

1. Preserve every applied migration file exactly as committed.
2. Build a durable raw SHA-256 manifest for all 278 files and capture the full 276-row remote ledger export.
3. Resolve every one-sided/ambiguous mapping with exact SQL bytes and Git history.
4. Resolve duplicate 14-digit prefixes through a forward-only, documented version reconciliation that does not rewrite deployed migration history.
5. Re-run stock `supabase db reset` from a clean isolated local stack after repository ordering is made canonical.
6. Assert the creator submission RPC's full definition and behavior, including all metadata and validation fragments.
7. Only then mark replay green. No production migration repair, `db push`, or history-table manipulation is authorized by this audit.

## 7. CI state at audited commit

At `8d07ee6f62a44eb040b835efa0a690579b2b0807`:

- Migration immutability guard: PASS.
- Migration immutability regression self-test: PASS.
- Migration SQL inventory step: PASS.
- Provider boundary, brand identity, dynamic manifest syntax, CI wiring: PASS.
- npm install, lint, typecheck, production build: PASS.
- Public browser E2E: 4/4 PASS.
- Accessibility audit: PASS; no serious/critical violations.
- Edge Function tests and type checks: PASS.
- Local Supabase stack startup: FAIL before migration replay/test execution.
- GitHub OIDC control-plane bootstrap: FAIL because `DEGAME_CI_CONTROL_URL` is empty; `DEGAME_CI_CONTROL_PUBLISHABLE_KEY` and `DEGAME_CI_OIDC_AUDIENCE` were also empty in the run environment.
- Authenticated E2E and disposable remote SQL tests: SKIPPED after OIDC bootstrap failure.

The local stack failure is an infrastructure/startup failure, not a proven migration SQL failure in this latest run. The earlier reported creator metadata guard failure remains a known ordering defect from the previous replay attempt.

## Final A2 acceptance

| Requirement | Status |
|---|---|
| Full local/remote inventory counts | PASS — 278 local / 276 remote |
| Exact raw SHA-256 for every local SQL file | NOT COMPLETE |
| Exact raw SHA-256 remote/local reconciliation | BLOCKED — 19 records not uniquely mapped |
| Duplicate timestamp resolution | BLOCKED — 3 duplicate prefixes |
| Historical SQL remains unchanged | PASS — no SQL files changed in A2 |
| Live creator submission RPC metadata contract | PASS — read-only live probe |
| Clean stock Supabase migration replay | NOT PASSING / NOT TESTED TO COMPLETION |
| Disposable DB SQL security suite | BLOCKED — CI OIDC control plane unavailable |
| Production migration history altered | NO |
| Production DDL applied in A2 | NO |

**Decision:** A2 has produced a current evidence-based reconciliation and isolated the reasons a clean replay cannot honestly be certified. It is not marked complete/green. Resolving the remaining 19 mappings and duplicate prefixes requires exact byte-level reconciliation and a clean local Supabase runner; guessing or rewriting applied SQL would risk corrupting the migration history.


## 8. Follow-up replay evidence (CI run 49954348329)

The earlier statement that the local Supabase stack failed during startup was inaccurate. Inspection of the complete failed job log shows:

- Docker images were pulled; one transient public ECR `Rate exceeded` response retried successfully.
- The local PostgreSQL/Supabase stack started and initialized.
- Stock `supabase db reset` began applying repository migrations.
- Replay stopped specifically at `20261118121500_persist_live_event_format_metadata.sql` with SQLSTATE `P0001` and message `create_creator_submission metadata contract changed; refusing unsafe replacement`.
- The failure is therefore a **migration ordering / dependency failure**, not a local stack startup failure.

The CI log confirms the stock CLI applies `20261118121500_persist_live_event_format_metadata.sql` before the repository's later-prefixed release-strategy migration, although the live ledger records `creator_release_strategy_metadata` at remote version `20261118090706` before `persist_live_event_format_metadata` at `20261118120652`.

The OIDC failure is separate: the environment loader stopped at the explicit shell guard because `DEGAME_CI_CONTROL_URL` was empty. The run also showed empty `DEGAME_CI_CONTROL_PUBLISHABLE_KEY` and `DEGAME_CI_OIDC_AUDIENCE`.

## 9. Refined mapping classification

The raw live ledger snapshot contains 276 rows. Direct comparison of ledger names to local filename suffixes yields seven unresolved groups, rather than treating all nineteen previously noted rows as equally unresolved:

- Twelve remote rows have empty names. Twelve local legacy files are plausible version-neighbour candidates (typically a one-second prefix offset), but the ledger API does not expose source SQL bytes or a content hash. These are **candidate mappings, not byte-verified matches**.
- Four named remote rows have no exact current local filename suffix: `limit_checkout_to_verified_paystack_adapter`, `configure_canonical_payment_return_origin`, `require_verified_email_live_ticket_claim`, and `creator_self_publish_content_context_validation`. These require Git history/source-blob verification before assigning a replacement local file.
- `revalidate_content_settlement_target_updates` is disambiguated by remote version `20261120014055` to local prefix `20261120014055`; the similarly named `20261120014010` file is a distinct migration.
- The two remote `enable_ordered_multi_provider_failover` records at `20261120024654` and `20261120024733` map to same-named local files with the same Git blob SHA-1 `1245b20cf76c1fe8dd6ae441a9957b986c1949e0`. Their bytes are identical in Git object storage, although their distinct version prefixes still represent two ledger events.

The three duplicate local prefixes remain unchanged:
- `20261118133000`: `persist_creator_industry_metadata`, `service_provider_registry_v1`.
- `20261118140000`: `creator_os_lifecycle_entitlements_and_provider_events`, `secure_business_verification_runtime_material`.
- `20261118150000`: `qualify_pgcrypto_random_bytes`, `secure_studio_account_self_status_rpc`.

## 10. Phase A2 status correction

A2 is **not complete**. No ordered replay harness has yet been proven, and no full 278-row raw/normalized SHA-256 manifest has been committed. The connected Supabase migration-ledger API returns version/name metadata only; it does not return the deployed historical SQL bytes. Therefore a remote SQL digest cannot be truthfully computed from that ledger response. Local hashes can be computed from the repository checkout, but cannot establish remote byte identity without retained deployed source artifacts.

The required next step is to build an isolated replay workspace that maps each local SQL file to a reconciled remote version, refusing to run when a mapping is ambiguous. The workspace must never rewrite the source migration directory. It must then run stock Supabase replay against that temporary ordered directory and test the creator RPC and SQL security suite. No production DDL or migration-history mutation is appropriate while the replay order is unresolved.
