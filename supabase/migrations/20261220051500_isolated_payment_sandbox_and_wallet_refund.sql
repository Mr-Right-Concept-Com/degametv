-- DEG-PAY-TEST-001: runtime-isolated provider mode and wallet refund idempotency
-- The edge runtime gate admits test bindings only on an explicitly isolated runtime.
-- The database records the selected binding mode; no live provider is enabled here.
BEGIN;

CREATE OR REPLACE FUNCTION public.create_guest_payment_order_v3(p_provider text, p_reference text, p_screening_id uuid, p_tenant_id uuid, p_email text, p_amount_minor bigint, p_amount_major numeric, p_platform_fee_major numeric, p_currency text, p_location text, p_ticket_code text, p_watch_code text, p_app_origin text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_ticket uuid;v_lifecycle text;v_origin text;v_provider_mode text;
BEGIN
 IF coalesce(current_setting('request.jwt.claim.role',true),'')<>'service_role' THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF p_provider !~ '^[a-z][a-z0-9_-]{1,63}$' OR p_reference !~ '^DTV_[A-Za-z0-9]+$'
   OR p_amount_minor<=0 OR p_amount_major<=0 OR p_platform_fee_major<0 OR p_platform_fee_major>p_amount_major
   OR p_currency !~ '^[A-Z]{3}$' OR p_location NOT IN ('nigeria','international')
   OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
   OR p_ticket_code !~ '^[A-F0-9]{8,64}$' OR p_watch_code !~ '^[a-f0-9]{40}$' THEN
  RAISE EXCEPTION 'invalid_order' USING ERRCODE='22023';
 END IF;
 v_origin:=p_app_origin;

 SELECT CASE WHEN b.is_live THEN 'live' ELSE 'test' END
 INTO v_provider_mode
 FROM public.service_provider_bindings b
 WHERE b.capability='payments' AND b.provider_key=p_provider
   AND b.enabled=true AND b.removed_at IS NULL AND b.health_status='healthy'
   AND coalesce(b.settings->'supported_currencies','[]'::jsonb)?p_currency
 FOR SHARE;
 IF NOT FOUND THEN
  RAISE EXCEPTION 'payment_provider_unavailable_for_currency' USING ERRCODE='22023';
 END IF;
 IF v_origin !~ '^https://[^/]+
 SELECT lifecycle INTO v_lifecycle FROM public.screenings WHERE id=p_screening_id AND tenant_id=p_tenant_id AND status='published';
 IF NOT FOUND THEN RAISE EXCEPTION 'screening_unavailable' USING ERRCODE='22023'; END IF;
 INSERT INTO public.screening_tickets(tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,payment_status,payment_method,payment_reference,watch_code,ticket_kind)
 VALUES(p_tenant_id,p_screening_id,NULL,lower(trim(p_email)),p_ticket_code,p_location,p_amount_major,p_currency,'[]'::jsonb,'pending',p_provider,p_reference,p_watch_code,CASE WHEN v_lifecycle='replay' THEN 'replay' ELSE 'live' END)
 RETURNING id INTO v_ticket;
 INSERT INTO public.guest_payment_orders(ticket_id,provider,provider_reference,email,amount_minor,currency,provider_mode,app_origin,platform_fee_major)
 VALUES(v_ticket,p_provider,p_reference,lower(trim(p_email)),p_amount_minor,p_currency,v_provider_mode,v_origin,p_platform_fee_major);
 RETURN v_ticket;
END;
$function$

;
REVOKE ALL ON FUNCTION public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.refund_personal_wallet_ticket(p_ticket_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_screening public.screening_tickets%rowtype;
  v_live public.tickets%rowtype;
  v_order public.guest_payment_orders%rowtype;
  v_live_order public.live_payment_orders%rowtype;
  v_user uuid;
  v_currency text;
  v_amount bigint;
  v_balance bigint;
  v_reference text;
  v_is_live boolean := false;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role',true),'') <> 'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  IF p_ticket_id IS NULL OR length(trim(coalesce(p_reason,'')))<3 THEN
    RAISE EXCEPTION 'invalid_refund_request' USING ERRCODE='22023';
  END IF;

  SELECT * INTO v_screening FROM public.screening_tickets WHERE id=p_ticket_id FOR UPDATE;
  IF FOUND THEN
    SELECT * INTO v_order FROM public.guest_payment_orders WHERE ticket_id=p_ticket_id FOR UPDATE;
    IF NOT FOUND OR v_order.provider_mode<>'wallet' THEN RAISE EXCEPTION 'not_a_wallet_ticket'; END IF;
    v_user:=v_screening.user_id; v_currency:=v_order.currency; v_amount:=v_order.amount_minor; v_reference:=v_order.provider_reference;
    IF v_screening.refunded_at IS NOT NULL OR v_order.status='refunded' THEN
      SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=v_user AND currency=v_currency;
      RETURN jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);
    END IF;
    IF v_order.status<>'paid' OR v_screening.payment_status<>'completed' OR v_user IS NULL THEN
      RAISE EXCEPTION 'wallet_ticket_not_paid';
    END IF;
    UPDATE public.screening_tickets SET payment_status='refunded',refunded_at=now(),refund_reason=p_reason WHERE id=p_ticket_id;
    UPDATE public.guest_payment_orders SET status='refunded',updated_at=now() WHERE id=v_order.id;
  ELSE
    SELECT * INTO v_live FROM public.tickets WHERE id=p_ticket_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'ticket_not_found'; END IF;
    v_reference:=v_live.metadata->>'payment_reference';
    SELECT * INTO v_live_order FROM public.live_payment_orders WHERE provider_reference=v_reference FOR UPDATE;
    IF NOT FOUND OR v_live_order.provider_mode<>'wallet' THEN RAISE EXCEPTION 'not_a_wallet_ticket'; END IF;
    v_is_live:=true; v_user:=v_live.user_id; v_currency:=v_live_order.currency; v_amount:=v_live_order.amount_minor;
    IF v_live.revoked_at IS NOT NULL OR v_live_order.status='refunded' THEN
      SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=v_user AND currency=v_currency;
      RETURN jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);
    END IF;
    IF v_live_order.status<>'paid' OR v_user IS NULL THEN RAISE EXCEPTION 'wallet_ticket_not_paid'; END IF;
    UPDATE public.tickets SET revoked_at=now(),revocation_reason=p_reason WHERE id=p_ticket_id;
    UPDATE public.live_payment_orders SET status='refunded',updated_at=now() WHERE id=v_live_order.id;
  END IF;

  INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor)
  VALUES(v_user,v_currency,0) ON CONFLICT(user_id,currency) DO NOTHING;
  UPDATE public.personal_wallet_accounts SET balance_minor=balance_minor+v_amount,updated_at=now()
  WHERE user_id=v_user AND currency=v_currency RETURNING balance_minor INTO v_balance;
  INSERT INTO public.personal_wallet_ledger(
    user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata
  ) VALUES (
    v_user,v_currency,'refund_credit',v_amount,v_balance,'ticket-refund:'||p_ticket_id::text,
    v_reference,jsonb_build_object('ticket_id',p_ticket_id,'reason',p_reason)
  ) ON CONFLICT(user_id,idempotency_key) DO NOTHING;

  INSERT INTO public.wallet_ledger(user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at)
  SELECT user_id,ticket_id,screening_id,-gross,-fee,-net,currency,'refund',now()
  FROM public.wallet_ledger WHERE ticket_id=p_ticket_id AND kind='sale'
  ON CONFLICT(ticket_id,kind) WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund') DO NOTHING;
  UPDATE public.event_settlement_holds SET hold_status='refunded',updated_at=now()
  WHERE source_type='ticket' AND source_id=p_ticket_id AND hold_status IN ('held','eligible','blocked');

  RETURN jsonb_build_object('success',true,'already_refunded',false,'balance_minor',v_balance,'live_ticket',v_is_live);
