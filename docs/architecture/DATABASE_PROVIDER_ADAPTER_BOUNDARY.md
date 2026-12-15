# Database Provider Adapter Boundary

**Date:** 2026-12-15  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Supabase project:** `dxijsbbdtwtbwdaajiyn`  
**Status:** Audit complete; forward migration design only. No production DDL executed.

## Non-negotiable database boundary

The database is DeGame's persistence and transaction authority. It must not contain provider-specific HTTP payloads, vendor allowlists, API URLs, signature formats, provider-specific Vault naming rules or vendor-specific runtime functions.

The database may store an opaque `provider_key` and a capability binding because those are configuration data. Database routines may validate that the key identifies an enabled, healthy binding for the requested capability. They must not enumerate provider names.

Provider-specific request/response formats, webhook signatures, health probes and storage protocols belong in code-owned adapter modules behind the DeGame Provider Fabric. SQL only validates DeGame-owned business invariants and records normalized outcomes.

## Live database findings

### Canonical provider registry is generic

- `public.service_provider_bindings` is the canonical provider/capability registry.
- `public.get_service_provider_runtime_config(p_capability)` returns enabled, healthy, non-removed bindings in configured priority order and resolves the selected test/live Vault references.
- `public.get_service_provider_admin_secret(p_capability,p_provider_key)` resolves credential and webhook-secret references for an exact capability/provider binding.
- Neither generic routine contains provider names.
- Current registry rows: one `payments/paystack` binding, disabled, non-live, health `unknown`, priority 10. Test credential/webhook refs exist; live refs do not. There are no active provider bindings to certify.

### Five active public routines retain provider-specific database coupling

| Routine | Hardcoded behavior | Required disposition |
|---|---|---|
| `create_guest_payment_order` | Rejects all provider keys except `paystack`, `flutterwave`, `stripe`; also hardcodes allowed currencies to `NGN` and `USD`. | Keep as the domain order transaction, but replace vendor allowlist with generic enabled/healthy `payments` binding validation and configured currency validation. |
| `admin_configure_payment_provider` | Hardcodes `paystack`, `flutterwave`, `stripe`; blocks enabling all except Paystack; writes legacy `payment_provider_configs` and provider-named Vault secrets. | Legacy control path. Replace all callers with the existing generic `admin-provider-control` / `admin_configure_service_provider_modes_with_priority` path, then revoke/drop after consumer reconciliation. |
| `admin_configure_email_provider` | Hardcodes Resend, fixed Resend Vault names and the legacy `email_provider_configs` table. | Legacy control path. Replace all callers with generic `service_provider_bindings` + email delivery adapter, then revoke/drop after consumer reconciliation. |
| `get_email_provider_runtime_config` | Reads only `email_provider_configs.provider='resend'` and returns an API key directly. | Legacy runtime path. Replace consumers with `get_service_provider_runtime_config('email')`; revoke/drop after consumer reconciliation. |
| `get_payment_provider_runtime_config` | Reads `payment_provider_configs`, decrypts credential/webhook secrets and returns provider-specific public/secret key fields. It is granted to `service_role`. | Replace consumers with the generic payments binding/runtime contract; then revoke/drop. Its opaque provider argument meant the vendor-name-only scan missed this legacy table coupling. |

### Two legacy table constraints encode provider allowlists

| Table | Constraint | Current fixed values |
|---|---|---|
| `payment_provider_configs` | `payment_provider_configs_provider_check` | Paystack, Flutterwave, Stripe |
| `email_provider_configs` | `email_provider_configs_provider_check` | Resend |

No public views or public enum labels containing these provider identifiers were found in the read-only scan. The initial vendor-name scan found the four routines above; a broader legacy-table reference scan subsequently found a fifth routine, `get_payment_provider_runtime_config(text)`. These two tables and constraints remain legacy until all readers/writers are mapped; do not drop them blindly.

## Required forward-only migration plan

