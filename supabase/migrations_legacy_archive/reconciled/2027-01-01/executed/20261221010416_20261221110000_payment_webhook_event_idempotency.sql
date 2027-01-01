begin;

create table if not exists public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_key text not null check (provider_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  event_key text not null check (length(event_key) between 16 and 160),
  event_type text not null,
  payment_reference text not null,
  payload_sha256 text not null check (payload_sha256 ~ '^[a-f0-9]{64}$'),
  status text not null default 'processing' check (status in ('processing','processed','failed')),
  attempt_count integer not null default 1 check (attempt_count > 0),
  lease_expires_at timestamptz not null default (now() + interval '5 minutes'),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  last_error_code text,
  unique (provider_key,event_key)
);

create index if not exists payment_webhook_events_reference_idx
  on public.payment_webhook_events(payment_reference,received_at desc);
create index if not exists payment_webhook_events_lease_idx
  on public.payment_webhook_events(status,lease_expires_at)
  where status='processing';

alter table public.payment_webhook_events enable row level security;
revoke all on public.payment_webhook_events from public,anon,authenticated;
grant all on public.payment_webhook_events to service_role;

create or replace function public.claim_payment_webhook_event(
  p_provider_key text,
  p_event_key text,
  p_event_type text,
  p_payment_reference text,
  p_payload_sha256 text
) returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $function$
declare v_row public.payment_webhook_events%rowtype;
begin
  if auth.role() <> 'service_role'
     or p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$'
     or length(p_event_key) not between 16 and 160
     or nullif(trim(p_event_type),'') is null
     or nullif(trim(p_payment_reference),'') is null
     or p_payload_sha256 !~ '^[a-f0-9]{64}$' then
    raise exception 'invalid_or_unauthorized_webhook_claim' using errcode='42501';
  end if;
  insert into public.payment_webhook_events
    (provider_key,event_key,event_type,payment_reference,payload_sha256)
  values (p_provider_key,p_event_key,p_event_type,p_payment_reference,p_payload_sha256)
  on conflict(provider_key,event_key) do nothing;
  select * into v_row from public.payment_webhook_events
   where provider_key=p_provider_key and event_key=p_event_key for update;
  if v_row.payload_sha256<>p_payload_sha256
     or v_row.payment_reference<>p_payment_reference
     or v_row.event_type<>p_event_type then
    raise exception 'webhook_event_identity_conflict' using errcode='23505';
  end if;
  if v_row.status='processed' then
    return jsonb_build_object('claimed',false,'duplicate',true,'status',v_row.status);
  end if;
  if v_row.status='processing' and v_row.lease_expires_at>now() and v_row.attempt_count>1 then
    return jsonb_build_object('claimed',false,'duplicate',true,'status',v_row.status);
  end if;
  if v_row.status='processing' and v_row.received_at < now()-interval '5 minutes' then
    update public.payment_webhook_events set lease_expires_at=now()+interval '5 minutes',
      attempt_count=attempt_count+1,last_error_code=null
     where id=v_row.id returning * into v_row;
    return jsonb_build_object('claimed',true,'duplicate',false,'status',v_row.status);
  end if;
  if v_row.status='failed' then
    update public.payment_webhook_events set status='processing',
      lease_expires_at=now()+interval '5 minutes',attempt_count=attempt_count+1,
      last_error_code=null
     where id=v_row.id returning * into v_row;
    return jsonb_build_object('claimed',true,'duplicate',false,'status',v_row.status);
  end if;
  return jsonb_build_object('claimed',false,'duplicate',true,'status',v_row.status);
end;
$function$;

create or replace function public.complete_payment_webhook_event(
  p_provider_key text,p_event_key text,p_payload_sha256 text
) returns boolean
language plpgsql
security definer
set search_path=public,pg_temp
as $function$
begin
  if auth.role()<>'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
  update public.payment_webhook_events set status='processed',processed_at=now(),
    lease_expires_at=now(),last_error_code=null
   where provider_key=p_provider_key and event_key=p_event_key
     and payload_sha256=p_payload_sha256 and status='processing';
  return found;
end;
$function$;

create or replace function public.fail_payment_webhook_event(
  p_provider_key text,p_event_key text,p_payload_sha256 text,p_error_code text default null
) returns boolean
language plpgsql
security definer
set search_path=public,pg_temp
as $function$
begin
  if auth.role()<>'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
  update public.payment_webhook_events set status='failed',lease_expires_at=now(),
    last_error_code=left(coalesce(p_error_code,'processing_failed'),80)
   where provider_key=p_provider_key and event_key=p_event_key
     and payload_sha256=p_payload_sha256 and status='processing';
  return found;
end;
$function$;

revoke all on function public.claim_payment_webhook_event(text,text,text,text,text) from public,anon,authenticated;
revoke all on function public.complete_payment_webhook_event(text,text,text) from public,anon,authenticated;
revoke all on function public.fail_payment_webhook_event(text,text,text,text) from public,anon,authenticated;
grant execute on function public.claim_payment_webhook_event(text,text,text,text,text) to service_role;
grant execute on function public.complete_payment_webhook_event(text,text,text) to service_role;
grant execute on function public.fail_payment_webhook_event(text,text,text,text) to service_role;

commit;