END;
$function$

;
REVOKE ALL ON FUNCTION public.refund_personal_wallet_ticket(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_personal_wallet_ticket(uuid,text) TO service_role;

COMMIT;

    AND NOT (v_provider_mode='test' AND v_origin ~ '^http://(localhost|127[.]0[.]0[.]1)(:[0-9]{1,5})?
 SELECT lifecycle INTO v_lifecycle FROM public.screenings WHERE id=p_screening_id AND tenant_id=p_tenant_id AND status='published';
 IF NOT FOUND THEN RAISE EXCEPTION 'screening_unavailable' USING ERRCODE='22023'; END IF;
 INSERT INTO public.screening_tickets(tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,payment_status,payment_method,payment_reference,watch_code,ticket_kind)
 VALUES(p_tenant_id,p_screening_id,NULL,lower(trim(p_email)),p_ticket_code,p_location,p_amount_major,p_currency,'[]'::jsonb,'pending',p_provider,p_reference,p_watch_code,CASE WHEN v_lifecycle='replay' THEN 'replay' ELSE 'live' END)
 RETURNING id INTO v_ticket;
 INSERT INTO public.guest_payment_orders(ticket_id,provider,provider_reference,email,amount_minor,currency,provider_mode,app_origin,platform_fee_major)
 VALUES(v_ticket,p_provider,p_reference,lower(trim(p_email)),p_amount_minor,p_currency,v_provider_mode,v_origin,p_platform_fee_major);
 RETURN v_ticket;
END;
$function$

;
REVOKE ALL ON FUNCTION public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.refund_personal_wallet_ticket(p_ticket_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_screening public.screening_tickets%rowtype;
  v_live public.tickets%rowtype;
  v_order public.guest_payment_orders%rowtype;
  v_live_order public.live_payment_orders%rowtype;
  v_user uuid;
  v_currency text;
  v_amount bigint;
  v_balance bigint;
  v_reference text;
  v_is_live boolean := false;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role',true),'') <> 'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  IF p_ticket_id IS NULL OR length(trim(coalesce(p_reason,'')))<3 THEN
    RAISE EXCEPTION 'invalid_refund_request' USING ERRCODE='22023';
  END IF;

  SELECT * INTO v_screening FROM public.screening_tickets WHERE id=p_ticket_id FOR UPDATE;
  IF FOUND THEN
    SELECT * INTO v_order FROM public.guest_payment_orders WHERE ticket_id=p_ticket_id FOR UPDATE;
    IF NOT FOUND OR v_order.provider_mode<>'wallet' THEN RAISE EXCEPTION 'not_a_wallet_ticket'; END IF;
    v_user:=v_screening.user_id; v_currency:=v_order.currency; v_amount:=v_order.amount_minor; v_reference:=v_order.provider_reference;
    IF v_screening.refunded_at IS NOT NULL OR v_order.status='refunded' THEN
      SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=v_user AND currency=v_currency;
      RETURN jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);
    END IF;
    IF v_order.status<>'paid' OR v_screening.payment_status<>'completed' OR v_user IS NULL THEN
      RAISE EXCEPTION 'wallet_ticket_not_paid';
    END IF;
    UPDATE public.screening_tickets SET payment_status='refunded',refunded_at=now(),refund_reason=p_reason WHERE id=p_ticket_id;
    UPDATE public.guest_payment_orders SET status='refunded',updated_at=now() WHERE id=v_order.id;
  ELSE
    SELECT * INTO v_live FROM public.tickets WHERE id=p_ticket_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'ticket_not_found'; END IF;
    v_reference:=v_live.metadata->>'payment_reference';
    SELECT * INTO v_live_order FROM public.live_payment_orders WHERE provider_reference=v_reference FOR UPDATE;
    IF NOT FOUND OR v_live_order.provider_mode<>'wallet' THEN RAISE EXCEPTION 'not_a_wallet_ticket'; END IF;
    v_is_live:=true; v_user:=v_live.user_id; v_currency:=v_live_order.currency; v_amount:=v_live_order.amount_minor;
    IF v_live.revoked_at IS NOT NULL OR v_live_order.status='refunded' THEN
      SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=v_user AND currency=v_currency;
      RETURN jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);
    END IF;
    IF v_live_order.status<>'paid' OR v_user IS NULL THEN RAISE EXCEPTION 'wallet_ticket_not_paid'; END IF;
    UPDATE public.tickets SET revoked_at=now(),revocation_reason=p_reason WHERE id=p_ticket_id;
    UPDATE public.live_payment_orders SET status='refunded',updated_at=now() WHERE id=v_live_order.id;
  END IF;

  INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor)
  VALUES(v_user,v_currency,0) ON CONFLICT(user_id,currency) DO NOTHING;
  UPDATE public.personal_wallet_accounts SET balance_minor=balance_minor+v_amount,updated_at=now()
  WHERE user_id=v_user AND currency=v_currency RETURNING balance_minor INTO v_balance;
  INSERT INTO public.personal_wallet_ledger(
    user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata
  ) VALUES (
    v_user,v_currency,'refund_credit',v_amount,v_balance,'ticket-refund:'||p_ticket_id::text,
    v_reference,jsonb_build_object('ticket_id',p_ticket_id,'reason',p_reason)
  ) ON CONFLICT(user_id,idempotency_key) DO NOTHING;

  INSERT INTO public.wallet_ledger(user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at)
  SELECT user_id,ticket_id,screening_id,-gross,-fee,-net,currency,'refund',now()
  FROM public.wallet_ledger WHERE ticket_id=p_ticket_id AND kind='sale'
  ON CONFLICT(ticket_id,kind) WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund') DO NOTHING;
  UPDATE public.event_settlement_holds SET hold_status='refunded',updated_at=now()
  WHERE source_type='ticket' AND source_id=p_ticket_id AND hold_status IN ('held','eligible','blocked');

  RETURN jsonb_build_object('success',true,'already_refunded',false,'balance_minor',v_balance,'live_ticket',v_is_live);
