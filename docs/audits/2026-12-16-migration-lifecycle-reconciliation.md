# Evidence-only migration and lifecycle reconciliation

**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch/base:** `main` at `71e3933bbfc213e72c5220abd83282c9301602b4`  
**Supabase project:** `dxijsbbdtwtbwdaajiyn`  
**Audit date:** 2026-12-16  
**Scope:** Read-only inspection and documentation only. No DDL, migration-history writes, application changes, or migration-file edits were performed.

## Evidence labels
- **[SUPABASE-VERIFIED]** queried directly from the connected Supabase project.
- **[STATIC-VERIFIED]** read from the current GitHub main tree/source.
- **[UNVERIFIED]** not fully recomputed or runtime-tested; never treat as a pass.

## 1. Migration inventory and reconciliation

### Current-tree inventory

[STATIC-VERIFIED] GitHub `main` resolves to the requested base SHA. The current `supabase/migrations/` directory contains **277 files**. The inventory below records each filename, byte length reported by GitHub Contents API, and Git blob SHA-1. **These Git blob identifiers are not SHA-256 hashes.**

[UNVERIFIED] The required per-file raw SHA-256 and normalized-SQL SHA-256 were not computed in this run. They are deliberately marked NOT COMPUTED rather than fabricated. Normalization contract for a future complete pass should be fixed before hashing: UTF-8 decode, strip leading BOM, canonicalize CRLF/CR to LF, trim trailing horizontal whitespace per line, trim outer whitespace, append one LF. Record the exact implementation/version alongside hashes.

