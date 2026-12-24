-- Generic provider webhook receipt queue. Payment webhooks remain on their
-- dedicated, domain-specific path and are intentionally excluded here.
begin;

create table if not exists public.provider_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_binding_id uuid not null references public.service_provider_bindings(id) on delete restrict,
  capability text not null check (capability in (
    'identity','bank_verification','video_delivery','email','live_streaming',
    'fx_rates','storage','cdn','drm','sms','push','geolocation','analytics',
    'ai_text','ai_moderation','ai_embeddings','dns_resolution','domain_ssl',
    'media_storage','media_scanner','media_transcoder'
  )),
  provider_key text not null check (provider_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  provider_event_id text not null check (length(provider_event_id) between 1 and 255),
  event_type text not null check (length(event_type) between 1 and 200),
  occurred_at timestamptz,
  payload_sha256 text not null check (payload_sha256 ~ '^[a-f0-9]{64}$'),
  event_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(event_payload) = 'object'),
  status text not null default 'pending' check (status in ('pending','processing','processed','failed','dead_letter')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  lease_expires_at timestamptz,
  next_attempt_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  expires_at timestamptz not null default (now() + interval '30 days'),
  last_error_code text,
  unique (provider_binding_id, provider_event_id)
);

create index if not exists provider_webhook_events_queue_idx
  on public.provider_webhook_events(status, next_attempt_at, lease_expires_at, received_at)
  where status in ('pending','processing','failed');
create index if not exists provider_webhook_events_expiry_idx
  on public.provider_webhook_events(expires_at);

alter table public.provider_webhook_events enable row level security;
alter table public.provider_webhook_events force row level security;
revoke all on public.provider_webhook_events from public, anon, authenticated;
grant select, insert, update, delete on public.provider_webhook_events to service_role;

comment on table public.provider_webhook_events is
  'Service-role-only provider webhook inbox. Payloads are retained for up to 30 days for idempotent downstream processing; never expose this table to client roles.';

create or replace function public.get_service_provider_routing_config(
  p_capability text
) returns table(
  id uuid,
  capability text,
  provider_key text,
  enabled boolean,
  is_live boolean,
  priority integer,
  health_status text,
  base_url text,
  endpoints jsonb,
  settings jsonb,
  credential text
)
language sql
security definer
set search_path = public, vault, pg_temp
as $function$
  select b.id, b.capability, b.provider_key, b.enabled, b.is_live, b.priority,
    b.health_status, b.base_url, b.endpoints, b.settings,
    coalesce(mc.decrypted_secret, lc.decrypted_secret, '')
  from public.service_provider_bindings b
  left join vault.decrypted_secrets mc
    on mc.id = case when b.is_live then b.live_credential_secret_ref else b.test_credential_secret_ref end
  left join vault.decrypted_secrets lc on lc.id = b.credential_secret_ref
  where b.capability = p_capability
    and b.removed_at is null
  order by b.priority asc, b.provider_key asc;
$function$;

revoke all on function public.get_service_provider_routing_config(text)
  from public, anon, authenticated;
grant execute on function public.get_service_provider_routing_config(text)
  to service_role;

-- Historical callbacks must still verify after a provider is disabled or unhealthy.
-- This function exposes only the selected webhook secret, never the API credential.
create or replace function public.get_service_provider_webhook_config(
  p_capability text,
  p_provider_key text
) returns table(
  id uuid,
  capability text,
  provider_key text,
  settings jsonb,
  webhook_secret text
)
language sql
security definer
set search_path = public, vault, pg_temp
as $function$
  select b.id, b.capability, b.provider_key, b.settings,
    coalesce(mw.decrypted_secret, lw.decrypted_secret)
  from public.service_provider_bindings b
  left join vault.decrypted_secrets mw
    on mw.id = case when b.is_live then b.live_webhook_secret_ref else b.test_webhook_secret_ref end
  left join vault.decrypted_secrets lw on lw.id = b.webhook_secret_ref
  where b.capability = p_capability
    and b.provider_key = p_provider_key
    and b.removed_at is null
  limit 1;
$function$;

revoke all on function public.get_service_provider_webhook_config(text,text)
  from public, anon, authenticated;
grant execute on function public.get_service_provider_webhook_config(text,text)
  to service_role;

create or replace function public.record_provider_webhook_event(
  p_capability text,
  p_provider_key text,
  p_provider_event_id text,
  p_event_type text,
  p_occurred_at timestamptz,
  p_payload_sha256 text,
  p_event_payload jsonb
) returns table(event_id uuid, duplicate boolean)
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_binding_id uuid;
  v_event_id uuid;
  v_inserted integer;
