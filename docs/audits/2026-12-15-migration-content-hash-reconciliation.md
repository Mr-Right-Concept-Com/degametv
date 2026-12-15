# DeGame migration content-hash reconciliation

**Date:** 2026-12-15  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Main commit used for local manifest:** `5e18cf71087d4ca74cd887576992b211fc2bd041`  
**Supabase project:** `dxijsbbdtwtbwdaajiyn`  
**Verification:** Quality Gate run `49578809543` — migration inventory step succeeded.

## Result

| Measure | Count |
|---|---:|
| Local SQL migration files | 274 |
| Remote `supabase_migrations.schema_migrations` records | 272 |
| Local files with exact normalized SQL hash match | 245 |
| Unique remote versions matched by those local files | 243 |
| Local files with no exact remote content match | 29 |
| Remote versions with no exact local content match | 29 |
| Same-name local/remote content-mismatch pairs | 26 |

The earlier **257 filename-level matches were not content verification**. This hash audit supersedes any interpretation of 257 as exact SQL matches. The exact-content result is 245 local files mapping to 243 unique remote versions; two remote versions each have two identical local-file representations.

## Reproducible hash method

Local files are processed by `scripts/migration-content-inventory.mjs`: remove block comments, line comments, whitespace and semicolon terminators, then calculate SHA-256. The CI manifest includes each filename, raw SHA-256, normalized SHA-256, byte length and duplicate timestamp prefixes.

Remote SQL statements are concatenated with newline separators and normalized by removing line comments, whitespace and semicolon terminators before SHA-256. The remote migration statement store was also checked for block comments; none of the 272 records contains a block-comment marker.

Read-only remote hash query:

```sql
select
  version,
  name,
  encode(
    digest(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            array_to_string(statements, E'\\n'),
            E'--[^\\n]*', '', 'g'
          ),
          E'[[:space:]]+', '', 'g'
        ),
        ';', '', 'g'
      ),
      'sha256'
    ),
    'hex'
  ) as normalized_sha256
from supabase_migrations.schema_migrations
order by version;
```

## Duplicate local timestamp prefixes

These prefixes each identify two local files. Do not rename or reorder them until their content and remote version mapping are explicitly reconciled.

| Prefix | Local file count |
|---|---:|
| `20261118133000` | 2 |
| `20261118140000` | 2 |
| `20261118150000` | 2 |

## Same-name content mismatches

Each pair has a matching normalized migration name but a different normalized SQL hash. The remote version is not interchangeable with the local file simply because the names match.