### DB-ADAPTER-001 — Make guest order validation capability-based

Replace the fixed provider list in `create_guest_payment_order` with a lookup against `service_provider_bindings`:

- capability must be `payments`;
- `provider_key` must equal the opaque input key;
- `enabled = true`;
- `health_status = 'healthy'`;
- `removed_at IS NULL`;
- the selected binding must be unambiguous under the registry's uniqueness constraint.
- Currency must be present in the binding's normalized `settings.supported_currencies` (and pass the canonical currency registry/rules), not a hardcoded vendor/currency pair.
- Keep tenant/user ownership, idempotency, amount/currency snapshot, order status, inventory and transaction boundaries unchanged.
- Do not make the SQL routine call a vendor API or inspect vendor-specific payload fields.

The runtime workflow still selects the binding through the generic Provider Fabric and passes the opaque key to the transaction. The code-owned checkout adapter handles provider-specific wire formats.

### DB-ADAPTER-002 — Retire legacy provider configuration functions

Before removal, complete a source and database consumer search for:

- `admin_configure_payment_provider`
- `admin_configure_email_provider`
- `get_email_provider_runtime_config`
- `payment_provider_configs`
- `email_provider_configs`
- `payment_gateways`

The current Edge Function paths use the generic provider registry, but frontend, scheduled jobs, SQL triggers, RPC grants and older clients still need explicit verification. After all consumers are migrated:

1. Revoke execute grants from legacy provider-specific routines.
2. Confirm no runtime caller remains.
3. Remove or replace the two vendor-specific table check constraints only if the legacy tables must remain temporarily.
4. Archive or drop the legacy tables/functions in a separately approved migration after retention and audit requirements are satisfied.
5. Keep one provider registry and one Vault secret-reference system; do not introduce another registry or financial journal.

### DB-ADAPTER-003 — Preserve generic Vault and provider bindings

- Keep `service_provider_bindings` as the single canonical provider registry.
- Keep secret material in Vault; database rows contain only references.
- Keep test/live credentials and webhook secrets distinct.
- Keep health, priority, enabled state, and removal semantics generic.
- Never store API keys in ordinary settings JSON or expose decrypted credentials to browser clients.
- Provider replacement must be a binding/adapter change, not a schema rewrite.

## Verification gates before any migration

1. Finish exact migration-history reconciliation in `docs/audits/2026-12-15-migration-content-hash-reconciliation.md`; 29 local and 29 remote content hashes remain unmatched.
2. Inspect the full current definitions, callers, privileges, triggers, policies and dependencies for every routine/table above.
3. Prepare a forward-only migration file with exact before/after definitions; do not modify applied migration files.
4. Run local SQL tests and disposable-database tests for capability selection, disabled/unhealthy/removed bindings, unsupported currencies, idempotency, concurrent order creation and Vault least privilege.
5. Review rollback/forward-repair strategy and obtain explicit founder approval before any production DB mutation.
6. Verify real authenticated checkout and webhook E2E with a non-production provider binding before enabling any provider.

## Explicit current limits

- No production DDL, migration, data update, provider activation, credential rotation or deployment was performed.
- `create_guest_payment_order` still contains the fixed provider allowlist and fixed currency list.
- The two legacy provider table constraints and three legacy provider-specific configuration/runtime routines remain.
- Database SQL CI tests are skipped because `SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` are not configured in GitHub Actions.
- The current code-level provider boundary guard does not certify database routines; this document records the DB exceptions until their approved migration is implemented and tested.

**Database Provider Fabric status: NOT COMPLETE.** The generic registry and Vault RPCs are in place, but the four provider-specific public routines and two provider-specific table constraints must be reconciled and retired through a safe forward migration.


## 2026-12-15 follow-up evidence

