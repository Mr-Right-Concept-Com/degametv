-- Replace deprecated single-claim role reads with Supabase's canonical JWT role accessor.
-- Both RPCs remain SECURITY DEFINER and strictly service-role-only; business and
-- entitlement checks, locking, balances, settlement holds and ledger writes are unchanged.
CREATE OR REPLACE FUNCTION "public"."authorize_legacy_screening_ticket_playback"("p_watch_code" "text", "p_email" "text", "p_session_token_hash" "text", "p_country_code" "text", "p_provider_expires_at" timestamp with time zone) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $_$
declare
 v_ticket public.screening_tickets%rowtype;
 v_screening public.screenings%rowtype;
 v_now timestamptz:=now();
 v_country text:=upper(left(coalesce(p_country_code,''),2));
 v_same_session boolean;
 v_max_streams integer;
 v_active_sessions integer:=0;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'forbidden' using errcode='42501'; end if;
 if coalesce(p_watch_code,'')='' or coalesce(p_email,'')='' or p_session_token_hash !~ '^[a-f0-9]{64}$' or p_provider_expires_at is null then raise exception 'invalid_playback_request' using errcode='22023'; end if;
 select st.* into v_ticket from public.screening_tickets st where st.watch_code=p_watch_code and lower(st.email)=lower(trim(p_email)) for update;
 if not found then raise exception 'ticket_not_found' using errcode='P0002'; end if;
 if v_ticket.payment_status<>'completed' then raise exception 'payment_not_confirmed' using errcode='42501'; end if;
 if v_ticket.refunded_at is not null then raise exception 'ticket_refunded' using errcode='42501'; end if;
 if v_ticket.expires_at is null or v_ticket.expires_at<=v_now then raise exception 'ticket_expired' using errcode='42501'; end if;
 select s.* into v_screening from public.screenings s where s.id=v_ticket.screening_id for update;
 if not found or v_screening.status<>'published' or v_screening.lifecycle in ('cancelled','archived') then raise exception 'screening_unavailable' using errcode='42501'; end if;
 if coalesce(v_screening.event_visibility,'public')='private' or coalesce(v_screening.invite_only,false) then
  if not exists(
   select 1 from public.event_access_invites i
   where i.screening_id=v_ticket.screening_id
    and lower(i.invited_email)=lower(trim(v_ticket.email))
    and i.status='accepted'
    and i.accepted_at is not null
    and (i.expires_at is null or i.expires_at>v_now)
    and (i.invited_user_id is null or i.invited_user_id=v_ticket.user_id)
  ) then
   raise exception 'private_screening_invitation_required' using errcode='42501';
  end if;
 end if;
 if cardinality(coalesce(v_screening.blocked_countries,'{}'::text[]))>0 and v_country=any(v_screening.blocked_countries) then raise exception 'territory_not_permitted' using errcode='42501'; end if;
 if cardinality(coalesce(v_screening.allowed_countries,'{}'::text[]))>0 and (v_country='' or not (v_country=any(v_screening.allowed_countries))) then raise exception 'territory_not_permitted' using errcode='42501'; end if;
 if v_ticket.first_played_at is not null and v_ticket.access_hours is not null and v_now>v_ticket.first_played_at+make_interval(hours=>v_ticket.access_hours) then raise exception 'viewing_window_expired' using errcode='42501'; end if;
 if p_provider_expires_at<=v_now or p_provider_expires_at>least(v_ticket.expires_at,v_now+interval '4 hours') then raise exception 'invalid_provider_grant_expiry' using errcode='22023'; end if;
 v_same_session:=v_ticket.active_session_token=p_session_token_hash;
 if v_ticket.active_session_token is not null and v_ticket.active_session_expires_at is not null and v_ticket.active_session_expires_at>v_now and not v_same_session then raise exception 'ticket_already_streaming' using errcode='42501'; end if;
 v_max_streams:=coalesce(v_screening.max_streams_per_ticket,5);
 if not v_same_session and v_max_streams>0 and coalesce(v_ticket.stream_count,0)>=v_max_streams then raise exception 'ticket_stream_limit_reached' using errcode='42501'; end if;
 if not v_same_session then
  select
   (select count(*) from public.screening_playback_sessions ps where ps.screening_id=v_ticket.screening_id and ps.revoked_at is null and ps.expires_at>v_now)
   +
   (select count(*) from public.screening_tickets st where st.screening_id=v_ticket.screening_id and st.id<>v_ticket.id and st.active_session_token is not null and st.active_session_expires_at>v_now)
  into v_active_sessions;
  if coalesce(v_screening.max_concurrent_streams,0)>0 and v_active_sessions>=v_screening.max_concurrent_streams then raise exception 'screening_concurrency_limit_reached' using errcode='42501'; end if;
 end if;
 update public.screening_tickets set first_played_at=coalesce(first_played_at,v_now),
  stream_count=case when v_same_session then coalesce(stream_count,0) when v_max_streams>0 then coalesce(stream_count,0)+1 else coalesce(stream_count,0) end,
  active_session_token=p_session_token_hash,active_session_started_at=v_now,active_session_expires_at=p_provider_expires_at,last_country=nullif(v_country,'')
 where id=v_ticket.id;
 return jsonb_build_object('ticket_id',v_ticket.id,'screening_id',v_ticket.screening_id,'content_id',v_screening.content_id,
  'session_expires_at',p_provider_expires_at,'streams_remaining',case when v_max_streams>0 then greatest(0,v_max_streams-(case when v_same_session then coalesce(v_ticket.stream_count,0) else coalesce(v_ticket.stream_count,0)+1 end)) else null end,
  'max_streams',case when v_max_streams>0 then v_max_streams else null end,'max_concurrent',coalesce(v_screening.max_concurrent_streams,1));
