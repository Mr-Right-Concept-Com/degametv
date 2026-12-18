-- PROPOSAL ONLY (DEG-DBFN-001): not applied to any database. Forward-only fix for the five functions
-- reported by supabase db lint against the production schema baseline. Verified only on a disposable local
-- PostgreSQL copy of the baseline; apply as a new migration after owner review.

CREATE OR REPLACE FUNCTION "public"."get_my_wallet_activity"("p_limit" integer DEFAULT 100, "p_before" timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS TABLE("id" "uuid", "activity_type" "text", "direction" "text", "amount_major" numeric, "currency" "text", "status" "text", "description" "text", "counterparty" "text", "reference" "text", "created_at" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid();v_limit integer:=greatest(1,least(coalesce(p_limit,100),100));
begin
 if v_user is null then raise exception 'authentication_required' using errcode='42501';end if;
 return query with activity(id,activity_type,direction,amount_major,currency,status,description,counterparty,reference,created_at) as (
  select st.id,'ticket_purchase'::text,'outgoing'::text,st.price,coalesce(st.currency,'NGN')::text,coalesce(st.payment_status,'unknown')::text,coalesce(s.title,'Screening ticket')::text,coalesce(nullif(p.display_name,''),nullif(p.full_name,''),'Creator')::text,st.payment_reference::text,st.created_at
  from public.screening_tickets st left join public.screenings s on s.id=st.screening_id left join public.content c on c.id=s.content_id left join public.profiles p on p.user_id=c.creator_id
  where st.user_id=v_user and not (st.payment_reference is not null and exists(select 1 from public.tickets t where t.metadata->>'payment_reference'=st.payment_reference))
  union all
  select t.id,'ticket_purchase'::text,'outgoing'::text,t.price,coalesce(t.currency,'NGN')::text,case when t.revoked_at is not null and lower(coalesce(t.revocation_reason,'')) like '%refund%' then 'refunded' when t.revoked_at is not null then 'revoked' else 'paid' end::text,coalesce(s.title,c.title,'Event ticket')::text,coalesce(nullif(p.display_name,''),nullif(p.full_name,''),'Creator')::text,t.metadata->>'payment_reference',t.created_at
  from public.tickets t left join public.screenings s on s.id::text=t.metadata->>'screening_id' left join public.content c on c.id=t.content_id left join public.profiles p on p.user_id=c.creator_id where t.user_id=v_user
  union all
  select ec.id,ec.contribution_type::text,case when ec.creator_id=v_user then 'incoming' else 'outgoing' end::text,coalesce(ec.amount_major,ec.amount_minor::numeric/100),ec.currency::text,ec.status::text,coalesce(sc.title,ls.title,ct.title,'Creator support')::text,case when ec.creator_id=v_user then case when ec.is_anonymous then 'Anonymous' else coalesce(nullif(ec.contributor_name,''),'Viewer') end else coalesce(nullif(cp.display_name,''),nullif(cp.full_name,''),'Creator') end::text,ec.provider_reference::text,ec.created_at
  from public.event_contributions ec left join public.screenings sc on sc.id=ec.screening_id left join public.live_streams ls on ls.id=ec.live_stream_id left join public.content ct on ct.id=ec.content_id left join public.profiles cp on cp.user_id=ec.creator_id where (ec.creator_id=v_user or ec.contributor_user_id=v_user)
    and not (ec.provider_mode='wallet' and ec.contributor_user_id=v_user)
    and not (ec.creator_id=v_user and ec.status='refunded')
  union all
  select wr.id,'withdrawal'::text,'outgoing'::text,wr.amount,wr.currency::text,wr.status::text,('Withdrawal to '||coalesce(wr.bank_name,'bank account'))::text,'DeGameTV payouts'::text,null::text,wr.created_at from public.withdrawal_requests wr where wr.user_id=v_user
  union all
  select wl.id,'creator_earning_refund'::text,'outgoing'::text,abs(wl.net),wl.currency,'posted'::text,
   'Creator contribution refund reversal'::text,'DeGameTV settlements'::text,wl.event_contribution_id::text,wl.created_at
  from public.wallet_ledger wl where wl.user_id=v_user and wl.kind='refund' and wl.event_contribution_id is not null
  union all
  select pwl.id,pwl.entry_type::text,case when pwl.entry_type in ('contribution_debit','ticket_debit') then 'outgoing' else 'incoming' end::text,
   pwl.amount_minor::numeric/case when pwl.currency in ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') then 1 when pwl.currency in ('BHD','IQD','JOD','KWD','LYD','OMR','TND') then 1000 else 100 end,
   pwl.currency,'posted'::text,case pwl.entry_type when 'topup_credit' then 'Personal wallet top-up' when 'contribution_debit' then 'Personal wallet contribution' when 'ticket_debit' then 'Personal wallet ticket purchase' when 'refund_credit' then 'Personal wallet refund' else 'Personal wallet adjustment' end,
   'Personal stored-value wallet'::text,pwl.reference,pwl.created_at from public.personal_wallet_ledger pwl where pwl.user_id=v_user
 )
 select a.id,a.activity_type,a.direction,a.amount_major,a.currency,a.status,a.description,a.counterparty,a.reference,a.created_at
 from activity a where p_before is null or a.created_at<p_before order by a.created_at desc limit v_limit;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."claim_free_live_ticket"("p_screening_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid();v_screening public.screenings%rowtype;v_stream public.live_streams%rowtype;v_ticket public.tickets%rowtype;v_expiry timestamptz;
begin
 if v_user is null then raise exception 'authentication_required' using errcode='42501';end if;
 select * into v_screening from public.screenings where id=p_screening_id and status='published' for share;
 if not found then raise exception 'screening_unavailable';end if;
 if v_screening.lifecycle in ('cancelled','archived') then raise exception 'event_no_longer_available';end if;
 if v_screening.access_model<>'FREE' or coalesce(v_screening.live_price_ngn,0)<>0 or coalesce(v_screening.live_price_usd,0)<>0 then raise exception 'free_admission_not_enabled';end if;
 if v_screening.event_visibility='private' or v_screening.invite_only then
  if not exists(select 1 from public.event_access_invites i where i.screening_id=v_screening.id and i.invited_user_id=v_user and i.status='accepted' and (i.expires_at is null or i.expires_at>now())) then
   raise exception 'accepted_event_invitation_required' using errcode='42501';
  end if;
 end if;
 if v_screening.sales_open_at is not null and now()<v_screening.sales_open_at then raise exception 'ticket_sales_not_open';end if;
 if v_screening.sales_close_at is not null and now()>=v_screening.sales_close_at then raise exception 'ticket_sales_closed';end if;
 select * into v_stream from public.live_streams where tenant_id=v_screening.tenant_id and metadata->>'screening_id'=v_screening.id::text and status in ('scheduled','live') order by created_at desc limit 1 for share;
 if not found then raise exception 'stream_not_provisioned';end if;
 if v_screening.presale_enabled=false and v_stream.status='scheduled' and (v_screening.screening_date is null or v_screening.screening_date>now()) then raise exception 'advance_ticket_sales_disabled';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text||':'||v_stream.id::text,0));
 select * into v_ticket from public.tickets where stream_id=v_stream.id and user_id=v_user and ticket_type in ('live','combo') and revoked_at is null and valid_until>now() order by created_at desc limit 1;
 if found then return jsonb_build_object('claimed',true,'already_claimed',true,'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,'stream_id',v_stream.id);end if;
 v_expiry:=coalesce(v_screening.screening_date,now())+interval '24 hours';
 if v_expiry<=now() then raise exception 'free_live_admission_expired';end if;
 insert into public.tickets(user_id,tenant_id,content_id,stream_id,ticket_type,ticket_code,price,currency,valid_from,valid_until,metadata)
 values(v_user,v_screening.tenant_id,v_screening.content_id,v_stream.id,'live',upper(substr(encode(extensions.gen_random_bytes(12),'hex'),1,16)),0,coalesce(v_screening.base_currency,'NGN'),now(),v_expiry,jsonb_build_object('screening_id',v_screening.id,'admission_model','FREE','source','free_live_claim'))
 returning * into v_ticket;
 return jsonb_build_object('claimed',true,'already_claimed',false,'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,'stream_id',v_stream.id,'valid_until',v_ticket.valid_until);
end;
$$;

CREATE OR REPLACE FUNCTION "public"."get_event_contribution_feed"("p_screening_id" "uuid" DEFAULT NULL::"uuid", "p_live_stream_id" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("id" "uuid", "contribution_type" "text", "amount_major" numeric, "currency" "text", "contributor_name" "text", "message" "text", "created_at" timestamp with time zone, "gift_catalog_key" "text", "gift_name" "text", "gift_emoji" "text", "gift_asset_url" "text", "gift_animation_url" "text", "animation_duration_ms" integer)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_screening_id uuid;v_visibility text;v_invite_only boolean;v_status text;
begin
 if (p_screening_id is not null)::int+(p_live_stream_id is not null)::int<>1 then
  raise exception 'exactly_one_event_required' using errcode='22023';
 end if;
 if p_screening_id is not null then
  select s.id,s.event_visibility,s.invite_only,s.status into v_screening_id,v_visibility,v_invite_only,v_status
  from public.screenings s where s.id=p_screening_id;
 else
  select (l.metadata->>'screening_id')::uuid into v_screening_id from public.live_streams l where l.id=p_live_stream_id;
  if v_screening_id is not null then
   select s.id,s.event_visibility,s.invite_only,s.status into v_screening_id,v_visibility,v_invite_only,v_status
   from public.screenings s where s.id=v_screening_id;
  else
   select l.id,'private'::text,true,l.status into v_screening_id,v_visibility,v_invite_only,v_status
   from public.live_streams l where l.id=p_live_stream_id;
  end if;
 end if;
 if v_screening_id is null or v_status not in ('published','scheduled','live','starting') then
  raise exception 'event_unavailable' using errcode='P0002';
 end if;
 if coalesce(v_visibility,'public') not in ('public','unlisted') or coalesce(v_invite_only,false) then
  if auth.uid() is null or not exists(
   select 1 from public.event_access_invites i
   where i.status='accepted' and (i.expires_at is null or i.expires_at>now())
    and ((p_screening_id is not null and i.screening_id=p_screening_id)
      or (p_live_stream_id is not null and (i.live_stream_id=p_live_stream_id or i.screening_id=v_screening_id)))
    and i.invited_user_id=auth.uid()
  ) then raise exception 'event_invitation_required' using errcode='42501';end if;
 end if;
 return query
 select c.id,c.contribution_type,coalesce(c.amount_major,c.amount_minor::numeric/100),c.currency,
  case when c.is_anonymous then 'Anonymous' else coalesce(nullif(c.contributor_name,''),'Viewer') end,
  c.message,c.paid_at,c.gift_catalog_key,g.name,g.emoji,g.asset_url,g.animation_url,g.animation_duration_ms
 from public.event_contributions c
 left join public.creator_gift_catalog g on g.gift_key=c.gift_catalog_key and g.currency=c.currency
 where c.status='paid' and ((p_screening_id is not null and c.screening_id=p_screening_id) or (p_live_stream_id is not null and c.live_stream_id=p_live_stream_id))
 order by c.paid_at desc nulls last limit 30;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."refund_personal_wallet_ticket"("p_ticket_id" "uuid", "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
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
$$;

CREATE OR REPLACE FUNCTION "public"."register_release_domain"("p_content_id" "uuid", "p_subdomain" "text", "p_custom_hostname" "text" DEFAULT NULL::"text", "p_branding" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "public"."release_domains"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare v_content public.content%rowtype; v_slug text; v_root text; v_host text; v_row public.release_domains%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select * into v_content from public.content where id=p_content_id and creator_id=auth.uid();
 if not found then raise exception 'Content not found or not owned by this creator'; end if;
 if v_content.status not in ('draft','published') then raise exception 'Only draft or published titles can have a release domain'; end if;
 v_slug:=trim(both '-' from lower(regexp_replace(coalesce(nullif(p_subdomain,''),v_content.slug,v_content.title),'[^a-z0-9]+','-','g')));
 if length(v_slug)<2 or length(v_slug)>63 then raise exception 'Release subdomain must be 2-63 characters'; end if;
 if v_slug in ('www','api','admin','app','auth','mail','ftp','cdn','assets','support','help','status','checkout','billing','studio','cinema') then raise exception 'This subdomain is reserved'; end if;
 select setting_value->>'releaseDomain' into v_root from public.platform_settings where setting_key='domain_settings';
 v_root:=lower(nullif(btrim(v_root),''));
 if v_root is null or v_root !~ '^[a-z0-9.-]+$' or position('..' in v_root)>0 then raise exception 'A valid release domain must be configured by an administrator'; end if;
 v_host:=case when p_custom_hostname is null or btrim(p_custom_hostname)='' then v_slug||'.'||v_root else lower(btrim(p_custom_hostname)) end;
 if v_host !~ '^[a-z0-9.-]+$' or position('..' in v_host)>0 then raise exception 'Invalid hostname'; end if;
 insert into public.release_domains(tenant_id,content_id,subdomain,hostname,domain_kind,status,branding)
 values(v_content.tenant_id,v_content.id,v_slug,v_host,case when p_custom_hostname is null or btrim(p_custom_hostname)='' then 'platform_subdomain' else 'custom_domain' end,case when p_custom_hostname is null or btrim(p_custom_hostname)='' then 'active' else 'pending_dns' end,coalesce(p_branding,'{}'::jsonb))
 on conflict(content_id,domain_kind) do update set subdomain=excluded.subdomain,hostname=excluded.hostname,domain_kind=excluded.domain_kind,status=case when excluded.domain_kind='platform_subdomain' then 'active' else public.release_domains.status end,branding=excluded.branding,updated_at=now()
 returning * into v_row;
 return v_row;
end $_$;
