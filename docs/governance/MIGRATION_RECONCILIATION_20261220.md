# Migration Reconciliation — 2026-12-20

## Scope and safety

- Repository: `Mr-Right-Concept-Com/degametv`
- Branch: `main`
- Locked source HEAD: `2181fb05a18477da8d1dbc55166659b29433428f`
- Supabase project: `dxijsbbdtwtbwdaajiyn`
- Database inspection was read-only. No DDL, DML, migration push, migration-history repair, function deployment, provider activation, or secret changes were performed.

This is an evidence-limited reconciliation. Seven of the 18 migration versions were found in the migration ledger. Catalog probes confirmed selected object presence/absence, but the available catalog inspection did not fully establish all column definitions, constraints, policies, triggers, function bodies, or ACL equivalence. Object-presence classifications below are not claims of full migration equivalence.

## Migration classification

| # | Migration | Classification | Evidence / qualification |
|---:|---|---|---|
| 1 | `20261217135129_production_schema_baseline.sql` | `ALREADY-IN-LIVE-SCHEMA` | Baseline schema objects are present; full definition equivalence was not established. |
| 2 | `20261219080106_add_dns_resolution_provider_capability.sql` | `APPLIED-IN-LEDGER` | Exact version found in migration ledger. |
| 3 | `20261219080149_add_domain_ssl_provider_capability.sql` | `APPLIED-IN-LEDGER` | Exact version found in migration ledger. |
| 4 | `20261219080740_provider_credential_policy_for_dns_and_ssl.sql` | `APPLIED-IN-LEDGER` | Exact version found in migration ledger. |
| 5 | `20261219083038_reconcile_database_function_and_privilege_contracts.sql` | `APPLIED-IN-LEDGER` | Exact version found in migration ledger. |
| 6 | `20261219084241_0f9a0117-26bb-4eda-bd07-428e45623686.sql` | `APPLIED-IN-LEDGER` | Exact version found in migration ledger. |
| 7 | `20261219084852_reconcile_client_role_privilege_inheritance.sql` | `APPLIED-IN-LEDGER` | Exact version found in migration ledger. |
| 8 | `20261219094014_fix_release_domain_jsonb_origin_extraction.sql` | `APPLIED-IN-LEDGER` | Exact version found in migration ledger. |
| 9 | `20261220010000_canonical_pages_and_follow_graph.sql` | `GENUINELY-NEW` | `pages`, `page_members`, and `follows` were absent in the probed public catalog; not applied. |
| 10 | `20261220020000_seat_hold_read_and_release.sql` | `PARTIAL-DRIFT` | `screening_seat_reservations` exists, but `public_screening_seats` and the named seat-hold read/release routines were not found. |
| 11 | `20261220030000_payment_provider_fabric.sql` | `PARTIAL-DRIFT` | `service_provider_bindings` and `payment_provider_configs` exist; complete migration equivalence was not established. |
| 12 | `20261220050000_platform_branding_capabilities.sql` | `ALREADY-IN-LIVE-SCHEMA` | Branding registry object is present; column/policy/constraint equivalence was not established. |
| 13 | `20261220050100_platform_test_environment_control_plane.sql` | `ALREADY-IN-LIVE-SCHEMA` | Feature-control and release-control objects are present; full definition equivalence was not established. |
| 14 | `20261220051500_isolated_payment_sandbox_and_wallet_refund.sql` | `PARTIAL-DRIFT` | Related payment objects exist, but complete sandbox/refund contracts were not proven. |
| 15 | `20261220103000_harden_viewer_payment_and_creator_privileges.sql` | `PARTIAL-DRIFT` | Relevant routines/objects exist; exact role grants and policy state were not fully captured. |
| 16 | `20261220140000_fix_personal_wallet_ticket_service_role_claim.sql` | `PARTIAL-DRIFT` | Related wallet purchase routine exists; exact function body/claim behavior was not verified. |
| 17 | `20261220142000_fix_service_role_claims_for_playback_and_live_wallet.sql` | `ALREADY-IN-LIVE-SCHEMA` | Named playback/live wallet routines were found; exact body equivalence was not verified. |
| 18 | `20261220143000_restore_authenticated_live_playback_rpc.sql` | `PARTIAL-DRIFT` | Playback authorization routine exists; exact ACL and function definition were not fully verified. |

## Confirmed catalog observations

- Absent in the targeted public-catalog probe: `pages`, `page_members`, `follows`, `public_screening_seats`, `is_screening_seat_available(uuid,uuid)`, `release_screening_seat_hold(uuid)`, and `confirm_live_payment_seat_hold()`.
- Present: `screening_seats`, `screening_seat_reservations`, `service_provider_bindings`, `payment_provider_configs`, `platform_branding_registry`, `platform_feature_controls`, `platform_release_rollouts`, `platform_release_observations`, `platform_release_audit`, and `authorize_screening_ticket_playback(uuid,text,text,text)`.
- The migration ledger query returned seven exact matches, corresponding to the seven `20261219` migrations listed above.

## Staging disposition

**NO-GO for production migration application.** The Pages/follow graph is genuinely new in the probed schema. Seat-hold, payment sandbox/refund, privilege-hardening, and playback changes require a complete definition/ACL diff against a disposable staging database before any forward-only migration is proposed. Do not use `db push`, `--include-all`, history reset/repair, or production DDL/DML as a shortcut.

## Verification limitations

This report records the evidence available at the time of inspection. It does not certify live runtime behavior, deployed Edge Function parity, provider connectivity, payment settlement, or native-device behavior. Those require separate staging/runtime verification.