| Filename | Bytes | Git blob SHA-1 (not SHA-256) | Raw SHA-256 | Normalized SQL SHA-256 |
|---|---:|---|---|---|
| `20251214202844_5a2057aa-3442-4e36-aa8a-214cd3aa1ef2.sql` | 20961 | `81a4c8c8da45b46b7e24bf915a6f8d914ca8cf6e` | NOT COMPUTED | NOT COMPUTED |
| `20251214202850_782b1d34-482d-4c8e-af3d-4eabd3a2d784.sql` | 241 | `6e7acdd3acec0655a439a475e364b1a93e1e308f` | NOT COMPUTED | NOT COMPUTED |
| `20260211223602_3ea13c99-8f65-4a66-befa-eb488e13d186.sql` | 3641 | `8bd688fbeaeef5d85a4b391b7accff081b9a6044` | NOT COMPUTED | NOT COMPUTED |
| `20260211223610_ea8c8dfe-b4c2-4025-9e2c-7ca984d99889.sql` | 463 | `0a83e07846372e358705ec3f0ea219eded5ac1ae` | NOT COMPUTED | NOT COMPUTED |
| `20260218195019_91653076-0e5f-4e2d-92bf-39d18f41a2c3.sql` | 3047 | `b8033635440602d81faa8d5991c85f7445a3628a` | NOT COMPUTED | NOT COMPUTED |
| `20260301212731_64c3c895-c257-47f5-81c7-1cf6786fccfe.sql` | 2743 | `bcf47b5a5926713f7a771021d52779ea52cb2471` | NOT COMPUTED | NOT COMPUTED |
| `20260313025017_0767617a-9539-483c-b0b2-037ada3094a3.sql` | 244 | `e84319d74b07ce16a685813fa2c29838855fb042` | NOT COMPUTED | NOT COMPUTED |
| `20260604232046_3882e2c7-f502-40c1-892b-f1e44f87a6cd.sql` | 1546 | `538ee04fbf0eb06f0a9db554fdbba8d459e613c8` | NOT COMPUTED | NOT COMPUTED |
| `20260604232317_5b79ea6f-46e0-42a0-a965-331729f1c795.sql` | 113 | `506da2584adf1a335fb03cdc5b73471dbbb64de4` | NOT COMPUTED | NOT COMPUTED |
| `20260607233439_e21332fd-0658-44b9-9d6f-eb6ba123a7cf.sql` | 4045 | `0c4a6c51f49455089fd020429cea9152b29450a5` | NOT COMPUTED | NOT COMPUTED |
| `20260611063527_c7fb4d1e-c5e8-4200-9e30-13d63188528a.sql` | 896 | `53d3690cef406d9c34eae0507f6313586a7ef59e` | NOT COMPUTED | NOT COMPUTED |
| `20260611063946_1756aa06-d828-43be-86c8-a33cf5b1f596.sql` | 1775 | `dc601f569c62f7222e2dcfbbe4c7b8958fcebd0b` | NOT COMPUTED | NOT COMPUTED |
| `20260705083556_1826eb19-4953-481d-97d3-8a168ce1fffa.sql` | 373 | `9bd5f451c9c7045b5604fa371a2352a0816d9983` | NOT COMPUTED | NOT COMPUTED |
| `20261001161553_eb9c5fd7-ea6a-4215-8677-09e7b2efba61.sql` | 1004 | `6e8fdbccc8657426d09404302c31b710d563d9a9` | NOT COMPUTED | NOT COMPUTED |
| `20261001161630_4c3e24e9-ecf8-4aeb-84db-92f8f75af862.sql` | 4068 | `21cd2b9d2a035744e923ddf6e9868d6ec0901731` | NOT COMPUTED | NOT COMPUTED |
| `20261001161643_57782007-2abe-4cda-83eb-381c44bbe921.sql` | 60 | `e43c137a3c90466f2903368fa8535c5f8a042fc1` | NOT COMPUTED | NOT COMPUTED |
| `20261001161756_7a23de1d-581f-4970-b457-3c83574a7344.sql` | 184 | `ccf276d002edec0b3f1facbd0d6de900da387ef0` | NOT COMPUTED | NOT COMPUTED |
| `20261003000218_0c20f29c-add8-4150-b9f5-65ad2fb0e9d3.sql` | 5064 | `0e65c65e839e860a872e0f13a5c39157c5b06602` | NOT COMPUTED | NOT COMPUTED |
| `20261003000225_26f7a17d-17cb-4e9c-a4ac-5aa8e6563b75.sql` | 100 | `34bd24acfb8e5a3bacb9a93ac2170b595865d254` | NOT COMPUTED | NOT COMPUTED |
| `20261009091720_576b6727-b465-444d-a414-e5fb0d478401.sql` | 5426 | `fc0d0f7fdb177deb42bad0a3ed22bf3fdedd9b8c` | NOT COMPUTED | NOT COMPUTED |
| `20261106011651_dc11e3ea-0a2a-4b9d-80fd-9fb7be6a75eb.sql` | 911 | `038b8a5b23b33b13e47f0e0e737f1cac05ea8f29` | NOT COMPUTED | NOT COMPUTED |
| `20261107200145_96a5a251-bafa-437c-ae2d-4751e16aac1c.sql` | 1039 | `5a3db7495874eaca34bb088cd628d6f244876bc0` | NOT COMPUTED | NOT COMPUTED |
| `20261118000100_restrict_security_definer_rpc_execution.sql` | 1545 | `8cf076f34c1e13c7a51fa2ae492aea2e550d0fa8` | NOT COMPUTED | NOT COMPUTED |
| `20261118000200_secure_identity_document_storage.sql` | 1944 | `628384b5e9987fb99eb05d6e14695970b998cd04` | NOT COMPUTED | NOT COMPUTED |
| `20261118000300_identity_retention_and_index_cost.sql` | 388 | `71465937e808dd2dd0a16f8b76751a70d3063eed` | NOT COMPUTED | NOT COMPUTED |
| `20261118000400_lock_profile_verification_columns.sql` | 342 | `2f572b90a9c81b5f5cbe57aaca928192fab8eaf7` | NOT COMPUTED | NOT COMPUTED |
| `20261118000500_atomic_kyc_review.sql` | 2599 | `a01a1daca9234971f86777630aa3c729151f1797` | NOT COMPUTED | NOT COMPUTED |
| `20261118000600_atomic_creator_role_grant.sql` | 2892 | `c62a0f8fa900f887fb93d2501a4abe2c91a05fd8` | NOT COMPUTED | NOT COMPUTED |
| `20261118000700_lock_profile_row_lifecycle.sql` | 235 | `d1e0662b4760a0cb2b7774391d668fb581312007` | NOT COMPUTED | NOT COMPUTED |
| `20261118000800_restrict_client_audit_log_writes.sql` | 259 | `cb0a966ce259002a2e683114f84d4a3ef2a93e26` | NOT COMPUTED | NOT COMPUTED |
| `20261118000900_atomic_kyc_submission.sql` | 3571 | `8e75fbc6e0c83e252aba24fd0be78c0d221a9f11` | NOT COMPUTED | NOT COMPUTED |
| `20261118001000_harden_kyc_submission_validation.sql` | 3509 | `445e372d630de257082166befdffbd54da27092c` | NOT COMPUTED | NOT COMPUTED |
| `20261118001100_revoke_anonymous_private_table_reads.sql` | 850 | `05af7b244f2d306a025a8fbaee0c6a0781d4b650` | NOT COMPUTED | NOT COMPUTED |
| `20261118001200_move_payment_gateway_secrets_to_vault.sql` | 1680 | `4bcae36967a20199221f11035258ad039c9e7e98` | NOT COMPUTED | NOT COMPUTED |
| `20261118001300_scope_identity_helpers_to_caller.sql` | 2353 | `48dba3caa653b1ae8a032208f3f114e86fd15006` | NOT COMPUTED | NOT COMPUTED |
| `20261118001400_prevent_kyc_self_review.sql` | 3182 | `37a5de5afce59867e0ebde89f5e183959d071677` | NOT COMPUTED | NOT COMPUTED |
| `20261118001500_atomic_creator_submission.sql` | 5573 | `ebe2926d3173ad89c41121ce76c02afd04bb5348` | NOT COMPUTED | NOT COMPUTED |
| `20261118001600_private_creator_master_storage.sql` | 1480 | `85d505eeef45af70767df0265070acc6a49c9763` | NOT COMPUTED | NOT COMPUTED |
| `20261118001700_harden_creator_submission_concurrency_and_validation.sql` | 2149 | `a587bae1a1333d6abe9dc4e4a48e9d52bd9fc996` | NOT COMPUTED | NOT COMPUTED |
| `20261118001800_payment_provider_vault_control_plane.sql` | 5561 | `a37c0229087a7f37cd44ee668f2a988aba67602b` | NOT COMPUTED | NOT COMPUTED |
| `20261118001900_payment_provider_toggle_existing_vault_credentials.sql` | 3835 | `d400ba4c2e963b5d990ceb8ec567e42cd30e05a6` | NOT COMPUTED | NOT COMPUTED |
| `20261118002000_migrate_legacy_payment_credentials_into_vault.sql` | 1913 | `e18c033192b678bb7831098eab3f33e23fa686a4` | NOT COMPUTED | NOT COMPUTED |
| `20261118002100_guest_checkout_orders_and_atomic_fulfillment.sql` | 4273 | `53cf2769b32874767006b319a68942847a758391` | NOT COMPUTED | NOT COMPUTED |
| `20261118002200_limit_checkout_to_deployed_paystack_adapter.sql` | 3761 | `3c5c7a92aa6662ba4e1577d0df6a3d977ecafce6` | NOT COMPUTED | NOT COMPUTED |
| `20261118002300_fix_guest_checkout_email_validation.sql` | 1565 | `9d0e453a3bb46f2e57026d229e7d0e873e4917b8` | NOT COMPUTED | NOT COMPUTED |
| `20261118002400_preserve_replay_ticket_kind.sql` | 1654 | `a2dd52bdcf4138b12c8d3ef9988f57d7d4828df3` | NOT COMPUTED | NOT COMPUTED |
| `20261118002500_atomic_creator_submission_review.sql` | 1687 | `8da6f2580108f65b09e7a829fb0a0718ee4bfaa7` | NOT COMPUTED | NOT COMPUTED |
| `20261118002600_studio_account_approval_workflow.sql` | 2122 | `7da9f477dfa5f43191061c0be9b235e518ba6db8` | NOT COMPUTED | NOT COMPUTED |
| `20261118002700_allow_platform_admin_studio_application_review.sql` | 339 | `0703239de27f41fe4ac3c03c673e6bb363b7607b` | NOT COMPUTED | NOT COMPUTED |
| `20261118002800_publish_approved_creator_content.sql` | 1839 | `ec7e6000080a65a3cc665ae48e9f4d0295f06962` | NOT COMPUTED | NOT COMPUTED |
| `20261118002900_guest_payment_email_delivery_state.sql` | 91 | `24d618710f9dfcb1f66cefaaa19f41dccb157cc7` | NOT COMPUTED | NOT COMPUTED |
| `20261118003000_audit_payment_provider_changes_and_protect_pending_orders.sql` | 4505 | `3bca19db244e9547c0436f81f5bffc655526db86` | NOT COMPUTED | NOT COMPUTED |
| `20261118003100_protect_studio_account_review_metadata.sql` | 782 | `add23db5aa9b5cbb6ae3f3538be5497028a7e7b3` | NOT COMPUTED | NOT COMPUTED |
| `20261118003200_vault_backed_email_provider_control_plane.sql` | 5790 | `6fb584bad452f416756a00a5be186070c2eb3f27` | NOT COMPUTED | NOT COMPUTED |
| `20261118003300_guest_checkout_origin_for_email_fulfillment.sql` | 81 | `8b42a8c84b445abc98162c96a53f2a7f1ac0f3cf` | NOT COMPUTED | NOT COMPUTED |
| `20261118003400_creator_screening_draft_creation.sql` | 2599 | `87249a1c09c20e4d50e223469007693b6dbd01f6` | NOT COMPUTED | NOT COMPUTED |
| `20261118003500_reconcile_payment_provider_vault_references.sql` | 185 | `8b8f8a0edfdb87b72e1e4b6483c4c344483459ee` | NOT COMPUTED | NOT COMPUTED |
| `20261118003600_enforce_business_kyb_evidence_on_studio_approval.sql` | 2398 | `2cc70bc12aba6bc63fbf903c0c269e2fc4e08b8b` | NOT COMPUTED | NOT COMPUTED |
| `20261118003700_claim_guest_tickets_by_verified_email.sql` | 899 | `86023b359165bdad0a11025d9f5df71268655614` | NOT COMPUTED | NOT COMPUTED |
| `20261118060000_enforce_approved_creator_publishing.sql` | 3337 | `b2730056e2d699c04c00051e0d5d4961cde475b9` | NOT COMPUTED | NOT COMPUTED |
| `20261118060500_require_approved_studio_for_creator_submissions.sql` | 7376 | `6ec1eb1352e3a802dcd5f316cc1166c65cd43f3a` | NOT COMPUTED | NOT COMPUTED |
| `20261118061000_prevent_duplicate_payment_transaction_fulfillment.sql` | 248 | `48f143fac29f595952dfd471811f8121fef1b894` | NOT COMPUTED | NOT COMPUTED |
| `20261118061500_remove_demo_payment_credentials.sql` | 294 | `a0db01eb2d471da24d8e87ea8dfbc46dedd8a858` | NOT COMPUTED | NOT COMPUTED |
| `20261118062000_validate_paystack_credentials_before_vault_activation.sql` | 5302 | `38c61f2279fc528239bf301215fb2ea12e539f2b` | NOT COMPUTED | NOT COMPUTED |
| `20261118070000_identity_verification_and_creator_policy.sql` | 5963 | `a44ebe45695fa6333618a17359adf9863aadced1` | NOT COMPUTED | NOT COMPUTED |
| `20261118083000_creator_direct_publishing_for_approved_accounts.sql` | 1926 | `6121a746b344632c8c4392ea15237ebd079f159f` | NOT COMPUTED | NOT COMPUTED |
| `20261118090000_country_aware_video_liveness_identity_submission.sql` | 4299 | `39cae5c64e0b37532bdb4b43435355996bb88164` | NOT COMPUTED | NOT COMPUTED |
| `20261118093000_vault_backed_business_verification_submission.sql` | 4191 | `5011b1f5168f57f3dd1a98faeee090da6ed04492` | NOT COMPUTED | NOT COMPUTED |
| `20261118094500_secure_kyb_storage_and_identity_name_match.sql` | 1178 | `73698e873d1e336271086e884125cec2fe0e6c87` | NOT COMPUTED | NOT COMPUTED |
| `20261118100000_support_verified_identity_for_business_submission.sql` | 5534 | `9fe653c818c0b4aa48b4d791bd6e4fab75d3d84b` | NOT COMPUTED | NOT COMPUTED |
| `20261118103000_sync_identity_review_records.sql` | 3799 | `53597eec3ee2bec88c904f48109e60738afba49a` | NOT COMPUTED | NOT COMPUTED |
| `20261118104500_lock_legacy_studio_financial_columns.sql` | 595 | `3eb543d56899f2e0a988fcec3bb82fcdd4c23258` | NOT COMPUTED | NOT COMPUTED |
| `20261118120000_revoke_business_identity_trigger_rpc_access.sql` | 102 | `8a1b742a75ee18cbac17c5f02b53665e9acc6358` | NOT COMPUTED | NOT COMPUTED |
| `20261118121500_persist_live_event_format_metadata.sql` | 638 | `54e72e80f8ba60dd32b8db6d91106d3383984ffc` | NOT COMPUTED | NOT COMPUTED |
| `20261118130000_grant_authenticated_studio_account_access.sql` | 456 | `feb095b38b267cfbe9d1ef6fa0d410308a122d41` | NOT COMPUTED | NOT COMPUTED |
| `20261118130756_secure_studio_account_submission_rpc.sql` | 1928 | `84766b36aa74d4c1599bb58e6cbb46678e3a7a06` | NOT COMPUTED | NOT COMPUTED |
| `20261118133000_persist_creator_industry_metadata.sql` | 1310 | `1c18083f78662fa95bb6d290bb33d151b4e9425e` | NOT COMPUTED | NOT COMPUTED |
| `20261118133000_service_provider_registry_v1.sql` | 6902 | `a333d0045c1a5f8b66953e9c075dfe714f7c7a3f` | NOT COMPUTED | NOT COMPUTED |
| `20261118134000_validate_creator_industry_metadata.sql` | 1814 | `38e8af5f5672cf69d5e666570f1b759a178043d5` | NOT COMPUTED | NOT COMPUTED |
| `20261118134500_enforce_single_active_provider_per_capability.sql` | 871 | `c2d0ac810c8f7f0e5c85c5013f031a6e08fd174a` | NOT COMPUTED | NOT COMPUTED |
| `20261118140000_creator_os_lifecycle_entitlements_and_provider_events.sql` | 21949 | `17a4fdf7e2aeb7b12ca8ea744a1ba14abfd561fa` | NOT COMPUTED | NOT COMPUTED |
| `20261118140000_secure_business_verification_runtime_material.sql` | 1466 | `8510c06c6b8087fb89bc50104e911f4ce2b586e0` | NOT COMPUTED | NOT COMPUTED |
| `20261118143000_sync_business_verification_from_studio_review.sql` | 1300 | `9a8d8880548c3ce371a5c80a23e92d23764b3ebd` | NOT COMPUTED | NOT COMPUTED |
| `20261118144500_allow_registry_payment_adapter_keys.sql` | 239 | `a89ccfd2c21863ef764dbdfc57762c0c9f1615c3` | NOT COMPUTED | NOT COMPUTED |
| `20261118150000_qualify_pgcrypto_random_bytes.sql` | 801 | `d831ad23461f501f177f018ed42a9b6ef3266582` | NOT COMPUTED | NOT COMPUTED |
| `20261118150000_secure_studio_account_self_status_rpc.sql` | 420 | `09ea7c8d93cdd5134dec787222f285e916c7819d` | NOT COMPUTED | NOT COMPUTED |
| `20261118151000_creator_os_hot_path_indexes.sql` | 1517 | `30c8be29ef47d25aa8db65c1a7c2194e45b84aee` | NOT COMPUTED | NOT COMPUTED |
| `20261118160000_paid_live_streaming_lifecycle.sql` | 1158 | `cc76342fdd35368a21d219488a44347d223bbee8` | NOT COMPUTED | NOT COMPUTED |
| `20261118173000_lock_stream_configs_to_service_role.sql` | 383 | `b0bda64ffdcdbde0ba8861137565a12a8a57b8d5` | NOT COMPUTED | NOT COMPUTED |
| `20261118190000_live_ticket_payment_fulfillment.sql` | 4006 | `5d24b7c7126dcf21f5927c90ee2ca8d560bf7140` | NOT COMPUTED | NOT COMPUTED |
| `20261118195000_creator_live_vod_submission_types.sql` | 591 | `1554b9a502c85ad4733d01341b849f72d0927e61` | NOT COMPUTED | NOT COMPUTED |
| `20261118203000_live_guest_ticket_claim.sql` | 4938 | `e3f6f6a004a4435f323124a1975c1fe6d16ba5f0` | NOT COMPUTED | NOT COMPUTED |
| `20261118204500_require_verified_email_for_live_ticket_claim.sql` | 1171 | `4d48cc8ae0512c174495b7b8edcc05a1407f3e34` | NOT COMPUTED | NOT COMPUTED |
| `20261118221500_allow_guest_ticket_claim_after_expiry.sql` | 1169 | `8f388deacac197626f796d5b634d996f9809e513` | NOT COMPUTED | NOT COMPUTED |
| `20261118230000_creator_live_event_self_publish.sql` | 5474 | `0af8193829c4ef9a2d93081480837bc68d0775ea` | NOT COMPUTED | NOT COMPUTED |
| `20261118231500_creator_self_publish_content_creation.sql` | 6080 | `6d396f1614a695c27403bcfbbd5b876a049b9a66` | NOT COMPUTED | NOT COMPUTED |
| `20261118231600_creator_live_event_initial_admission_prices.sql` | 2692 | `d4e5f45f65d3e34349fb6c7264aaab3936d57263` | NOT COMPUTED | NOT COMPUTED |
| `20261118234000_provider_registry_priority_runtime_selection.sql` | 1234 | `f842a7422f1e4cbbceedffaf5a91bd94169a95fe` | NOT COMPUTED | NOT COMPUTED |
| `20261118234500_provider_registry_priority_from_runtime_settings.sql` | 1048 | `63e21779fc38f5b80e58a17ad340b9eb836bd2d6` | NOT COMPUTED | NOT COMPUTED |
| `20261118235000_provider_admin_vault_secret_resolution.sql` | 760 | `5d279ec33ae611f1b1f4562914c8faafbe325f69` | NOT COMPUTED | NOT COMPUTED |
| `20261118235500_provider_test_live_vault_credentials.sql` | 11007 | `c070e2db2adc64f17b5d965ae576995f987afb0b` | NOT COMPUTED | NOT COMPUTED |
| `20261118240000_require_webhook_secrets_for_active_payment_and_stream_providers.sql` | 6667 | `71d5ce0976ff9f4d381b06b8e35e5030fc3c0295` | NOT COMPUTED | NOT COMPUTED |
| `20261118240500_register_existing_paystack_test_vault_credential.sql` | 1423 | `5ba9d790543e547c1edcf4cded440f5b41f7b8e2` | NOT COMPUTED | NOT COMPUTED |
| `20261118241000_atomic_creator_live_event_publish.sql` | 2955 | `79cf5ae9ec36d95914eca12ce4aa3f66d22512ab` | NOT COMPUTED | NOT COMPUTED |
| `20261118242000_native_release_domain_routing.sql` | 5229 | `37bd286b728c92523c3081fa25d39300f9c58cc3` | NOT COMPUTED | NOT COMPUTED |
| `20261118242500_release_domain_owner_visibility_and_defaults.sql` | 662 | `9daab72a487c17de6a36d47ec2714c3a1a25d892` | NOT COMPUTED | NOT COMPUTED |
| `20261118243000_set_degametv_domains_and_runtime_release_root.sql` | 3293 | `ce8a2a6526ed63d19891d86e5ae2eac215492fda` | NOT COMPUTED | NOT COMPUTED |
| `20261118244000_canonical_screening_ticket_playback_sessions.sql` | 4128 | `f064e7331ee65098c2391869b618769b0c852ee1` | NOT COMPUTED | NOT COMPUTED |
| `20261118245500_align_playback_sessions_to_canonical_live_tickets.sql` | 4469 | `99499e0b5772fcd43d7d556e5366ccb56d41c812` | NOT COMPUTED | NOT COMPUTED |
| `20261118246000_mode_aware_canonical_ticket_playback.sql` | 3319 | `8cec3f2ba80e36909d0b2759dc51b096ee8f16e4` | NOT COMPUTED | NOT COMPUTED |
| `20261118247000_runtime_domain_root_reconciliation.sql` | 3668 | `82745784be1e0cd84840742534995c6d065a4aae` | NOT COMPUTED | NOT COMPUTED |
| `20261118250000_public_guest_catalog_access.sql` | 1664 | `50572a28a112630b6758b6f9d9e6f1374fcd1e7a` | NOT COMPUTED | NOT COMPUTED |
| `20261118251000_harden_guest_catalog_column_grants.sql` | 1622 | `f7fcb3a3578e814f4c0440590bcb490565c9350f` | NOT COMPUTED | NOT COMPUTED |
| `20261118252000_scope_catalog_admin_policies_to_authenticated.sql` | 763 | `e5d49437e3c13afe9c9b040dba473dcdbed5027f` | NOT COMPUTED | NOT COMPUTED |
| `20261118260000_creator_studio_publish_metadata_contract.sql` | 1756 | `1b046ae47a786985e04d7a67a3020e2f55ab1d95` | NOT COMPUTED | NOT COMPUTED |
| `20261118261000_creator_release_strategy_metadata.sql` | 775 | `9ed579ad9e31508f8fad3ee90f2c6f1b96d19024` | NOT COMPUTED | NOT COMPUTED |
| `20261119055046_global_runtime_localization_and_safe_release_control_plane.sql` | 7269 | `23f75999be22d45520cb8e77a8705699bfec84c3` | NOT COMPUTED | NOT COMPUTED |
| `20261119055805_add_vault_managed_fx_rates_provider_capability.sql` | 6983 | `3731b8d414fbb3c80b71247cfdaf954cb6515f90` | NOT COMPUTED | NOT COMPUTED |
| `20261119060309_seed_runtime_feature_control_baseline.sql` | 650 | `d7e54c21239c8ca37edcad4df40a7915aaab0b76` | NOT COMPUTED | NOT COMPUTED |
| `20261119063139_configurable_platform_base_currency_and_retire_static_fx_rates.sql` | 546 | `0cbdcd79d4dcf14767923148e775c2291ec3e534` | NOT COMPUTED | NOT COMPUTED |
| `20261119063321_index_uncovered_public_foreign_keys.sql` | 1457 | `1997f8766a834a5f8c37878e156e85121418d340` | NOT COMPUTED | NOT COMPUTED |
| `20261119063337_optimize_rls_auth_function_initplans.sql` | 1680 | `85e07b52ae7e084c067988fd393088dd22582044` | NOT COMPUTED | NOT COMPUTED |
| `20261119063359_wallet_balances_by_currency.sql` | 1072 | `9425dfd6808be82e541e12a878e1b6171768cf76` | NOT COMPUTED | NOT COMPUTED |
| `20261119063919_expand_country_currency_rules_to_iso_territories.sql` | 6106 | `9f598ef9ede52cd8b53418e14dc433f315154493` | NOT COMPUTED | NOT COMPUTED |
| `20261119064013_secure_multi_currency_wallet_withdrawal_requests.sql` | 3036 | `e631bb69f6c43bc0062ee7f24ae26ae54712f239` | NOT COMPUTED | NOT COMPUTED |
| `20261119064059_fix_wallet_withdrawal_audit_entity_uuid.sql` | 2325 | `b5614a8e23986582019bbfc105defdac44cd31f4` | NOT COMPUTED | NOT COMPUTED |
| `20261119064344_seed_global_route_feature_controls.sql` | 778 | `1d44c3026d3ee319c067b0b92f23f4835dc39101` | NOT COMPUTED | NOT COMPUTED |
| `20261119064406_seed_admin_dashboard_marketing_feature_controls.sql` | 502 | `0db9eeeb27c30e316021d17e7a0682e0accfd0c9` | NOT COMPUTED | NOT COMPUTED |
| `20261119064426_enforce_canary_before_full_feature_release.sql` | 2859 | `864f717340a9a853f69fa4c6d62e3d57ccf8c6a8` | NOT COMPUTED | NOT COMPUTED |
| `20261119064801_add_provider_routing_priority_control.sql` | 1856 | `a23221235c3e7457c5a59730411a59c5ee8f515c` | NOT COMPUTED | NOT COMPUTED |
| `20261119065704_global_currency_guest_order_and_provider_mode.sql` | 3810 | `22b2744d93cc21aefe8e43b9bfb24ff73353bc6a` | NOT COMPUTED | NOT COMPUTED |
| `20261119065807_preserve_live_payment_major_amount_and_guest_claim_recovery.sql` | 3953 | `95fbd7fc32a5f33bd3c24842a99c28f6c4ae3b46` | NOT COMPUTED | NOT COMPUTED |
| `20261119070104_claim_guest_live_payment_email_delivery.sql` | 944 | `6a508b317292d7ce4f8b65fc59b5fb5ac63632b4` | NOT COMPUTED | NOT COMPUTED |
| `20261119070122_allow_claiming_live_payment_email_before_fulfillment.sql` | 856 | `c040e8ba1b89ccdf24665405a3bf0286ea255558` | NOT COMPUTED | NOT COMPUTED |
| `20261119070334_creator_revenue_ledger_for_global_ticket_sales.sql` | 10044 | `7386b4ecaa2c67f00abd1788b02cd47d4a713f56` | NOT COMPUTED | NOT COMPUTED |
| `20261119070412_central_payment_refunds_and_creator_ledger_reversal.sql` | 4251 | `7497d708c6932b36a5433b859468353630dfc79b` | NOT COMPUTED | NOT COMPUTED |
| `20261119070529_make_refund_finalization_retryable.sql` | 3562 | `37b31e7ce0e806592df86194c658b89323a90bdd` | NOT COMPUTED | NOT COMPUTED |
| `20261119070625_retain_provider_checkout_references.sql` | 512 | `93725d159c4b42d13648b6ce8b07120bf61a7f6a` | NOT COMPUTED | NOT COMPUTED |
| `20261119071027_tighten_public_rpc_grants_and_refund_fk_indexes.sql` | 575 | `2f8c05946b8a38a871d3ed59f8c4ac13afae58f7` | NOT COMPUTED | NOT COMPUTED |
| `20261119071329_creator_pricing_in_platform_base_currency.sql` | 5727 | `1c7cc3288b13bc8ca0e932f6d35f93feeca67d90` | NOT COMPUTED | NOT COMPUTED |
| `20261119074220_scheduled_presales_private_screenings_gifting_and_settlement_holds.sql` | 14674 | `1ff6462e6c560eb0c368bb90d6ee132bbf8dca8f` | NOT COMPUTED | NOT COMPUTED |
| `20261119074256_require_verified_event_delivery_before_creator_settlement.sql` | 4156 | `1b5407bf2ae405dc5d53d5ed96dbd9cfc59c14c7` | NOT COMPUTED | NOT COMPUTED |
| `20261119090000_enable_screenings_realtime_for_native_clients.sql` | 381 | `e6e9cf76bfc79dad8992594190df476114b25f52` | NOT COMPUTED | NOT COMPUTED |
| `20261120004747_settlement_hold_release_after_verified_delivery.sql` | 4339 | `5096bdc3bf8daeed6c8846ef22d2bf07bb1ec023` | NOT COMPUTED | NOT COMPUTED |
| `20261120004804_restrict_public_event_discovery_visibility.sql` | 1145 | `fae18bd1a307586f8d9c7bb92e52fb6a8ea8c69b` | NOT COMPUTED | NOT COMPUTED |
| `20261120005548_restrict_direct_access_to_event_financial_tables.sql` | 823 | `67d5220155a64ac06853b253a3eb837fb8b403b7` | NOT COMPUTED | NOT COMPUTED |
| `20261120005608_atomic_early_bird_capacity_reservations.sql` | 4932 | `af6ef1c1377296d3c43de349157d7c7d46b14530` | NOT COMPUTED | NOT COMPUTED |
| `20261120005650_count_paid_early_bird_tickets.sql` | 2474 | `b541233c189975d1bf8ec00dc085691700e29fc5` | NOT COMPUTED | NOT COMPUTED |
| `20261120005723_enforce_event_settlement_before_wallet_eligibility.sql` | 8080 | `1113003f627ee0eb204e338325cc5da16e089519` | NOT COMPUTED | NOT COMPUTED |
| `20261120005731_count_canonical_ticket_sales_for_early_bird.sql` | 2444 | `8def9e2eeaec828bbbcfeb5b0c9752c310bf9abc` | NOT COMPUTED | NOT COMPUTED |
| `20261120010000_event_notification_outbox_worker_claim.sql` | 1075 | `a4d59101d75a6fc6bc4b59116e88083f7b7a822a` | NOT COMPUTED | NOT COMPUTED |
| `20261120010029_schedule_settlement_and_event_reservation_maintenance.sql` | 1152 | `d63ae4e63905fa52d06dcca5eefdced159d48157` | NOT COMPUTED | NOT COMPUTED |
| `20261120010118_revoke_early_bird_trigger_function_execute.sql` | 105 | `7e2c57de37bef7ab5a6c9cdb340de7d513140dbc` | NOT COMPUTED | NOT COMPUTED |
| `20261120010231_secure_free_ticket_claim_for_private_events.sql` | 3434 | `09b86d9f06aa3cb42eee1675ab2fedb8c678dbfc` | NOT COMPUTED | NOT COMPUTED |
| `20261120010320_event_contribution_payment_and_settlement.sql` | 3717 | `560c69cc7c51aa3bc2ba1e860fe64e01fe48b5af` | NOT COMPUTED | NOT COMPUTED |
| `20261120010449_release_contribution_ledger_after_event_hold.sql` | 1530 | `ae0f3e622f3ea151398905e8436f0f30fa57b22c` | NOT COMPUTED | NOT COMPUTED |
| `20261120010624_creator_contribution_history_rpc.sql` | 1037 | `cc886d5c1259ef10dc118031f69722f94a37c31d` | NOT COMPUTED | NOT COMPUTED |
| `20261120010644_public_event_contribution_feed.sql` | 2585 | `1325c5c911daca28c3a127273fcf06da913e43f1` | NOT COMPUTED | NOT COMPUTED |
| `20261120010653_allow_live_stream_invitation_feed.sql` | 2702 | `d7561e9972d313abda7104418d7d97ee815d9cf6` | NOT COMPUTED | NOT COMPUTED |
| `20261120010928_mark_event_settlement_hold_refunded.sql` | 3228 | `f4fd8db942ca529bf6436e635674b753f9b27c57` | NOT COMPUTED | NOT COMPUTED |
| `20261120011133_event_contribution_refund_support.sql` | 4921 | `85c8f59599371f5fcbbe596798fa112a17999253` | NOT COMPUTED | NOT COMPUTED |
| `20261120011237_schedule_private_event_notification_delivery.sql` | 1944 | `dcd65c880a46d63f9d71c742e570e263d36de974` | NOT COMPUTED | NOT COMPUTED |
| `20261120011409_public_read_enabled_currency_rules.sql` | 453 | `41b384c2399fd9e8bee4f6d116aaaefd5451949f` | NOT COMPUTED | NOT COMPUTED |
| `20261120011532_notify_creator_on_contribution.sql` | 2258 | `093fe523eb6ed3b921b4624446b2efb504b701b5` | NOT COMPUTED | NOT COMPUTED |
| `20261120011603_event_cancellation_notifications.sql` | 1936 | `9a4966d5a70df1db1c2db231e60ed8b8e5fe43ac` | NOT COMPUTED | NOT COMPUTED |
| `20261120011635_block_free_claim_after_event_cancellation.sql` | 3492 | `a9e0b0446e1aa1c73029ef63770e79c363b3f3a7` | NOT COMPUTED | NOT COMPUTED |
| `20261120013052_support_center_foundation.sql` | 6288 | `b84e380da77b67b3ae0b002c7e02c4f62a22448f` | NOT COMPUTED | NOT COMPUTED |
| `20261120013102_support_agent_workflow_and_private_grants.sql` | 948 | `b923e3343de1eab0d490800b6067180fa240cddb` | NOT COMPUTED | NOT COMPUTED |
| `20261120013222_support_least_privilege_table_grants.sql` | 473 | `8dd3a43dcb146653c40b94106d13d92a3bf1dcc6` | NOT COMPUTED | NOT COMPUTED |
| `20261120013243_support_realtime_publication.sql` | 141 | `82702abf37d23a5ad0aa699b3bed39d0ac54e2fc` | NOT COMPUTED | NOT COMPUTED |
| `20261120013536_universal_content_tipping_and_gift_catalog.sql` | 8587 | `66fd3b52cf5316c219065d2db71dd08e368b027d` | NOT COMPUTED | NOT COMPUTED |
| `20261120013602_content_support_feed_and_creator_history.sql` | 2050 | `3a545f5b0d6bcfd0b85eaf979708d125680b2ca2` | NOT COMPUTED | NOT COMPUTED |
| `20261120013718_allow_gift_catalog_currency_variants.sql` | 332 | `6c7d28c18e3ce05c86b3dca01edf6f7978d5543b` | NOT COMPUTED | NOT COMPUTED |
| `20261120013758_support_agent_inbox_sla_and_message_lifecycle.sql` | 2111 | `68507922a86ec5fd0fbf7bcdae56187c946e7bcc` | NOT COMPUTED | NOT COMPUTED |
| `20261120013850_support_agent_queue_and_message_lifecycle.sql` | 1536 | `b03a2bfe0566d5f30f450bcad6065d25acb6ef72` | NOT COMPUTED | NOT COMPUTED |
| `20261120013852_unified_user_support_transaction_history.sql` | 1298 | `939f0efe38aa1bcf2e78303c1edf96897ab928da` | NOT COMPUTED | NOT COMPUTED |
| `20261120013931_restrict_support_agent_ticket_assignment_and_replies.sql` | 974 | `6abb2ec80774aec25820a73c7584cf281cd31e8d` | NOT COMPUTED | NOT COMPUTED |
| `20261120013944_content_contribution_notification_outbox_support.sql` | 2009 | `011529a69276e00dc6c302cf51b762ff71d934be` | NOT COMPUTED | NOT COMPUTED |
| `20261120013958_fix_contribution_ledger_idempotency.sql` | 3184 | `08e2ed45eba2e2470c2082eed0cee560fe14e043` | NOT COMPUTED | NOT COMPUTED |
| `20261120014004_support_live_chat_channel_and_knowledgebase_admin.sql` | 1040 | `fada3469a82e2235b85dc4db54a925d99b095191` | NOT COMPUTED | NOT COMPUTED |
| `20261120014010_revalidate_content_settlement_target_updates.sql` | 364 | `0373fe53d1e53933467c7cf352d462e299f75f23` | NOT COMPUTED | NOT COMPUTED |
| `20261120014049_gift_visual_metadata_in_public_support_feeds.sql` | 4478 | `fabeae28133bf763cfc58c0f42d3136215c067bf` | NOT COMPUTED | NOT COMPUTED |
| `20261120014055_revalidate_content_settlement_target_updates.sql` | 364 | `37549f177fa828a1268b264b9443ab07b1aed7e5` | NOT COMPUTED | NOT COMPUTED |
| `20261120014207_support_live_chat_and_knowledgebase_admin.sql` | 3599 | `088ec37f4ee377bc875a7502f19f6471ed9b4eb6` | NOT COMPUTED | NOT COMPUTED |
| `20261120014211_support_column_level_privileges_and_ticket_integrity.sql` | 1444 | `a08a933caf477de5501bd6e79523fd04a1d9ee36` | NOT COMPUTED | NOT COMPUTED |
| `20261120014219_allow_admin_agent_upsert_conflict_key.sql` | 110 | `b698485b7814ff4a8ca6f2f5b08d6c7aeea41029` | NOT COMPUTED | NOT COMPUTED |
| `20261120014258_reopen_resolved_support_tickets_on_user_reply.sql` | 722 | `041869c9b3216e1788de7726c3f3559184993853` | NOT COMPUTED | NOT COMPUTED |
| `20261120014338_configurable_support_sla_policies_and_deadlines.sql` | 2254 | `b21ad13581c142d1f1b0a98eac9d117a9ef03bad` | NOT COMPUTED | NOT COMPUTED |
| `20261120014359_record_support_first_response_sla.sql` | 880 | `4beb9cac64229f616eeb91b4534bb95bf7766d2e` | NOT COMPUTED | NOT COMPUTED |
| `20261120014459_private_support_attachments_and_message_validation.sql` | 3106 | `7bcca17fa0fe421739d702488a306524cbefb7da` | NOT COMPUTED | NOT COMPUTED |
| `20261120014521_improve_wallet_support_transaction_counterparties.sql` | 1378 | `e6c0fcd294ee00614b3ea032cd689948f8cfd2b7` | NOT COMPUTED | NOT COMPUTED |
| `20261120014552_hide_internal_support_attachments_from_ticket_owners.sql` | 670 | `057f7dfc3636dd91c8b3e7cd2c67db3f146a46f8` | NOT COMPUTED | NOT COMPUTED |
| `20261120014903_contribution_checkout_idempotency.sql` | 678 | `c041347f15c3eec011a538a779b9afd62af6a837` | NOT COMPUTED | NOT COMPUTED |
| `20261120015009_restrict_wallet_ledger_to_read_only_clients.sql` | 116 | `41cbb20dab9ac7f16a08a32c590a315517b47331` | NOT COMPUTED | NOT COMPUTED |
| `20261120015027_restrict_withdrawal_request_client_mutations.sql` | 197 | `247655f6f8024f39cda61e199549448dd1cb3530` | NOT COMPUTED | NOT COMPUTED |
| `20261120015123_unified_authenticated_wallet_activity.sql` | 3544 | `261b06b6aa79ac0dfedb97c426be6bbfbcdb2ef7` | NOT COMPUTED | NOT COMPUTED |
| `20261120015300_protect_live_stream_credentials_from_client_reads.sql` | 1610 | `11fb6618d9b40db42bf82e7a43036b278d1e792c` | NOT COMPUTED | NOT COMPUTED |
| `20261120015354_secure_public_catalog_views.sql` | 2218 | `4a0a3037b73ed7043f72e074624595534d57e79b` | NOT COMPUTED | NOT COMPUTED |
| `20261120015440_public_catalog_views_select_only.sql` | 216 | `8c106aab15997fc5679ceaa8544272015e1622dc` | NOT COMPUTED | NOT COMPUTED |
| `20261120015503_public_content_catalog_creation_sorting.sql` | 302 | `9fdd6bb38026efb874db363eac2d62a84cd3ed9b` | NOT COMPUTED | NOT COMPUTED |
| `20261120015620_isolate_public_catalogue_from_creator_media.sql` | 1815 | `5bbc44d61996e126cebe4549fea91ecbf67625b8` | NOT COMPUTED | NOT COMPUTED |
| `20261120015658_extend_public_screening_checkout_fields.sql` | 1121 | `1c552fdff5a29eb121ed9473ee9af947d2701b49` | NOT COMPUTED | NOT COMPUTED |
| `20261120015926_authorize_legacy_screening_ticket_playback.sql` | 4179 | `d3b2c6820d0c680f4255c6d93f75f00c08d3b1dc` | NOT COMPUTED | NOT COMPUTED |
| `20261120020047_fail_closed_legacy_playback_session_authorization.sql` | 4179 | `d3b2c6820d0c680f4255c6d93f75f00c08d3b1dc` | NOT COMPUTED | NOT COMPUTED |
| `20261120020218_unify_screening_playback_concurrency_limits.sql` | 8274 | `3b99c826980e927579ae567523597db5ea30d718` | NOT COMPUTED | NOT COMPUTED |
| `20261120020550_secure_column_scoped_public_catalogue.sql` | 2214 | `c3a467747e5069f943898d2c641382d762630ede` | NOT COMPUTED | NOT COMPUTED |
| `20261120020655_restrict_client_financial_and_identity_table_mutations.sql` | 378 | `14d89696b42566bfed623e7917d37baed26816dd` | NOT COMPUTED | NOT COMPUTED |
| `20261120020759_restrict_tenant_channel_and_promo_public_data.sql` | 1768 | `ab1b0947d402e1307ee2037629194957fddc7acb` | NOT COMPUTED | NOT COMPUTED |
| `20261120020910_admin_tenant_inventory_and_status_controls.sql` | 2306 | `dcf470d3c1836266af3e1b4b23b107ea8f4d7e0c` | NOT COMPUTED | NOT COMPUTED |
| `20261120021124_support_ticket_reopen_and_customer_rating.sql` | 1363 | `29e172adbe5abe2c054085dbbfbd93a1d58132ac` | NOT COMPUTED | NOT COMPUTED |
| `20261120021233_provider_health_status_tracking.sql` | 501 | `1ecd9667d637ff02f37903c715538d1edd5704df` | NOT COMPUTED | NOT COMPUTED |
| `20261120021406_route_only_to_healthy_provider_bindings.sql` | 1589 | `4277c93b4148f370641e6c5b646317da0c3826f2` | NOT COMPUTED | NOT COMPUTED |
| `20261120021502_expose_public_event_visibility_flags_in_catalogue.sql` | 1136 | `1910ecd0504297485e6e7176596557b754fa0f86` | NOT COMPUTED | NOT COMPUTED |
| `20261120022851_phase1_platform_foundations.sql` | 13913 | `58d9c06f180e5caeadd96a2d5b1b9eafaed0cd6f` | NOT COMPUTED | NOT COMPUTED |
| `20261120023008_phase1_runtime_adapters.sql` | 3206 | `08eb24c4690009a011a9e4c494c337917a7a3ae2` | NOT COMPUTED | NOT COMPUTED |
| `20261120023626_allow_ai_provider_capabilities.sql` | 868 | `5a663ed259446c5f9e6582a723eab11e9e9da2b0` | NOT COMPUTED | NOT COMPUTED |
| `20261120023813_financial_currency_snapshots.sql` | 3564 | `b74f5c45b26e78db0fd905fe73f064b99a7e188a` | NOT COMPUTED | NOT COMPUTED |
| `20261120024254_harden_financial_currency_snapshots_and_classify_internal_tables.sql` | 9190 | `7c16e4d1fa4d416b4925b248d8d560e0c3640c9c` | NOT COMPUTED | NOT COMPUTED |
| `20261120024312_fix_currency_snapshot_safe_ticket_lookup.sql` | 4670 | `cf7f98f7dffcaadc84d560b7dc19d9381506937f` | NOT COMPUTED | NOT COMPUTED |
| `20261120024424_atomic_platform_release_transitions.sql` | 6096 | `a6abeac1e2dd2f9c05676aafac6abd75612bcc93` | NOT COMPUTED | NOT COMPUTED |
| `20261120024502_fix_atomic_release_actor_verification.sql` | 6177 | `fc104614d11bee813fa56d3f9d7cdc7e7142a3a5` | NOT COMPUTED | NOT COMPUTED |
| `20261120024654_enable_ordered_multi_provider_failover.sql` | 9113 | `1245b20cf76c1fe8dd6ae441a9957b986c1949e0` | NOT COMPUTED | NOT COMPUTED |
| `20261120024733_enable_ordered_multi_provider_failover.sql` | 9113 | `1245b20cf76c1fe8dd6ae441a9957b986c1949e0` | NOT COMPUTED | NOT COMPUTED |
| `20261120024755_remove_single_provider_enforcement_trigger.sql` | 475 | `15fa9c1f35bfc1817fdffa100da29e6ead8394f6` | NOT COMPUTED | NOT COMPUTED |
| `20261120024956_derive_only_authoritative_settlement_currency.sql` | 5357 | `6a4700d640794e7e54678bd4f86b733428194818` | NOT COMPUTED | NOT COMPUTED |
| `20261120025052_version_vault_provider_secret_rotations.sql` | 10898 | `32b2535e1fa1ee29258c6e7ae903b38214423968` | NOT COMPUTED | NOT COMPUTED |
| `20261120025151_reactivate_existing_provider_vault_versions.sql` | 6483 | `8c286735b1e4f764fb004051947d56eefd74b13c` | NOT COMPUTED | NOT COMPUTED |
| `20261120030048_canonicalize_provider_priority_order.sql` | 1571 | `dc40ca1a1c343ea006ba9a8e73fbca8a03ff34e7` | NOT COMPUTED | NOT COMPUTED |
| `20261120030256_classify_graphql_and_scope_public_content.sql` | 6521 | `142c330d6370610103490cd782926384c30a8802` | NOT COMPUTED | NOT COMPUTED |
| `20261120030343_restrict_withdrawal_bank_account_access.sql` | 1657 | `39cd6a9ac5034fd7708fb24ee62bfb9b730a119b` | NOT COMPUTED | NOT COMPUTED |
| `20261120030402_atomic_withdrawal_approval_transitions.sql` | 2422 | `db951d70d92f2bd911df2a81c8fac4c869abd389` | NOT COMPUTED | NOT COMPUTED |
| `20261120030823_vault_encrypt_withdrawal_bank_details.sql` | 4918 | `1ff598b54089af84faf1675151786ccfd6f3f6be` | NOT COMPUTED | NOT COMPUTED |
| `20261120030831_hide_vault_references_from_withdrawal_transition.sql` | 2201 | `02d2e8c5716b7a0e9d185bd9dd68c36b6109bee0` | NOT COMPUTED | NOT COMPUTED |
| `20261120030911_enforce_vault_only_withdrawal_bank_data.sql` | 661 | `253aa150cc33745c1703fe7543481c1da7664716` | NOT COMPUTED | NOT COMPUTED |
| `20261120030939_validate_normalized_withdrawal_account_identifier.sql` | 3192 | `228588a8acd14116476f11d0e8bf219c296b36f7` | NOT COMPUTED | NOT COMPUTED |
| `20261120031656_capture_high_risk_platform_security_alerts.sql` | 2585 | `5e70f495eae4bbed7eaa1ab247e0a4a03633ebf0` | NOT COMPUTED | NOT COMPUTED |
| `20261120031710_atomic_security_alert_resolution.sql` | 1785 | `ccbedcfc8a0368ffd3b7ebed707ba9c2fd636034` | NOT COMPUTED | NOT COMPUTED |
| `20261120031936_retire_legacy_provider_and_runtime_admin_rpc_paths.sql` | 1048 | `4a4bf3c6634adaa9592e8a296448903f23a9053a` | NOT COMPUTED | NOT COMPUTED |
| `20261120032048_flag_canary_health_anomalies.sql` | 3811 | `bbdd03ac13d1b7824436524234a9ff38775a9ebf` | NOT COMPUTED | NOT COMPUTED |
| `20261120032120_fix_canary_observation_timestamp_column.sql` | 2093 | `1bfd3ce95617fcd1badd274f4af42d5929dd5513` | NOT COMPUTED | NOT COMPUTED |
| `20261120032145_fix_canary_alert_dedupe_conflict_target.sql` | 2081 | `54bd043e608709133e86c04d4118494ad650081c` | NOT COMPUTED | NOT COMPUTED |
| `20261120032313_classify_public_graphql_catalogue_surfaces.sql` | 1936 | `0f4c78c54ec01f2df5f35a273ca60f2e6872658b` | NOT COMPUTED | NOT COMPUTED |
| `20261120032427_atomic_audited_platform_branding_update.sql` | 2293 | `7bb1686994e94a8bbdb44e490eeca7b0744652dc` | NOT COMPUTED | NOT COMPUTED |
| `20261120120000_phase2_creator_os_spixie_media.sql` | 34183 | `6ade6c9043daa5cdb1b7e8b5e9d7cc781418c7b9` | NOT COMPUTED | NOT COMPUTED |
| `20261120150000_phase2_storefront_runtime_metadata.sql` | 1353 | `79352d4a20bcacc7ab941eb8977fef7767ab1680` | NOT COMPUTED | NOT COMPUTED |
| `20261120160000_phase2_screening_currency_immutable.sql` | 780 | `814a4492f0c1ffa8de84c34b93dd3cd2e08e87eb` | NOT COMPUTED | NOT COMPUTED |
| `20261120170000_phase2_screening_base_currency_immutable.sql` | 992 | `fcf14cba4afa70ca7d3012653cf4bd8c57699c82` | NOT COMPUTED | NOT COMPUTED |
| `20261120180000_phase2_atomic_invitation_acceptance.sql` | 3486 | `5de362a3e1c88d8207acea039293d2cbb51e85bd` | NOT COMPUTED | NOT COMPUTED |
| `20261120190000_phase2_durable_media_worker_schedule.sql` | 2003 | `e29c75411c01eaad722ce559ce5d8ded83136376` | NOT COMPUTED | NOT COMPUTED |
| `20261120200000_phase2_worker_header_alignment.sql` | 782 | `a75c5bfd2eae1f8e88c959b380c572acbf2093d6` | NOT COMPUTED | NOT COMPUTED |
| `20261120210000_phase2_transcoder_callback_secret.sql` | 849 | `7eeb33dd1205cb72359adf1f166af8330f385259` | NOT COMPUTED | NOT COMPUTED |
| `20261120221825_personal_stored_value_wallet_and_wallet_funded_gifting.sql` | 23908 | `2cd16b5f9d88191f748d62c7859b231c702bab1d` | NOT COMPUTED | NOT COMPUTED |
| `20261120221956_personal_wallet_leaderboard_currency_partition.sql` | 2317 | `0425660feed7a8acdb292facfc0e994c875be1ce` | NOT COMPUTED | NOT COMPUTED |
| `20261120222947_personal_wallet_contribution_refund_hold_reversal.sql` | 3086 | `57c53614afa6f1c854b9426d54ed910ae3c8ce70` | NOT COMPUTED | NOT COMPUTED |
| `20261120223049_personal_wallet_definer_search_path_hardening.sql` | 708 | `6a0359ccfe8714fca2fb2a61f31f6fcff60fbd18` | NOT COMPUTED | NOT COMPUTED |
| `20261120223327_unify_personal_and_creator_wallet_activity_without_duplicates.sql` | 4958 | `2e642436f3eff96130380dfb8c2166a1bf49761c` | NOT COMPUTED | NOT COMPUTED |
| `20261120230000_phase2_multi_hostname_per_production.sql` | 572 | `020202fb9a1579506a5351671549fd22964c9b6e` | NOT COMPUTED | NOT COMPUTED |
| `20261120240000_phase2_domain_ssl_provider_binding.sql` | 384 | `398b09f36d65ca494dc1268cbffa91baacf31b64` | NOT COMPUTED | NOT COMPUTED |
| `20261121034227_unified_ticket_entitlements_and_screening_settlement_alignment.sql` | 6222 | `3c0583d7c187e8d7495b569b7ecb8e1471cd45aa` | NOT COMPUTED | NOT COMPUTED |
| `20261121034814_personal_wallet_ticket_purchase_and_refund.sql` | 17896 | `355bced60b91b6e65fcf5136116b5c87736dcbb9` | NOT COMPUTED | NOT COMPUTED |
| `20261121034852_fix_personal_wallet_live_ticket_stream_mapping.sql` | 7046 | `9fa5273476ff6a98e008423b400df805e47eaffa` | NOT COMPUTED | NOT COMPUTED |
| `20261121035409_assert_authenticated_wallet_ticket_owner.sql` | 443 | `faa4ad53790cad454e0bb124a24d510048eb3d41` | NOT COMPUTED | NOT COMPUTED |
| `20261121165701_pass3b_stream_idempotency_support_operating_hours_sla_escalation.sql` | 7804 | `22fedbb50590faafd969d43ab9090b62dd387f15` | NOT COMPUTED | NOT COMPUTED |
| `20261121173956_pass3b_replay_callback_ordering.sql` | 6364 | `2c6f081f8411ecb49e89e929f83034d23cc18dd4` | NOT COMPUTED | NOT COMPUTED |
| `20261121174045_pass3b_support_escalation_admin_read.sql` | 606 | `3c979543da01703f9d646073ae15544b7ba217a8` | NOT COMPUTED | NOT COMPUTED |
| `20261121174103_pass3b_webhook_replay_draft_reconciliation.sql` | 7307 | `4d5d1c7c6bad18f96c5b3b4106a4dc136d749a05` | NOT COMPUTED | NOT COMPUTED |
| `20261121174229_pass3b_support_operating_hours_public_read.sql` | 301 | `cacfacd589741bd07a5ee74a0b0115ef16618c2b` | NOT COMPUTED | NOT COMPUTED |
| `20261121190000_pass4b_remove_duplicate_provider_event_index.sql` | 228 | `da403c7545ad061c4fc852ed43240211eb2eabb8` | NOT COMPUTED | NOT COMPUTED |
| `20261121200000_pass4b_harden_media_worker_definer_grants.sql` | 1679 | `d97f14cd0ad5f68dbadbc4555a4064630ab612d2` | NOT COMPUTED | NOT COMPUTED |
| `20261121200500_pass4b_correct_definer_search_path_tokens.sql` | 1506 | `4d8ff469a2617afe5e673e4c279ae64fd4dcf3e7` | NOT COMPUTED | NOT COMPUTED |
| `20261121210000_align_wallet_withdrawal_reservations.sql` | 1879 | `5ea8074884679d80e61ce96e02a36d56ad97de4a` | NOT COMPUTED | NOT COMPUTED |
| `20261121220000_scope_financial_and_ticket_policies_to_authenticated.sql` | 846 | `6304f07d580a25a02bd2ff9d514b52a3abd54384` | NOT COMPUTED | NOT COMPUTED |
| `20261121230000_revoke_client_structural_table_privileges.sql` | 387 | `4052635488d367762e834ad1a64659818753bcc8` | NOT COMPUTED | NOT COMPUTED |
| `20261121235000_enforce_private_invitation_at_legacy_playback.sql` | 5655 | `8360c9a97539a7642a8f7beee404b4e0f1828329` | NOT COMPUTED | NOT COMPUTED |
| `20261216020000_canonical_live_chat_polls_and_seat_reservations.sql` | 15585 | `fe84fbd00767f75b5df8cbfcd798c31a9de16286` | NOT COMPUTED | NOT COMPUTED |
| `20261216030000_link_live_streams_to_screenings.sql` | 635 | `b1e680e9dbb9ee5e1206b49efe22b0cd4bec932e` | NOT COMPUTED | NOT COMPUTED |
| `20261216050000_fix_screening_community_ticket_scope.sql` | 1956 | `b19119afdb61ded3ba7f377face3d7350202e372` | NOT COMPUTED | NOT COMPUTED |

