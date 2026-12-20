# Migration Reconciliation — 2026-12-20

## Current disposition

**Production reconciliation completed under the user's explicit approval.**

- Repository: `Mr-Right-Concept-Com/degametv`
- Branch: `main`
- Supabase project: `dxijsbbdtwtbwdaajiyn`
- Live database: PostgreSQL 17.6
- Repository migration files: 26
- Incremental migrations reconciled to exact ledger versions: 25
- Baseline snapshot: 1, intentionally not replayed or represented as an incremental migration
- Pending incremental migration files: **0**

The earlier read-only classification below this report was superseded by the approved Batch 11 execution. No provider was activated and no payment, refund, payout, or external transaction was initiated.

## Exact migration ledger reconciliation

The 25 incremental migration files are present in `supabase_migrations.schema_migrations` at their repository versions:

| Version | Migration | Final disposition |
|---|---|---|
| `20261219080106` | `add_dns_resolution_provider_capability` | Already applied; preserved |
| `20261219080149` | `add_domain_ssl_provider_capability` | Already applied; preserved |
| `20261219080740` | `provider_credential_policy_for_dns_and_ssl` | Already applied; preserved |
| `20261219083038` | `reconcile_database_function_and_privilege_contracts` | Already applied; preserved |
| `20261219084241` | prior UUID-named migration | Already applied; preserved |
| `20261219084852` | `reconcile_client_role_privilege_inheritance` | Already applied; preserved |
| `20261219094014` | `fix_release_domain_jsonb_origin_extraction` | Already applied; preserved |
| `20261220010000` | `canonical_pages_and_follow_graph` | Applied and verified |
| `20261220020000` | `seat_hold_read_and_release` | Applied and verified |
| `20261220030000` | `payment_provider_fabric` | Applied and verified |
| `20261220050000` | `platform_branding_capabilities` | Applied; function bodies compared |
| `20261220050100` | `platform_test_environment_control_plane` | Applied; function bodies compared |
| `20261220051500` | `isolated_payment_sandbox_and_wallet_refund` | Applied |
| `20261220103000` | `harden_viewer_payment_and_creator_privileges` | Applied; legacy provider config archived |
| `20261220140000` | `fix_personal_wallet_ticket_service_role_claim` | Applied and verified |
| `20261220142000` | `fix_service_role_claims_for_playback_and_live_wallet` | Applied after live body mismatch was found |
| `20261220143000` | `restore_authenticated_live_playback_rpc` | Applied; authenticated EXECUTE verified |
| `20261220145000` | `normalize_service_role_claim_checks` | Applied; targeted service-role guards normalized |
| `20261220151000` | `restore_public_rls_helper_execution` | Applied; safe public RLS helper grant restored |
| `20261220152000` | `register_media_provider_capabilities` | Applied |
| `20261220153000` | `add_push_device_and_delivery_outbox` | Applied |
| `20261220154000` | `allow_push_token_reassignment` | Applied |
| `20261220155000` | `add_push_delivery_attempts` | Applied |
| `20261220156000` | `schedule_push_notification_worker` | Applied; active cron schedule verified |
| `20261220157000` | `enqueue_push_payloads` | Applied |

The repository baseline `20261217135129_production_schema_baseline.sql` is a full schema snapshot, not an incremental migration. It was not replayed against the existing live database.

A duplicate generated ledger row for the Pages migration was removed after verifying the canonical `20261220010000` entry and all resulting schema objects. Older pre-existing duplicate/blank-name ledger rows outside this reconciliation range were left untouched.

## Material schema and security outcomes

### Pages and follow graph

- `public.pages`, `public.page_members`, and `public.follows` now exist.
- All three tables have RLS enabled.
- Nine policies were verified across the three tables.
- Three key triggers were verified: initial Page-owner membership, last-owner protection, and studio-account owner validation.
- Public content and screening catalogue views now include Page identity associations.
- Page creation automatically creates the initial owner membership atomically.

### Seat holds and payment provider fabric

- Seat availability/release functions, public seat inventory view, and live payment seat-hold guard are present.
- The broad authenticated seat-read policy was replaced by the public-inventory predicate.
- Payment provider public catalogue and synchronization trigger are present.
- `admin_set_payment_provider_routing` exists with its seven-argument contract.
- Authenticated playback authorization has EXECUTE; anon does not.

### Platform control plane

- `platform_capabilities` and `platform_role_capabilities` exist with seeded capability and role-grant rows.
- `platform_test_environments` exists with RLS and FORCE RLS enabled.
- The four platform-branding function bodies and five test-environment/secret-adapter function bodies were compared against their migration source bodies after whitespace normalization; all nine matched.

### Provider and service-role security

- The hardening migration preserved legacy provider configuration in the private service-role-only archive before retiring legacy configuration tables.
- Vault secret references were transferred into the canonical provider registry; no raw provider secret values were copied into public configuration.
- Legacy payment/email providers remain disabled. No live provider activation was performed.
- Targeted service-role guards now read the JWT role claim consistently.
- Trigger-only functions have direct EXECUTE revoked from client roles.
- `is_super_admin(uuid)` retains its safe RLS-helper execution contract: it returns false for anon because `auth.uid()` is null, and evaluates only the current authenticated user.

### Push foundation

- Private `user_push_devices`, `push_delivery_outbox`, and `push_delivery_attempts` tables exist.
- Device tokens are not readable by anon/authenticated database roles.
- Event notification payloads with an explicit push object enqueue push delivery.
- The one-minute push dispatcher cron job is active and its recent job runs succeeded.
- No devices are registered and no push provider is configured yet; therefore no real push was sent.

## Provider and runtime boundary

The database and code are now wired for the provider capabilities listed below, but the live provider registry still has no active operational binding for the required services:

- FX rates
- Email
- Payments
- Media storage, scanning, and transcoding
- CDN and DRM
- Push and SMS
- Geolocation and external analytics

The platform remains fail-closed where a provider is absent or disabled. This is intentional; the migrations did not enable a provider or invent credentials/endpoints.

## Verification limits and remaining release gates

- Edge Function source/deployment checks succeeded for the updated FX, playback, provider-control, push-registration, and push-dispatch functions.
- The 57 deployed Edge Function names were reconciled with repository directories. Critical entrypoint source parity was checked for the payment, playback, email, provider-control, and analytics paths before the final additions.
- The repository's full migration-replay workflow was changed to manual `workflow_dispatch` only after repeated main pushes caused excessive Actions runs. No automatic main-push replay should run.
- The most recent full Deno type-check run failed before the final fixes. The identified playback-expiry and optional runtime-environment typing errors were corrected; a full type-check was not rerun.
- No staging project was supplied. There has been no full disposable-database replay, real provider sandbox transaction, real email/SMS/push delivery, native-device test, or end-to-end production checkout/playback test.
- Provider credentials/endpoints, consent contracts, and device build credentials must be configured and tested before claiming those external operations are live.

**Migration status: all incremental migration files reconciled; no incremental migration remains pending. Runtime/provider certification remains a separate gate.**