end;
$_$;

CREATE OR REPLACE FUNCTION "public"."purchase_personal_wallet_live_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_stream_id" "uuid", "p_ticket_type" "text", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_reference" "text", "p_early_bird_reserved" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE
  v_screening public.screenings%rowtype; v_stream public.live_streams%rowtype;
  v_order public.live_payment_orders%rowtype; v_ticket public.tickets%rowtype;
  v_creator uuid; v_balance bigint; v_fee_minor bigint; v_scale bigint; v_release_at timestamptz;
  v_from timestamptz; v_until timestamptz;
BEGIN
  if auth.role() is distinct from 'service_role' then
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  IF p_user_id IS NULL OR p_ticket_type NOT IN ('live','replay','combo') OR p_amount_minor<=0
     OR p_amount_major<=0 OR p_platform_fee_major<0 OR p_platform_fee_major>p_amount_major
     OR p_currency !~ '^[A-Z]{3}$' OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
     OR p_reference !~ '^DTVLW_[A-Za-z0-9]+$' THEN
    RAISE EXCEPTION 'invalid_wallet_live_ticket_order' USING ERRCODE='22023';
  END IF;
  SELECT * INTO v_order FROM public.live_payment_orders WHERE provider_reference=p_reference FOR UPDATE;
  IF FOUND THEN
    IF v_order.provider_mode<>'wallet' OR v_order.status<>'paid' THEN RAISE EXCEPTION 'wallet_order_reference_conflict'; END IF;
    SELECT * INTO v_ticket FROM public.tickets WHERE metadata->>'payment_reference'=p_reference ORDER BY created_at DESC LIMIT 1;
    RETURN jsonb_build_object('success',true,'already_paid',true,'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,
      'balance_minor',(SELECT balance_minor FROM public.personal_wallet_accounts WHERE user_id=p_user_id AND currency=p_currency));
  END IF;
  SELECT * INTO v_screening FROM public.screenings WHERE id=p_screening_id AND status='published' FOR SHARE;
  SELECT * INTO v_stream FROM public.live_streams WHERE id=p_stream_id AND tenant_id=v_screening.tenant_id
    AND metadata @> jsonb_build_object('screening_id',p_screening_id::text) FOR SHARE;
  IF v_screening.id IS NULL OR v_stream.id IS NULL THEN RAISE EXCEPTION 'event_unavailable'; END IF;

  INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor) VALUES(p_user_id,p_currency,0)
    ON CONFLICT(user_id,currency) DO NOTHING;
  SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=p_user_id AND currency=p_currency FOR UPDATE;
  IF v_balance<p_amount_minor THEN RAISE EXCEPTION 'insufficient_personal_wallet_funds' USING ERRCODE='22023'; END IF;
  UPDATE public.personal_wallet_accounts SET balance_minor=balance_minor-p_amount_minor,updated_at=now()
    WHERE user_id=p_user_id AND currency=p_currency RETURNING balance_minor INTO v_balance;

  v_from:=CASE WHEN p_ticket_type='replay' THEN coalesce(v_screening.live_replay_ready_at,now()) ELSE now() END;
  v_until:=CASE WHEN p_ticket_type='live' THEN greatest(coalesce(v_screening.screening_date,now())+interval '24 hours',now()+interval '1 hour')
    ELSE coalesce(v_screening.live_replay_ready_at,now())+make_interval(hours=>v_screening.replay_access_hours) END;

  INSERT INTO public.live_payment_orders(
    tenant_id,user_id,guest_checkout,screening_id,stream_id,ticket_type,provider,provider_reference,email,
    amount_minor,amount_major,platform_fee_major,currency,status,provider_mode,provider_transaction_id,paid_at,metadata
  ) VALUES (
    v_screening.tenant_id,p_user_id,false,v_screening.id,v_stream.id,p_ticket_type::public.ticket_type,
    'personal_wallet',p_reference,lower(trim(p_email)),p_amount_minor,p_amount_major,p_platform_fee_major,p_currency,
    'paid','wallet','personal-wallet:'||p_reference,now(),
    jsonb_build_object('created_from','viewer_checkout','guest_checkout',false,'provider_mode','wallet','early_bird_reserved',p_early_bird_reserved)
  );
  INSERT INTO public.tickets(user_id,tenant_id,content_id,stream_id,ticket_type,ticket_code,price,currency,valid_from,valid_until,guest_email,metadata)
  VALUES(p_user_id,v_screening.tenant_id,v_screening.content_id,v_stream.id,p_ticket_type::public.ticket_type,
    upper(substr(encode(extensions.gen_random_bytes(12),'hex'),1,16)),p_amount_major,p_currency,v_from,v_until,NULL,
    jsonb_build_object('payment_reference',p_reference,'provider','personal_wallet','transaction_id','personal-wallet:'||p_reference,
      'screening_id',v_screening.id,'guest',false,'early_bird_reserved',p_early_bird_reserved))
  RETURNING * INTO v_ticket;
  INSERT INTO public.personal_wallet_ledger(user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata)
  VALUES(p_user_id,p_currency,'ticket_debit',p_amount_minor,v_balance,'ticket:'||p_reference,p_reference,
    jsonb_build_object('ticket_source','live','ticket_id',v_ticket.id));

  SELECT c.creator_id INTO v_creator FROM public.content c WHERE c.id=v_screening.content_id;
  IF v_creator IS NOT NULL THEN
    v_scale:=CASE WHEN p_currency IN ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') THEN 1
      WHEN p_currency IN ('BHD','IQD','JOD','KWD','LYD','OMR','TND') THEN 1000 ELSE 100 END;
    v_fee_minor:=round(least(p_amount_major,p_platform_fee_major)*v_scale)::bigint;
    INSERT INTO public.event_settlement_holds(tenant_id,creator_id,screening_id,live_stream_id,source_type,source_id,currency,
      gross_amount_minor,net_amount_minor,hold_status,hold_hours,content_id)
    VALUES(v_screening.tenant_id,v_creator,v_screening.id,v_stream.id,'ticket',v_ticket.id,p_currency,p_amount_minor,
      greatest(0,p_amount_minor-v_fee_minor),'held',coalesce(v_screening.settlement_hold_hours,48),v_screening.content_id)
    ON CONFLICT(source_type,source_id) DO NOTHING;
    SELECT release_at INTO v_release_at FROM public.event_settlement_holds WHERE source_type='ticket' AND source_id=v_ticket.id;
    INSERT INTO public.wallet_ledger(user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at)
    VALUES(v_creator,v_ticket.id,v_screening.id,p_amount_major,least(p_amount_major,p_platform_fee_major),
      p_amount_major-least(p_amount_major,p_platform_fee_major),p_currency,'sale',coalesce(v_release_at,'infinity'::timestamptz))
    ON CONFLICT(ticket_id,kind) WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund') DO NOTHING;
  END IF;
  RETURN jsonb_build_object('success',true,'already_paid',false,'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,'balance_minor',v_balance);
END;
$_$;