| Local file | Remote version | Remote name |
|---|---|---|
| `20261118003200_vault_backed_email_provider_control_plane.sql` | `20261118050806` | `vault_backed_email_provider_control_plane` |
| `20261118090000_country_aware_video_liveness_identity_submission.sql` | `20261118052114` | `country_aware_video_liveness_identity_submission` |
| `20261118243000_set_degametv_domains_and_runtime_release_root.sql` | `20261118073013` | `set_degametv_domains_and_runtime_release_root` |
| `20261118245500_align_playback_sessions_to_canonical_live_tickets.sql` | `20261118073700` | `align_playback_sessions_to_canonical_live_tickets` |
| `20261118260000_creator_studio_publish_metadata_contract.sql` | `20261118090425` | `creator_studio_publish_metadata_contract` |
| `20261120004747_settlement_hold_release_after_verified_delivery.sql` | `20261120004747` | `settlement_hold_release_after_verified_delivery` |
| `20261120013052_support_center_foundation.sql` | `20261120013052` | `support_center_foundation` |
| `20261120013102_support_agent_workflow_and_private_grants.sql` | `20261120013102` | `support_agent_workflow_and_private_grants` |
| `20261120013536_universal_content_tipping_and_gift_catalog.sql` | `20261120013536` | `universal_content_tipping_and_gift_catalog` |
| `20261120013758_support_agent_inbox_sla_and_message_lifecycle.sql` | `20261120013758` | `support_agent_inbox_sla_and_message_lifecycle` |
| `20261120013852_unified_user_support_transaction_history.sql` | `20261120013852` | `unified_user_support_transaction_history` |
| `20261120015123_unified_authenticated_wallet_activity.sql` | `20261120015123` | `unified_authenticated_wallet_activity` |
| `20261120024254_harden_financial_currency_snapshots_and_classify_internal_tables.sql` | `20261120024254` | `harden_financial_currency_snapshots_and_classify_internal_tables` |
| `20261120024424_atomic_platform_release_transitions.sql` | `20261120024424` | `atomic_platform_release_transitions` |
| `20261120024502_fix_atomic_release_actor_verification.sql` | `20261120024502` | `fix_atomic_release_actor_verification` |
| `20261120024654_enable_ordered_multi_provider_failover.sql` | `20261120024654` | `enable_ordered_multi_provider_failover` |
| `20261120024733_enable_ordered_multi_provider_failover.sql` | `20261120024733` | `enable_ordered_multi_provider_failover` |
| `20261120030256_classify_graphql_and_scope_public_content.sql` | `20261120030256` | `classify_graphql_and_scope_public_content` |
| `20261120221825_personal_stored_value_wallet_and_wallet_funded_gifting.sql` | `20261120221825` | `personal_stored_value_wallet_and_wallet_funded_gifting` |
| `20261120221956_personal_wallet_leaderboard_currency_partition.sql` | `20261120221956` | `personal_wallet_leaderboard_currency_partition` |
| `20261120222947_personal_wallet_contribution_refund_hold_reversal.sql` | `20261120222947` | `personal_wallet_contribution_refund_hold_reversal` |
| `20261121034814_personal_wallet_ticket_purchase_and_refund.sql` | `20261121034814` | `personal_wallet_ticket_purchase_and_refund` |
| `20261121034852_fix_personal_wallet_live_ticket_stream_mapping.sql` | `20261121034852` | `fix_personal_wallet_live_ticket_stream_mapping` |
| `20261121165701_pass3b_stream_idempotency_support_operating_hours_sla_escalation.sql` | `20261121165701` | `pass3b_stream_idempotency_support_operating_hours_sla_escalation` |
| `20261121174103_pass3b_webhook_replay_draft_reconciliation.sql` | `20261121174103` | `pass3b_webhook_replay_draft_reconciliation` |
| `20261121200000_pass4b_harden_media_worker_definer_grants.sql` | `20261121192055` | `pass4b_harden_media_worker_definer_grants` |

## Local-only and partial-content candidates

These three local files do not have exact remote content matches:

1. `20261118001200_move_payment_gateway_secrets_to_vault.sql` — stale/superseded by the remote `migrate_legacy_payment_credentials_into_vault` path; do not apply.
2. `20261118231500_creator_self_publish_content_creation.sql` — a partial local version of the remote combined `creator_self_publish_content_context_validation` migration (remote version `20261118063107`). Both create/publish RPCs are present remotely; do not replay the local partial file.
3. `20261119090000_enable_screenings_realtime_for_native_clients.sql` — local-only file whose realtime publication effect is already present remotely; do not reapply.

## Remote-only candidates

These three remote records have no exact local content match:

1. `20261118050057 configure_canonical_payment_return_origin` — remote-only. It set `platform_settings.public_site_url` to a private Lovable preview origin. This requires an explicit environment correction plan; do not replay or overwrite the applied migration.
2. `20261118063107 creator_self_publish_content_context_validation` — remote combined migration corresponding to the partial local candidate above.
3. `20261120015926 authorize_legacy_screening_ticket_playback` — remote-only migration. The local file with the same descriptive name, `20261120015926_authorize_legacy_screening_ticket_playback.sql`, actually hash-matches remote version `20261120020047 fail_closed_legacy_playback_session_authorization`; it is not the same migration as remote version `20261120015926`.

## Duplicate exact-content mappings

Two distinct local files share exact normalized content with one remote migration version each:

- Remote `20261120014055`: local `20261120014010_revalidate_content_settlement_target_updates.sql` and `20261120014055_revalidate_content_settlement_target_updates.sql`.
- Remote `20261120020047`: local `20261120015926_authorize_legacy_screening_ticket_playback.sql` and `20261120020047_fail_closed_legacy_playback_session_authorization.sql`.

## Safety decision

**Migration history is still blocked.** The 26 same-name content mismatches plus the unmatched/partial candidates mean filenames and timestamps cannot be used as proof of equivalence. The 245 exact file hashes are positive mapping evidence only for those exact contents; they do not authorize replay.

- Do not run `supabase db push`, `--include-all`, migration repair, version insertion/deletion, DDL or history rewrite.
- Do not rename the duplicate timestamp files.
- Do not import the PR #2 migrations.
- Reconcile every mismatch against live schema, functions, triggers, RLS policies, data dependencies and migration order before preparing a minimal forward-only migration.
- No production DDL or migration was executed during this audit.

