BEGIN;
DO $$
DECLARE
  guest_signature regprocedure := 'public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text)'::regprocedure;
  refund_signature regprocedure := 'public.refund_personal_wallet_ticket(uuid,text)'::regprocedure;
  guest_definition text;
  refund_definition text;
  refund_compact text;
BEGIN
  guest_definition := pg_get_functiondef(guest_signature);
  refund_definition := pg_get_functiondef(refund_signature);
  refund_compact := regexp_replace(upper(refund_definition), '\s+', '', 'g');

  IF position('health_status=''healthy''' IN guest_definition) = 0 THEN
    RAISE EXCEPTION 'payment order creation must reject unhealthy provider bindings';
  END IF;
  IF position('CASE WHEN b.is_live THEN ''live'' ELSE ''test'' END' IN guest_definition) = 0
     OR position('v_provider_mode' IN guest_definition) = 0 THEN
    RAISE EXCEPTION 'payment order mode must be derived from the selected provider binding';
  END IF;
  IF position('coalesce(current_setting(' IN guest_definition) = 0 THEN
    RAISE EXCEPTION 'payment order service-role guard must fail closed';
  END IF;
  IF position('v_provider_mode=''test'' AND v_origin ~' IN guest_definition) = 0 THEN
    RAISE EXCEPTION 'loopback checkout origins must be restricted to test-mode providers';
  END IF;
  IF has_function_privilege('anon', guest_signature, 'EXECUTE')
     OR has_function_privilege('authenticated', guest_signature, 'EXECUTE')
     OR NOT has_function_privilege('service_role', guest_signature, 'EXECUTE') THEN
    RAISE EXCEPTION 'guest payment order RPC must remain service-role only';
  END IF;
  IF position('ONCONFLICT(USER_ID,IDEMPOTENCY_KEY)DONOTHING' IN refund_compact) = 0 THEN
    RAISE EXCEPTION 'wallet refund idempotency conflict target must match the composite unique key';
  END IF;
  IF has_function_privilege('anon', refund_signature, 'EXECUTE')
     OR has_function_privilege('authenticated', refund_signature, 'EXECUTE')
     OR NOT has_function_privilege('service_role', refund_signature, 'EXECUTE') THEN
    RAISE EXCEPTION 'wallet refund RPC must remain service-role only';
  END IF;
END
$$;
ROLLBACK;
