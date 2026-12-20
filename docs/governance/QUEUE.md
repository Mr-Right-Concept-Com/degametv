# DeGame Execution Queue

**Repository:** `Mr-Right-Concept-Com/degametv` · **Branch:** `main`  
**Source closeout baseline:** `7fe63e68df7a26e863dbfd024a8302729e5868d3` (creator storefront route-tree registration).  
**Disposition:** Source closeout committed. Remaining items below are deployment/runtime gates only; no further source implementation is implied.

## P0 — Approved database migration rollout
- [ ] Rehearse migrations `20261220010000_canonical_pages_and_follow_graph.sql`, `20261220020000` (canonical exact repository filename/version to be confirmed from migration inventory), and `20261220030000_payment_provider_fabric.sql` on an approved disposable/staging database; verify schema, constraints, RLS, grants, views, triggers, rollback and application compatibility.
- [ ] Compare exact staging schema and migration-ledger evidence with the intended release. Obtain explicit approval before production apply. Do not mutate production or migration history as part of this queue entry.

## P0 — Edge Function deployment parity
- [ ] Deploy and read back approved source versions of `media-provider-control`, `process-live-payment` and `payment-webhook` to the approved environment.
- [ ] Verify JWT/signature policy, provider fail-closed behavior, lifecycle transitions, payment idempotency, webhook replay handling and sanitized failure recovery. Do not dispatch a full CI/release workflow until explicitly scheduled.

## P0 — Real provider readiness
- [ ] Configure provider credentials/keys through the Admin provider registry and Vault, then run provider-specific health and sandbox operation tests.
- [ ] Keep payment and media providers disabled/non-live until valid credentials, webhook verification, media operation tests and explicit provider-specific activation approval are complete. No fake transactions or fabricated health results.

## P1 — Native client parity
- [ ] Complete Expo OTA signed-manifest, compatibility, staged rollout and rollback tests.
- [ ] Complete Flutter and Expo physical-device parity tests for authentication/session lifecycle, deep links, ticket/access handoff, playback, push registration/delivery and device revocation.

## Release boundary
- Production release remains gated on the evidence above. Source presence, a committed migration, a deployed function, or a successful build alone does not certify an end-to-end capability.
- No production DDL/DML, provider activation, secret rotation, payment/refund/payout, Edge Function deployment or physical-device operation is authorized by this queue document.