[UNVERIFIED] Duplicate 14-digit timestamp-prefix validation was not completed. The inventory is filename-sorted by GitHub's directory response; duplicate timestamp status must not be inferred from the table.

### Remote migration ledger

[SUPABASE-VERIFIED] The Supabase migration listing contains the project migration records, including these three latest records:

| Remote version | Remote name |
|---|---|
| `20261216012739` | `20261216020000_canonical_live_chat_polls_and_seat_reservations` |
| `20261216013504` | `20261216030000_link_live_streams_to_screenings` |
| `20261216014311` | `fix_screening_community_ticket_scope` |

[STATIC-VERIFIED] The corresponding current local files are:
- `20261216020000_canonical_live_chat_polls_and_seat_reservations.sql`
- `20261216030000_link_live_streams_to_screenings.sql`
- `20261216050000_fix_screening_community_ticket_scope.sql`

[SUPABASE-VERIFIED] The first two remote version identifiers differ from the timestamp embedded in the remote name; the third remote record's version/name does not directly match the local timestamped filename. This is a version/name mapping discrepancy, not proof of SQL-content equivalence.

[UNVERIFIED] The pre-existing 2026-12-15 governance audit reported 274 local files, 272 remote rows, 245 local files matching 243 unique remote versions by normalized SQL hash, 26 same-name content mismatches, and three local-only / three remote-only candidates. The current directory query now reports **277** local files. Therefore those earlier totals and mappings are historical leads only; they have NOT been recomputed against this current tree and the current remote ledger. Do not use them as a completed reconciliation.

