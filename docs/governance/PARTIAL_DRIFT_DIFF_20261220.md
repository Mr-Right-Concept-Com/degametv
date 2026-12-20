# Partial-drift exact live comparison — 2026-12-20

**Database:** `dxijsbbdtwtbwdaajiyn` (read-only catalog inspection)  
**Scope:** the six migrations classified `PARTIAL-DRIFT` in Batch 9B.  
**Safety:** no SQL was applied. This report records only differences established by the read-only probes. It does not claim full schema equivalence.

## Confirmed missing or drifted objects

| Migration | Exact live missing/drifted object | Severity | Required before staging rehearsal? |
|---|---|---|---|
| `20261220020000_seat_hold_read_and_release.sql` | `public.is_screening_seat_available(uuid,uuid)` absent | BLOCKER | Yes |
| same | `public.release_screening_seat_hold(uuid)` absent | BLOCKER | Yes |
| same | `public.confirm_live_payment_seat_hold()` absent | BLOCKER | Yes |
| same | `public.public_screening_seats` absent | BLOCKER | Yes |
| same | `public.live_payment_order_seat_hold_guard` trigger absent | BLOCKER | Yes |
| same | `screening_seats_read_authenticated` still has broad `USING (true)`; migration's `screening_seats_read_public_inventory` policy absent | SECURITY | Yes |
| `20261220030000_payment_provider_fabric.sql` | `public.admin_set_payment_provider_routing(...)` absent | BLOCKER | Yes |
| same | `public.sync_payment_provider_public_catalog()` absent | BLOCKER | Yes |
| same | `public.payment_provider_public_catalog` relation absent | BLOCKER | Yes |
| same | synchronization trigger on `service_provider_bindings` absent | BLOCKER | Yes |
| `20261220051500_isolated_payment_sandbox_and_wallet_refund.sql` | `public.create_guest_payment_order_v3(...)` live definition does not match the migration's provider-mode-aware contract | SECURITY | Yes |
| `20261220103000_harden_viewer_payment_and_creator_privileges.sql` | Exact remaining function-body and function/table/column grant comparison is **not yet complete**. No additional missing grant or changed body is asserted by this report. | SECURITY | Yes — complete exact comparison first |
| `20261220140000_fix_personal_wallet_ticket_service_role_claim.sql` | `public.purchase_personal_wallet_screening_ticket(...)` live body checks `current_setting('request.jwt.claim.role', true)`; migration requires canonical `auth.role()` service-role check | SECURITY | Yes |
| `20261220143000_restore_authenticated_live_playback_rpc.sql` | `EXECUTE` on `public.authorize_screening_ticket_playback(uuid,text,text,text)` is not granted to `authenticated` in the live ACL | BLOCKER | Yes |

## Explicitly incomplete comparisons

- **Wallet refund:** `public.refund_personal_wallet_ticket(uuid,text)` is present. Its complete live definition has not yet been compared line-by-line with `20261220051500_isolated_payment_sandbox_and_wallet_refund.sql`. Do not treat presence as equivalence; complete this body check before staging rehearsal.
- **20261220103000:** the required function bodies, function ACLs, table ACLs, column grants and relevant RLS policies still need exact comparison. The targeted catalog result was insufficient to name a further missing grant or body difference safely.
- For the objects listed above, this is a targeted catalog finding, not a complete dump/diff of every migration statement. Constraints, indexes, all grants, policy expressions, trigger bodies and dependencies not explicitly listed remain unverified.

## Staging gate

The missing seat-hold and payment-catalog objects, broad seat-read policy, wallet role-claim drift and authenticated playback grant are staging blockers/security issues. Do not rehearse dependent application flows until their intended migration contracts are present in an approved disposable/staging database and their RLS/ACL/function-body tests pass. Complete the `20261220103000` privilege/body comparison and wallet-refund body comparison before declaring the six-migration diff closed.

Production `dxijsbbdtwtbwdaajiyn` remains read-only. No DDL/DML, migration application/history repair, Edge Function deployment, provider activation, credential/secret change, payment, refund or payout occurred.