**Baseline status:** migration content inventory is now reproducible and exact-hash comparison is complete for the current 274/272 snapshot; the 29/29 unmatched content set remains unresolved, so the baseline item stays in progress.


## Continuation disposition — 2026-12-15

The content-hash inventory is complete for the 274 local / 272 remote snapshot: 245 local files have exact normalized-content matches to 243 unique remote versions; the remaining 29 local and 29 remote records are fully classified as 26 same-name content mismatches plus three local-only and three remote-only records. This is **content accounting**, not permission to replay migrations.

The 26 mismatches require semantic comparison against the live schema, function definitions, triggers, RLS policies and data dependencies before a forward-only replacement can be generated. The three local-only cases are stale/partial/effect-already-present candidates documented above; the three remote-only cases require provenance recovery rather than invented local files.

No migration file was renamed, repaired, marked applied, pushed or applied to production during this continuation. The repository therefore remains intentionally blocked from `db push --include-all` or migration repair until the actual DeGame project can be inspected and a disposable validation database is available.


## Runtime origin correction — 2026-12-15

The remote-only migration `20261118050057 configure_canonical_payment_return_origin` inserts a private Lovable preview URL into `platform_settings.public_site_url` with `is_public=false` and `ON CONFLICT DO NOTHING`. The live setting still held that preview origin. Current payment checkout, payment status, webhook email and ticket email code explicitly require this setting to be a published HTTPS origin, so the previous value blocked those flows before provider checkout.

Vercel project `degametv` lists `degametv.vercel.app` as its verified production domain. The live setting was conditionally corrected (only if it still held the known preview origin) to:

- `setting_value = https://degametv.vercel.app`
- `is_public = true`

The update was verified in the live database. This is a runtime configuration correction, **not** migration-history repair. The generic provider registry remains disabled/non-live, so this does not activate payment processing or charge customers. A future custom domain can replace this verified Vercel domain through the same canonical setting.

The provider baseline SQL test now requires a published HTTPS canonical origin. The remote-only migration record itself remains unmatched locally; do not replay or rewrite it.


## Provider retirement live-schema cross-check — 2026-12-15

Read-only catalog inspection was repeated against the connected DeGame production project while reviewing DB-ADAPTER-003:

- All five drop signatures in DB-ADAPTER-003 match the actual live function identity arguments: `admin_configure_email_provider(text,text,text,text,text,boolean,boolean)`, `admin_configure_payment_provider(text,text,text,text,text,text,boolean,boolean)`, `get_email_provider_runtime_config()`, `get_payment_provider_runtime_config(text)`, and `create_guest_payment_order(text,text,uuid,uuid,text,bigint,text,text,text,text)`.
- The two vendor-specific CHECK constraints are exactly `payment_provider_configs_provider_check` (Paystack/Flutterwave/Stripe allowlist) and `email_provider_configs_provider_check` (Resend-only). Both are attached to the two legacy configuration tables that DB-ADAPTER-003 drops after reference preservation. The generic registry's provider-key constraint is a neutral slug format and is not vendor-specific.
- All three legacy payment rows contain a test Vault reference; none contains a live credential or webhook reference. Paystack's test reference matches the existing disabled generic payment binding. Flutterwave and Stripe have no generic binding yet; DB-ADAPTER-003 creates disabled generic rows using the opaque provider keys and preserves their refs.
- The legacy email row contains a test Vault reference, no live reference and no existing generic email binding. DB-ADAPTER-003 creates a disabled generic email binding and preserves that ref.
- The existing generic Paystack binding remains disabled/non-live and health is unknown. The proposed mapping does not enable any provider.
- The legacy `payment_gateways` archive preconditions remain: three tenant rows, no live rows, no populated legacy secret columns, and no discovered FK/trigger/view/Realtime dependency in the prior catalog scan. The proposal moves the table into a private archive schema and revokes all runtime roles.
- The current live `create_guest_payment_order_v3` body matches the proposal's validation/insert lifecycle except that the live body lacks the `health_status = 'healthy'` predicate. The proposal adds that independent fail-closed check. The full function replacement still requires disposable rehearsal before production approval.

These checks validate the provider-retirement proposal's live object signatures and the observed Vault-reference mapping. They do **not** reconcile the 26 unrelated migration content mismatches, do not prove every migration's effect, and do not authorize production DDL.