### Previously identified mismatch set — requires fresh hash confirmation

[UNVERIFIED] The prior audit identified these 26 same-name pairs as content mismatches. This is carried forward for triage only; current-tree SHA-256 confirmation is NOT TESTED.

1. `20261118003200_vault_backed_email_provider_control_plane.sql` ↔ remote `20261118050806` `vault_backed_email_provider_control_plane`
2. `20261118090000_country_aware_video_liveness_identity_submission.sql` ↔ `20261118052114` `country_aware_video_liveness_identity_submission`
3. `20261118243000_set_degametv_domains_and_runtime_release_root.sql` ↔ `20261118073013` `set_degametv_domains_and_runtime_release_root`
4. `20261118245500_align_playback_sessions_to_canonical_live_tickets.sql` ↔ `20261118073700` `align_playback_sessions_to_canonical_live_tickets`
5. `20261118260000_creator_studio_publish_metadata_contract.sql` ↔ `20261118090425` `creator_studio_publish_metadata_contract`
6. `20261120004747_settlement_hold_release_after_verified_delivery.sql` ↔ `20261120004747` `settlement_hold_release_after_verified_delivery`
7. `20261120013052_support_center_foundation.sql` ↔ `20261120013052` `support_center_foundation`
8. `20261120013102_support_agent_workflow_and_private_grants.sql` ↔ `20261120013102` `support_agent_workflow_and_private_grants`
9. `20261120013536_universal_content_tipping_and_gift_catalog.sql` ↔ `20261120013536` `universal_content_tipping_and_gift_catalog`
10. `20261120013758_support_agent_inbox_sla_and_message_lifecycle.sql` ↔ `20261120013758` `support_agent_inbox_sla_and_message_lifecycle`
11. `20261120013852_unified_user_support_transaction_history.sql` ↔ `20261120013852` `unified_user_support_transaction_history`
12. `20261120015123_unified_authenticated_wallet_activity.sql` ↔ `20261120015123` `unified_authenticated_wallet_activity`
13. `20261120024254_harden_financial_currency_snapshots_and_classify_internal_tables.sql` ↔ `20261120024254` `harden_financial_currency_snapshots_and_classify_internal_tables`
14. `20261120024424_atomic_platform_release_transitions.sql` ↔ `20261120024424` `atomic_platform_release_transitions`
15. `20261120024502_fix_atomic_release_actor_verification.sql` ↔ `20261120024502` `fix_atomic_release_actor_verification`
16. `20261120024654_enable_ordered_multi_provider_failover.sql` ↔ `20261120024654` `enable_ordered_multi_provider_failover`
17. `20261120024733_enable_ordered_multi_provider_failover.sql` ↔ `20261120024733` `enable_ordered_multi_provider_failover`
18. `20261120030256_classify_graphql_and_scope_public_content.sql` ↔ `20261120030256` `classify_graphql_and_scope_public_content`
19. `20261120221825_personal_stored_value_wallet_and_wallet_funded_gifting.sql` ↔ `20261120221825` `personal_stored_value_wallet_and_wallet_funded_gifting`
20. `20261120221956_personal_wallet_leaderboard_currency_partition.sql` ↔ `20261120221956` `personal_wallet_leaderboard_currency_partition`
21. `20261120222947_personal_wallet_contribution_refund_hold_reversal.sql` ↔ `20261120222947` `personal_wallet_contribution_refund_hold_reversal`
22. `20261121034814_personal_wallet_ticket_purchase_and_refund.sql` ↔ `20261121034814` `personal_wallet_ticket_purchase_and_refund`
23. `20261121034852_fix_personal_wallet_live_ticket_stream_mapping.sql` ↔ `20261121034852` `fix_personal_wallet_live_ticket_stream_mapping`
24. `20261121165701_pass3b_stream_idempotency_support_operating_hours_sla_escalation.sql` ↔ `20261121165701` `pass3b_stream_idempotency_support_operating_hours_sla_escalation`
25. `20261121174103_pass3b_webhook_replay_draft_reconciliation.sql` ↔ `20261121174103` `pass3b_webhook_replay_draft_reconciliation`
26. `20261121200000_pass4b_harden_media_worker_definer_grants.sql` ↔ `20261121192055` `pass4b_harden_media_worker_definer_grants`