begin
  if auth.role() <> 'service_role'
    or p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$'
    or p_provider_event_id is null
    or length(p_provider_event_id) not between 1 and 255
    or p_event_type is null
    or length(p_event_type) not between 1 and 200
    or p_payload_sha256 is null
    or p_payload_sha256 !~ '^[a-f0-9]{64}$'
    or p_event_payload is null
    or jsonb_typeof(p_event_payload) <> 'object'
  then
    raise exception 'invalid_or_unauthorized_provider_webhook_event';
  end if;

  select b.id into v_binding_id
  from public.service_provider_bindings b
  where b.capability = p_capability
    and b.provider_key = p_provider_key
    and b.removed_at is null
  limit 1;

  if v_binding_id is null then
    raise exception 'provider_binding_not_found';
  end if;

  insert into public.provider_webhook_events (
    provider_binding_id, capability, provider_key, provider_event_id,
    event_type, occurred_at, payload_sha256, event_payload
  ) values (
    v_binding_id, p_capability, p_provider_key, p_provider_event_id,
    p_event_type, p_occurred_at, p_payload_sha256, p_event_payload
  )
  on conflict (provider_binding_id, provider_event_id) do nothing
  returning id into v_event_id;

  get diagnostics v_inserted = row_count;
  if v_event_id is null then
    select e.id into v_event_id
    from public.provider_webhook_events e
    where e.provider_binding_id = v_binding_id
      and e.provider_event_id = p_provider_event_id;
  end if;

  return query select v_event_id, (v_inserted = 0);
end;
$function$;

revoke all on function public.record_provider_webhook_event(text,text,text,text,timestamptz,text,jsonb)
  from public, anon, authenticated;
grant execute on function public.record_provider_webhook_event(text,text,text,text,timestamptz,text,jsonb)
  to service_role;

create or replace function public.claim_provider_webhook_events(
  p_limit integer default 25,
  p_lease_seconds integer default 120
) returns setof public.provider_webhook_events
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if auth.role() <> 'service_role'
    or p_limit < 1 or p_limit > 100
    or p_lease_seconds < 30 or p_lease_seconds > 900
  then
    raise exception 'invalid_or_unauthorized_provider_webhook_claim';
  end if;

  update public.provider_webhook_events
  set status = 'dead_letter', lease_expires_at = null, last_error_code = 'max_attempts_exceeded'
  where status = 'processing' and attempt_count >= 12 and lease_expires_at < now();

  return query
  with candidates as (
    select e.id
    from public.provider_webhook_events e
    where e.expires_at > now()
      and e.attempt_count < 12
      and (
        (e.status in ('pending','failed') and e.next_attempt_at <= now())
        or (e.status = 'processing' and e.lease_expires_at < now())
      )
    order by e.received_at, e.id
    for update skip locked
    limit p_limit
  )
  update public.provider_webhook_events e
  set status = 'processing',
      attempt_count = e.attempt_count + 1,
      lease_expires_at = now() + make_interval(secs => p_lease_seconds),
      last_error_code = null
  from candidates c
  where e.id = c.id
  returning e.*;
end;
$function$;

revoke all on function public.claim_provider_webhook_events(integer,integer)
  from public, anon, authenticated;
grant execute on function public.claim_provider_webhook_events(integer,integer)
  to service_role;

create or replace function public.complete_provider_webhook_event(p_event_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_updated integer;
begin
  if auth.role() <> 'service_role' then
    raise exception 'unauthorized_provider_webhook_completion';
  end if;
  update public.provider_webhook_events
  set status = 'processed', processed_at = now(), lease_expires_at = null, last_error_code = null
  where id = p_event_id and status = 'processing';
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$function$;

revoke all on function public.complete_provider_webhook_event(uuid)
  from public, anon, authenticated;
grant execute on function public.complete_provider_webhook_event(uuid)
  to service_role;

create or replace function public.fail_provider_webhook_event(p_event_id uuid, p_error_code text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_updated integer;
begin
  if auth.role() <> 'service_role'
    or p_error_code is null
    or p_error_code !~ '^[a-z0-9_]{1,80}$'
  then
    raise exception 'invalid_or_unauthorized_provider_webhook_failure';
  end if;
  update public.provider_webhook_events
  set status = case when attempt_count >= 12 then 'dead_letter' else 'failed' end,
      lease_expires_at = null,
      next_attempt_at = now() + make_interval(secs => least(3600, (30 * power(2, least(attempt_count, 7)))::integer)),
      last_error_code = p_error_code
  where id = p_event_id and status = 'processing';
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$function$;

revoke all on function public.fail_provider_webhook_event(uuid,text)
  from public, anon, authenticated;
grant execute on function public.fail_provider_webhook_event(uuid,text)
  to service_role;

commit;