- The only canonical `service_provider_bindings` row is `payments/paystack`, disabled, non-live, health `unknown`, priority 10. Test credential and webhook refs exist; live credential/webhook refs do not. The row's `settings` JSON contains adapter-specific configuration as data; the code-owned adapter consumes it. No active canonical payment binding is enabled.
- Legacy `payment_provider_configs` rows for Stripe, Paystack and Flutterwave are all disabled/non-live. The legacy Resend row in `email_provider_configs` is disabled/non-live. The separate `payment_gateways` rows show `is_enabled=true` but `is_live=false`; they are legacy records and are not proof of an active canonical provider binding. Reconcile all readers before retiring these rows/tables.
- Public SQL function scan found exactly the four routines listed above with vendor identifiers. Public views and public enum labels had no provider identifiers. Exactly the two legacy table check constraints listed above contain vendor allowlists.
- Added `supabase/tests/provider_boundary_baseline.sql`. It temporarily allowlists only those four known legacy routines and two constraints and fails if any new provider-specific public SQL routine/constraint appears; it also asserts that the generic runtime/secret RPCs remain vendor-neutral. After DB-ADAPTER-001/002, change this test to expect zero exceptions.
- The code-side provider guard now scans Edge Function source for vendor keys as well as direct endpoints, SDK imports and provider wire formats. Provider health probes and adapter-key validation are now in code-owned adapter modules; the admin control plane no longer contains the payment/email adapter allowlists or direct provider health fetch.
- Database SQL tests remain **NOT RUN** in CI because the linked DB credentials are absent. The baseline SQL test has not been claimed as executed.


### Prepared SQL proposal — not applied

- Exact forward-only replacement proposal for `create_guest_payment_order`: `docs/architecture/sql/DB-ADAPTER-001-create-guest-payment-order.sql`.
- It removes the fixed Paystack/Flutterwave/Stripe allowlist and validates the opaque provider key against an enabled, healthy, non-removed `payments` binding whose `settings.supported_currencies` includes the normalized currency.
- It preserves the service-role guard, screening ownership/status check, ticket insert and guest order insert.
- It deliberately retains the current `NGN/USD` restriction for this slice because the function converts minor units by dividing by 100. Moving currency support and exponent rules into the canonical currency registry must be a separate verified change; do not silently expand currencies here.
- The proposal is under `docs/architecture/sql/`, not `supabase/migrations/`; it has not been applied, linked, or used to mutate the database. It still requires review against the 29/29 migration mismatch set and disposable DB tests before any production approval.


## 2026-12-15 second live dependency pass

A broader SQL-body scan was run against the connected project after the original four-routine audit:

- **Additional fifth legacy routine found:** `public.get_payment_provider_runtime_config(text)`. It reads `public.payment_provider_configs`, decrypts Vault material, and returns `public_key`, `secret_key`, and `webhook_secret`. Its ACL is `postgres` and `service_role`; it is SECURITY DEFINER with a fixed `public,vault,pg_temp` search path.
- The other function-body scan found no additional public functions referring to `payment_provider_configs`, `email_provider_configs`, or `payment_gateways` beyond the four already identified and this additional fifth function. No trigger function source referenced those three tables. SQL dependency catalog alone is insufficient for PL/pgSQL dynamic references, so this source scan is the authoritative evidence for this pass.
- The applied remote migration `20261120031936_retire_legacy_provider_and_runtime_admin_rpc_paths` only revokes `PUBLIC`, `anon`, and `authenticated` from the legacy admin routines; it does **not** revoke `service_role`. Live ACLs confirm the legacy functions remain executable by `service_role`. The migration name therefore overstates retirement: it removed client grants, not the backend runtime surface.
- Both legacy provider configuration tables and the separate `payment_gateways` table still exist and have RLS enabled (not FORCE RLS). The two allowlist constraints are confirmed: email allows only the single fixed provider and payments allows a fixed three-provider set.
- Legacy row state is disabled/non-live: three payment config rows, one email config row; no active rows. `payment_gateways` contains three rows; its legacy secret-key fields have zero non-empty values. The table has RLS enabled and a super-admin policy, but `anon` and `authenticated` still hold table grants; remove unnecessary grants after remaining consumers are mapped and tested.
- The provider boundary acceptance test was strengthened in commit `4c2aa071500c083331d7256ef579cda6129e3bfa` to fail on any public function body that references the three legacy provider configuration tables, even if that function uses a generic-looking provider parameter and contains no literal vendor name.