### Previously identified one-sided candidates

[UNVERIFIED] These six candidates were identified by the previous audit and need fresh comparison against the 277-file tree and live ledger:

**Local-only candidates**
- `20261118001200_move_payment_gateway_secrets_to_vault.sql` — prior assessment: superseded by the remote Vault migration path.
- `20261118231500_creator_self_publish_content_creation.sql` — prior assessment: partial local form of the remote combined creator self-publish/context-validation migration.
- `20261119090000_enable_screenings_realtime_for_native_clients.sql` — prior assessment: realtime publication effect appeared present remotely.

**Remote-only candidates**
- `20261118050057` `configure_canonical_payment_return_origin` — prior assessment: applied configuration migration; do not replay blindly.
- `20261118063107` `creator_self_publish_content_context_validation` — prior assessment: remote combined migration.
- `20261120015926` `authorize_legacy_screening_ticket_playback` — prior assessment: remote-only; similarly named local migration maps elsewhere.

**Migration decision:** No repair, replay, baseline change, or migration-history edit is authorized by this artifact. First produce the full current raw/normalized SHA-256 manifest and exact remote version/name/hash mapping, then validate candidate semantics on an isolated database.

## 2. Object dependency and lifecycle map

### Foreign-key edges

[SUPABASE-VERIFIED] Live `information_schema` FK inspection returned these relevant edges (constraint names shown where returned):