END;
$function$

;
REVOKE ALL ON FUNCTION public.refund_personal_wallet_ticket(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_personal_wallet_ticket(uuid,text) TO service_role;

COMMIT;
) THEN
  RAISE EXCEPTION 'invalid_app_origin' USING ERRCODE='22023';
 END IF;
 SELECT lifecycle INTO v_lifecycle FROM public.screenings WHERE id=p_screening_id AND tenant_id=p_tenant_id AND status='published';
 IF NOT FOUND THEN RAISE EXCEPTION 'screening_unavailable' USING ERRCODE='22023'; END IF;
 INSERT INTO public.screening_tickets(tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,payment_status,payment_method,payment_reference,watch_code,ticket_kind)
 VALUES(p_tenant_id,p_screening_id,NULL,lower(trim(p_email)),p_ticket_code,p_location,p_amount_major,p_currency,'[]'::jsonb,'pending',p_provider,p_reference,p_watch_code,CASE WHEN v_lifecycle='replay' THEN 'replay' ELSE 'live' END)
 RETURNING id INTO v_ticket;
 INSERT INTO public.guest_payment_orders(ticket_id,provider,provider_reference,email,amount_minor,currency,provider_mode,app_origin,platform_fee_major)
 VALUES(v_ticket,p_provider,p_reference,lower(trim(p_email)),p_amount_minor,p_currency,v_provider_mode,v_origin,p_platform_fee_major);
 RETURN v_ticket;
