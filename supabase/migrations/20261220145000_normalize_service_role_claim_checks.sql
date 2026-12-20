-- Normalize service-role guards to read the JWT claims payload consistently.
-- Preserve each function body and business operation; only replace the legacy
-- request.jwt.claim.role setting accessor with the canonical JWT role claim.
BEGIN;

DO $normalize_service_role_claims$
DECLARE
  r record;
  v_definition text;
BEGIN
  FOR r IN
    SELECT p.oid, p.oid::regprocedure AS signature, pg_get_functiondef(p.oid) AS definition
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public'
      AND p.prokind='f'
      AND p.proname = ANY (ARRAY[
        'claim_live_payment_email',
        'complete_event_contribution',
        'complete_guest_payment_order',
        'complete_live_payment_order',
        'complete_payment_refund',
        'confirm_live_payment_seat_hold',
        'create_guest_payment_order_v3',
        'credit_personal_wallet_topup',
        'enqueue_event_cancellation_notifications',
        'refund_personal_wallet_contribution',
        'refund_personal_wallet_ticket',
        'spend_personal_wallet_for_contribution'
      ])
      AND pg_get_functiondef(p.oid) LIKE '%request.jwt.claim.role%'
  LOOP
    v_definition := replace(
      r.definition,
      'current_setting(''request.jwt.claim.role'',true)',
      '(auth.jwt()->>''role'')'
    );
    v_definition := replace(
      v_definition,
      'current_setting(''request.jwt.claim.role'', true)',
      '(auth.jwt()->>''role'')'
    );
    IF v_definition = r.definition THEN
      RAISE EXCEPTION 'service_role_claim_rewrite_not_applied: %',r.signature;
    END IF;
    EXECUTE v_definition;
  END LOOP;
END;
$normalize_service_role_claims$;

-- These functions are trigger entrypoints, never client-callable RPCs.
REVOKE ALL ON FUNCTION public.confirm_live_payment_seat_hold() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.protect_page_owner_membership() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.validate_page_studio_account_owner() FROM PUBLIC, anon, authenticated, service_role;

COMMIT;