- `content.parent_id → content.id` (`content_parent_id_fkey`); `content.tenant_id → tenants.id` (`content_tenant_id_fkey`).
- `screening_tickets.screening_id → screenings.id`.
- `tickets.content_id → content.id`; `tickets.stream_id → live_streams.id`; `tickets.tenant_id → tenants.id`.
- `guest_payment_orders.ticket_id → screening_tickets.id` (`guest_payment_orders_ticket_id_fkey`).
- `live_payment_orders.screening_id → screenings.id`; `live_payment_orders.stream_id → live_streams.id`.
- `screening_seat_reservations.screening_id → screenings.id`; `seat_id → screening_seats.id`; `screening_ticket_id → screening_tickets.id`; `ticket_id → tickets.id`; `guest_payment_order_id → guest_payment_orders.id`; `live_payment_order_id → live_payment_orders.id`.
- `screening_chat_messages.screening_id → screenings.id`.
- Additional inbound dependencies: `screening_playback_sessions.screening_id → screenings.id` and `ticket_id → tickets.id`; `payment_refunds.ticket_id → screening_tickets.id` and `live_ticket_id → tickets.id`; `loyalty_points.ticket_id → screening_tickets.id`; `live_streams.screening_id → screenings.id`; `screening_seats.screening_id → screenings.id`.
- Other screening dependants observed include event access invites, contributions, early-bird reservations, notification outbox, waitlist, reactions, comments, notifications, polls, and watch-party rooms. Other content dependants include rights declarations, lifecycle audit, contributions, notification outbox, settlement holds, filmmaker submissions, media jobs/uploads, release domains, revenue splits, watch history and watchlists.

