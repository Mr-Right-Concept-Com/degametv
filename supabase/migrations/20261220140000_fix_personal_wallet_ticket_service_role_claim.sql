-- Use Supabase's canonical JWT role accessor for privileged wallet settlement.
-- The legacy request.jwt.claim.role setting is not populated by every supported
-- PostgREST/Auth runtime; auth.role() reads the canonical claims payload.
-- Keep this function service-role-only and preserve all atomic debit/ledger/hold logic.
CREATE OR REPLACE FUNCTION "public"."purchase_personal_wallet_screening_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_reference" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE
  v_screening public.screenings%rowtype;
  v_ticket public.screening_tickets%rowtype;
  v_order public.guest_payment_orders%rowtype;
  v_creator uuid;
  v_balance bigint;
  v_fee_minor bigint;
  v_scale bigint;
  v_release_at timestamptz;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  IF p_user_id IS NULL OR p_screening_id IS NULL OR p_amount_minor <= 0 OR p_amount_major <= 0
     OR p_platform_fee_major < 0 OR p_platform_fee_major > p_amount_major
     OR p_currency !~ '^[A-Z]{3}$' OR p_location NOT IN ('nigeria','international')
     OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
     OR p_ticket_code !~ '^[A-F0-9]{8,64}$' OR p_watch_code !~ '^[a-f0-9]{40}$'
     OR p_reference !~ '^DTVW_[A-Za-z0-9]+$' THEN
    RAISE EXCEPTION 'invalid_wallet_ticket_order' USING ERRCODE='22023';
  END IF;

  SELECT * INTO v_order FROM public.guest_payment_orders
  WHERE provider_reference=p_reference FOR UPDATE;
  IF FOUND THEN
    IF v_order.provider_mode <> 'wallet' OR v_order.status <> 'paid' THEN
      RAISE EXCEPTION 'wallet_order_reference_conflict';
    END IF;
    SELECT * INTO v_ticket FROM public.screening_tickets WHERE id=v_order.ticket_id;
    RETURN jsonb_build_object('success',true,'already_paid',true,'ticket_id',v_ticket.id,
      'ticket_code',v_ticket.ticket_code,'watch_code',v_ticket.watch_code,
      'balance_minor',(SELECT balance_minor FROM public.personal_wallet_accounts WHERE user_id=p_user_id AND currency=p_currency));
  END IF;

  SELECT * INTO v_screening FROM public.screenings
  WHERE id=p_screening_id AND status='published' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'screening_unavailable'; END IF;

  INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor)
  VALUES(p_user_id,p_currency,0) ON CONFLICT(user_id,currency) DO NOTHING;
  SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts
  WHERE user_id=p_user_id AND currency=p_currency FOR UPDATE;
  IF v_balance < p_amount_minor THEN
    RAISE EXCEPTION 'insufficient_personal_wallet_funds' USING ERRCODE='22023';
  END IF;
  UPDATE public.personal_wallet_accounts SET balance_minor=balance_minor-p_amount_minor,updated_at=now()
  WHERE user_id=p_user_id AND currency=p_currency RETURNING balance_minor INTO v_balance;

  INSERT INTO public.screening_tickets(
    tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,
    payment_status,payment_method,payment_reference,watch_code,ticket_kind
  ) VALUES (
    v_screening.tenant_id,v_screening.id,p_user_id,lower(trim(p_email)),p_ticket_code,p_location,
    p_amount_major,p_currency,'[]'::jsonb,'completed','personal_wallet',p_reference,p_watch_code,
    CASE WHEN v_screening.lifecycle='replay' THEN 'replay' ELSE 'live' END
  ) RETURNING * INTO v_ticket;

  INSERT INTO public.guest_payment_orders(
    ticket_id,provider,provider_reference,email,amount_minor,currency,status,provider_mode,
    platform_fee_major,provider_transaction_id,paid_at
  ) VALUES (
    v_ticket.id,'personal_wallet',p_reference,lower(trim(p_email)),p_amount_minor,p_currency,
    'paid','wallet',p_platform_fee_major,'personal-wallet:'||p_reference,now()
  );

  INSERT INTO public.personal_wallet_ledger(
    user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata
  ) VALUES (
    p_user_id,p_currency,'ticket_debit',p_amount_minor,v_balance,'ticket:'||p_reference,
    p_reference,jsonb_build_object('ticket_source','screening','ticket_id',v_ticket.id)
  );

  SELECT c.creator_id INTO v_creator FROM public.content c WHERE c.id=v_screening.content_id;
  IF v_creator IS NOT NULL THEN
    v_scale:=CASE
      WHEN p_currency IN ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') THEN 1
      WHEN p_currency IN ('BHD','IQD','JOD','KWD','LYD','OMR','TND') THEN 1000 ELSE 100 END;
    v_fee_minor:=round(least(p_amount_major,p_platform_fee_major)*v_scale)::bigint;
    INSERT INTO public.event_settlement_holds(
      tenant_id,creator_id,screening_id,source_type,source_id,currency,
      gross_amount_minor,net_amount_minor,hold_status,hold_hours
    ) VALUES (
      v_screening.tenant_id,v_creator,v_screening.id,'ticket',v_ticket.id,p_currency,
      p_amount_minor,greatest(0,p_amount_minor-v_fee_minor),'held',
      coalesce(v_screening.settlement_hold_hours,48)
    ) ON CONFLICT(source_type,source_id) DO NOTHING;
    SELECT release_at INTO v_release_at FROM public.event_settlement_holds
    WHERE source_type='ticket' AND source_id=v_ticket.id;
    INSERT INTO public.wallet_ledger(
      user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at
    ) VALUES (
      v_creator,v_ticket.id,v_screening.id,p_amount_major,
      least(p_amount_major,p_platform_fee_major),p_amount_major-least(p_amount_major,p_platform_fee_major),
      p_currency,'sale',coalesce(v_release_at,'infinity'::timestamptz)
    ) ON CONFLICT(ticket_id,kind)
      WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund') DO NOTHING;
  END IF;
  RETURN jsonb_build_object('success',true,'already_paid',false,'ticket_id',v_ticket.id,
    'ticket_code',v_ticket.ticket_code,'watch_code',v_ticket.watch_code,'balance_minor',v_balance);
END;
$_$;