**Updated disposition:** five provider-coupled routines, two vendor allowlist constraints, three legacy configuration tables, and excess table grants remain. No production DDL has been applied. The legacy rows are inactive, but that does not make the database compliant. The next safe change must first replace every source consumer with the generic `service_provider_bindings` / Vault contract, verify no client or service-role callers, then use a forward-only migration to revoke/drop legacy routines, constraints, tables and unnecessary grants. Preserve the canonical provider registry and financial journal.


## Data-preserving retirement plan — DB-ADAPTER-003 (current proposal)

The live registry/data comparison changes the safe migration sequence:

- `payment_provider_configs` contains three disabled/non-live rows. Each row has a test Vault reference; only the existing payment binding's test reference is mapped to the generic registry. The other two references are not mapped yet.
- `email_provider_configs` contains one disabled/non-live row with a test Vault reference. There is currently no generic email binding mapped to that reference.
- The canonical `service_provider_bindings` currently has one payments binding, disabled/non-live with health `unknown`; its test credential and webhook references are already populated. No generic email binding was returned by the live scan.
- `payment_gateways` contains three tenant-scoped rows, all enabled but non-live. Its legacy plaintext test/live/webhook secret columns contain no non-empty values. It has RLS enabled (not FORCE RLS), a super-admin policy, and lingering `anon`/`authenticated` table grants. No foreign keys, trigger functions, dependent views or Realtime publication membership were found in the catalog scan.
- Because the old test Vault references are not all represented in the generic registry, simply dropping the old config tables would orphan credential references. DB-ADAPTER-003 first maps all references into disabled generic bindings, verifies the mapping, drops obsolete provider-specific RPCs/tables without CASCADE, and moves the tenant gateway table into a private archive schema to preserve its three rows.
- The current `create_guest_payment_order_v3` already checks the generic registry, enabled/live state, removal state and currency. It does not independently require `health_status='healthy'`; DB-ADAPTER-003 adds that defense-in-depth check before ticket/order writes.
- DB-ADAPTER-001 and DB-ADAPTER-002 are now explicitly marked **superseded**. Do not apply them. The active proposal is `docs/architecture/sql/DB-ADAPTER-003-retire-legacy-provider-paths.sql`.

### Consumer scan and verification scope

- All 48 Supabase Edge Function entrypoints were scanned; no legacy provider RPC/table invocation remains. The only legacy table token is the `admin-godmode` denylist preventing users from setting a provider credential through generic platform settings.
- All 19 native source/test files under `native/` were scanned; no provider identifiers, vendor protocols or legacy provider RPC/table calls were found in the native client.
- The payment/email Admin routes use the unified ProviderRegistryPanel and `admin-provider-control`. Checkout calls `create_guest_payment_order_v3`; email dispatch, payment status and webhooks use the generic provider registry/secret resolver. Legacy manage-payment/manage-email endpoints return 410.
- The source guard now scans `src`, `supabase/functions`, and `native/lib` (including Dart source). Its current-main CI step passed on the earlier run before the latest Dart-extension addition; a new run is required to certify the expanded scanner.
- Generated Supabase TypeScript snapshots still contain declarations for legacy tables/RPCs. They are not runtime calls; regenerate them only after DB-ADAPTER-003 is rehearsed and applied.

**Do not apply DB-ADAPTER-003 to production yet.** It is a reviewed forward-only proposal, not an applied migration. First configure a dedicated disposable DeGame database and authenticated E2E fixtures, rehearse the migration, verify Vault-reference preservation and rollback, regenerate types, and rerun all gates. The production database remains unchanged.