[SUPABASE-VERIFIED] The canonical guest-payment order points to a **screening_tickets** row; the live-payment path creates a **tickets** row. The seat-reservation table contains separate nullable references for these two ticket types and for their respective payment orders. These are distinct ID domains and must not be interchanged.

### Trigger inventory

[SUPABASE-VERIFIED] Live trigger catalog for the eight requested tables returned:

- `content_creator_lifecycle_audit_insert` — AFTER INSERT → `audit_creator_content_insert()`.
- `content_creator_lifecycle_guard` — BEFORE INSERT or UPDATE of lifecycle_state / creator_base_currency → `enforce_creator_content_lifecycle()`.
- `content_preset_contract_sync` — BEFORE INSERT or UPDATE of type/metadata/dynamic_metadata/preset_type → `sync_content_preset_contract()`.
- `update_content_updated_at` — BEFORE UPDATE → `update_updated_at_column()`.
- `guest_payment_orders_currency_snapshot` — BEFORE INSERT/UPDATE → `stamp_financial_currency_snapshot()`.
- `live_payment_order_early_bird_reservation_sync` — AFTER UPDATE OF status → `sync_event_early_bird_reservation_payment()`.
- `live_payment_orders_currency_snapshot` — BEFORE INSERT/UPDATE → `stamp_financial_currency_snapshot()`.
- `screening_tickets_currency_snapshot` — BEFORE INSERT/UPDATE → `stamp_financial_currency_snapshot()`.
- `screenings_access_model_from_price` — BEFORE INSERT/UPDATE of price fields → `set_screening_access_model()`.
- `screenings_immutable_creator_price_currency` — BEFORE UPDATE of base_price/base_currency → `prevent_screening_creator_currency_change()`.
- `tickets_currency_snapshot` — BEFORE INSERT/UPDATE → `stamp_financial_currency_snapshot()`.