END;
$function$

;
REVOKE ALL ON FUNCTION public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.refund_personal_wallet_ticket(p_ticket_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_screening public.screening_tickets%rowtype;
  v_live public.tickets%rowtype;
  v_order public.guest_payment_orders%rowtype;
  v_live_order public.live_payment_orders%rowtype;
  v_user uuid;
  v_currency text;
  v_amount bigint;
  v_balance bigint;
  v_reference text;
  v_is_live boolean := false;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role',true),'') <> 'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  IF p_ticket_id IS NULL OR length(trim(coalesce(p_reason,'')))<3 THEN
    RAISE EXCEPTION 'invalid_refund_request' USING ERRCODE='22023';
  END IF;

  SELECT * INTO v_screening FROM public.screening_tickets WHERE id=p_ticket_id FOR UPDATE;
  IF FOUND THEN
    SELECT * INTO v_order FROM public.guest_payment_orders WHERE ticket_id=p_ticket_id FOR UPDATE;
    IF NOT FOUND OR v_order.provider_mode<>'wallet' THEN RAISE EXCEPTION 'not_a_wallet_ticket'; END IF;
    v_user:=v_screening.user_id; v_currency:=v_order.currency; v_amount:=v_order.amount_minor; v_reference:=v_order.provider_reference;
    IF v_screening.refunded_at IS NOT NULL OR v_order.status='refunded' THEN
      SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=v_user AND currency=v_currency;
      RETURN jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);
    END IF;
    IF v_order.status<>'paid' OR v_screening.payment_status<>'completed' OR v_user IS NULL THEN
      RAISE EXCEPTION 'wallet_ticket_not_paid';
    END IF;
    UPDATE public.screening_tickets SET payment_status='refunded',refunded_at=now(),refund_reason=p_reason WHERE id=p_ticket_id;
    UPDATE public.guest_payment_orders SET status='refunded',updated_at=now() WHERE id=v_order.id;
  ELSE
    SELECT * INTO v_live FROM public.tickets WHERE id=p_ticket_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'ticket_not_found'; END IF;
    v_reference:=v_live.metadata->>'payment_reference';
    SELECT * INTO v_live_order FROM public.live_payment_orders WHERE provider_reference=v_reference FOR UPDATE;
    IF NOT FOUND OR v_live_order.provider_mode<>'wallet' THEN RAISE EXCEPTION 'not_a_wallet_ticket'; END IF;
    v_is_live:=true; v_user:=v_live.user_id; v_currency:=v_live_order.currency; v_amount:=v_live_order.amount_minor;
    IF v_live.revoked_at IS NOT NULL OR v_live_order.status='refunded' THEN
      SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=v_user AND currency=v_currency;
      RETURN jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);
    END IF;
    IF v_live_order.status<>'paid' OR v_user IS NULL THEN RAISE EXCEPTION 'wallet_ticket_not_paid'; END IF;
    UPDATE public.tickets SET revoked_at=now(),revocation_reason=p_reason WHERE id=p_ticket_id;
    UPDATE public.live_payment_orders SET status='refunded',updated_at=now() WHERE id=v_live_order.id;
  END IF;

  INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor)
  VALUES(v_user,v_currency,0) ON CONFLICT(user_id,currency) DO NOTHING;
  UPDATE public.personal_wallet_accounts SET balance_minor=balance_minor+v_amount,updated_at=now()
  WHERE user_id=v_user AND currency=v_currency RETURNING balance_minor INTO v_balance;
  INSERT INTO public.personal_wallet_ledger(
    user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata
  ) VALUES (
    v_user,v_currency,'refund_credit',v_amount,v_balance,'ticket-refund:'||p_ticket_id::text,
    v_reference,jsonb_build_object('ticket_id',p_ticket_id,'reason',p_reason)
  ) ON CONFLICT(user_id,idempotency_key) DO NOTHING;

  INSERT INTO public.wallet_ledger(user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at)
  SELECT user_id,ticket_id,screening_id,-gross,-fee,-net,currency,'refund',now()
  FROM public.wallet_ledger WHERE ticket_id=p_ticket_id AND kind='sale'
  ON CONFLICT(ticket_id,kind) WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund') DO NOTHING;
  UPDATE public.event_settlement_holds SET hold_status='refunded',updated_at=now()
  WHERE source_type='ticket' AND source_id=p_ticket_id AND hold_status IN ('held','eligible','blocked');

  RETURN jsonb_build_object('success',true,'already_refunded',false,'balance_minor',v_balance,'live_ticket',v_is_live);
END;
$function$

;
REVOKE ALL ON FUNCTION public.refund_personal_wallet_ticket(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_personal_wallet_ticket(uuid,text) TO service_role;

COMMIT;