[SUPABASE-VERIFIED] No non-internal trigger on `screening_seat_reservations` or `screening_chat_messages` appeared in this scoped live trigger query. This does not rule out constraints, RLS policies, or application-side lifecycle logic.

### RPC and Edge transaction boundaries

[STATIC-VERIFIED] A PostgreSQL RPC call executes within its own database transaction (including its internal statements/triggers); separate RPC calls, PostgREST updates, provider HTTP calls, and Edge Function requests are separate transaction boundaries. No single atomic transaction spans the payment provider HTTP request and all subsequent database operations.

[STATIC-VERIFIED] `create_creator_screening` validates creator approval/ownership and content/event/pricing inputs, inserts a screening with `status='published'`, and calls `publish_creator_content(v_content.id)` when the content is draft. It is not a draft-first workflow.

[STATIC-VERIFIED] `create_guest_payment_order_v3` is service-role gated, creates a pending `screening_tickets` row and a `guest_payment_orders` row referencing it, and returns the screening-ticket UUID. Correct order lookup is by `guest_payment_orders.ticket_id`; the returned UUID is not the guest-payment-order primary key.

[STATIC-VERIFIED] `complete_guest_payment_order` is service-role gated; it locks the pending guest order, validates amount/currency, marks the order paid and corresponding screening ticket completed, and creates settlement/wallet ledger effects. It does not settle a seat reservation.

[STATIC-VERIFIED] `complete_live_payment_order` is service-role gated; it locks the pending live order, validates amount/currency/claim token, creates a canonical `tickets` row and settlement/wallet ledger effects, marks the order paid, and returns the canonical `tickets.id`. It does not settle a seat reservation.

[STATIC-VERIFIED] `complete_payment_refund` and `refund_personal_wallet_ticket` reverse payment/ticket and settlement/wallet state for their respective paths. The inspected implementations do not update `screening_seat_reservations`.

[STATIC-VERIFIED] `release_expired_seat_holds()` expires held reservations where `hold_expires_at <= now()`; it is a general expiry sweep rather than a payment-order-specific compensation operation.

[STATIC-VERIFIED] `supabase/functions/process-payment/index.ts` request schema accepts method, email, screeningId, location and optional country/currency/cohort fields; it has no seat-selection input and does not create a seat reservation. It calls `create_guest_payment_order_v3`, uses the returned screening-ticket ID as `ticket_id` in provider metadata, then makes a provider HTTP request. A non-successful provider initialization response marks the guest order and screening ticket failed. Exceptions after order creation (for example invalid checkout URL or untrusted checkout origin) reach the generic catch and return HTTP 500 without the same explicit order/ticket failure cleanup. Checkout URL/order persistence updates are separate requests and their returned errors are not consistently checked.

[UNVERIFIED] End-to-end consistency across payment callbacks/webhooks, refund state, reservation state, notifications and retries has NOT BEEN TESTED. No runtime/E2E result is claimed.

## 3. Disposable validation database checklist

**Do not validate by mutating production.** Provision a disposable isolated Supabase project or local Supabase stack with the same PostgreSQL/Supabase major versions, extensions, auth/storage schemas, roles, grants, and relevant settings as the target. Use a synthetic dataset only; no production PII, keys, Vault secrets, or payment credentials.

### Setup gates

1. [UNVERIFIED] Snapshot the exact current migration directory and remote migration ledger before the test; retain immutable exports and SHA-256 digests.
2. [UNVERIFIED] Build the disposable database from an independently verified clean baseline, then replay the candidate migration sequence in strict timestamp/dependency order. Do not manipulate `supabase_migrations.schema_migrations` to make replay appear successful.
3. [UNVERIFIED] Install required extensions and Supabase roles/schema dependencies explicitly; capture server version, extension versions, role attributes, default privileges, table ownership, grants, RLS enablement and FORCE RLS state.
4. [UNVERIFIED] Seed synthetic tenant, approved creator, content, published screening, seats, payment orders, screening tickets/live tickets, settlement holds, ledger rows and refund rows with referentially valid IDs.
5. [UNVERIFIED] Capture pre/post schema snapshots, FK definitions, trigger definitions, function signatures/definitions, function owners, SECURITY DEFINER flags, search_path, EXECUTE grants, RLS policies and role grants.
6. [UNVERIFIED] Never run broad destructive cleanup in the target. The disposable harness must not grant application roles `TRUNCATE`, `TRIGGER`, or `REFERENCES` on protected business tables.

### Required privilege assertions

[SUPABASE-VERIFIED] The current live privilege query returned direct `TRUNCATE`, `TRIGGER`, and `REFERENCES` grants to both `service_role` and `postgres` across the inspected protected tables. This is a non-zero result, not a passing zero-grant result. The query covered `content`, `screenings`, `screening_tickets`, `tickets`, `guest_payment_orders`, `live_payment_orders`, `screening_seat_reservations`, and `screening_chat_messages`.

[UNVERIFIED] Before any P0-DB-HARDEN apply, define and run an explicit role matrix. Assert **zero direct grants** of `TRUNCATE`, `TRIGGER`, and `REFERENCES` to `anon`, `authenticated`, `service_role`, and any application-facing custom roles on protected tables. Inspect `postgres`/object-owner privileges separately: do not claim owner superuser/ownership authority can be removed by ordinary table-grant revocation. Document owner-only exceptions and ensure no application connection uses owner credentials. Also inspect schema-level grants, default privileges, inherited role membership and SECURITY DEFINER function reachability.

### Lifecycle test matrix

| Scenario | Required setup/action | Required assertions |
|---|---|---|
| Pending | Create guest/live order and corresponding ticket; leave provider pending | Exactly one canonical order/ticket pair; correct ID domain; no paid entitlement, settlement release or seat confirmation; retries idempotent |
| Paid | Exercise verified provider callback and completion RPC | Correct order/ticket paid state; amount/currency/reference/tenant/screening binding; exactly-once ledger/settlement effects; reservation transitions only via explicit defined logic |
| Failed initialization | Provider returns non-2xx or malformed checkout response | Order and ticket transition to failed; no entitlement/settlement; retry semantics safe; seat hold released if one was acquired |
| Post-order exception | Force invalid checkout URL, disallowed origin, timeout, network exception and DB update error after order creation | No permanently pending orphan; deterministic failure/reconciliation path; idempotent compensation; alert/retry visibility |
| Expired hold | Create held seat with expiry in past; invoke expiry RPC | Only eligible expired holds change; no paid ticket/order invalidated; concurrent completion/expiry is serialized and deterministic |
| Refunded guest order | Paid guest order + screening ticket + settlement/ledger rows; refund | Refund idempotent; order/ticket/refund/ledger/hold states consistent; associated seat released/available according to policy |
| Refunded live order | Paid live order + canonical live ticket + settlement/ledger rows; refund | Refund idempotent; live ticket revoked; ledger/hold reversed; reservation state consistent |
| RLS / tenant isolation | Two tenants and roles anon/authenticated/service_role/custom app role | Cross-tenant reads/writes denied; caller identity cannot be spoofed; service-only RPCs reject anon/authenticated; FORCE RLS behavior verified under actual runtime roles |
| Structural privileges | Query information_schema and pg_catalog, including inherited/default grants | Zero forbidden direct/inherited app-role grants; no accidental schema/default-privilege exposure; SECURITY DEFINER entry points least-privileged |
| FK/trigger integrity | Insert/update/delete synthetic records across all referenced objects | All FK actions and triggers match documented lifecycle; no orphaned ticket/order/reservation rows |

### Release gates before P0-DB-HARDEN DDL

- [ ] Complete current-tree SHA-256 manifest (raw + normalized) for all 277 migration files.
- [ ] Recompute remote/local mapping from the exact live migration ledger; close every mismatch and one-sided candidate with semantic evidence.
- [ ] Check duplicate timestamp prefixes and ordering dependencies.
- [ ] Reconcile function signature, owner, SECURITY DEFINER, search_path and EXECUTE grants.
- [ ] Complete disposable replay from a clean baseline with no migration-history editing.
- [ ] Pass lifecycle, retry, concurrency, refund and seat-reservation matrix.
- [ ] Pass RLS/tenant isolation and forbidden-privilege assertions.
- [ ] Capture schema diff and prove no unintended changes.
- [ ] Obtain explicit approval for a separately scoped forward-only production migration.

**Current disposition:** HOLD. No P0-DB-HARDEN DDL is cleared by this report. All disposable tests and runtime/E2E checks above are **NOT TESTED**.
