-- Durable provider event side effects: email delivery telemetry/suppression,
-- plus routing metadata consumed by the provider-neutral runtime.
begin;

do $email_suppression_secret$
begin
  if not exists (
    select 1 from vault.decrypted_secrets where name='degame-email-suppression-hmac-key'
  ) then
    perform vault.create_secret(
      encode(gen_random_bytes(32),'hex'),
      'degame-email-suppression-hmac-key',
      'Stable HMAC key for privacy-preserving email suppression identifiers.'
    );
  end if;
end;
$email_suppression_secret$;

create or replace function public.get_email_suppression_hmac_key()
returns text
language sql
security definer
set search_path = public, vault, pg_temp
as $function$
  select decrypted_secret from vault.decrypted_secrets
  where name='degame-email-suppression-hmac-key'
  limit 1;
$function$;
revoke all on function public.get_email_suppression_hmac_key() from public,anon,authenticated;
grant execute on function public.get_email_suppression_hmac_key() to service_role;

create table if not exists public.email_delivery_messages (
  id uuid primary key default gen_random_uuid(),
  provider_binding_id uuid not null references public.service_provider_bindings(id) on delete restrict,
  provider_key text not null check (provider_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  provider_message_id text not null check (length(provider_message_id) between 1 and 255),
  recipient_hash text not null check (recipient_hash ~ '^[a-f0-9]{64}$'),
  idempotency_key text,
  status text not null default 'accepted' check (status in (
    'accepted','delivered','delivery_delayed','bounced','complained',
    'failed','suppressed','opened','clicked'
  )),
  last_event_type text,
  last_event_at timestamptz,
  sent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_key, provider_message_id),
  unique (provider_key, idempotency_key)
);
create index if not exists email_delivery_messages_recipient_idx
  on public.email_delivery_messages(recipient_hash, created_at desc);
create index if not exists email_delivery_messages_status_idx
  on public.email_delivery_messages(status, updated_at desc);

create table if not exists public.email_delivery_events (
  id uuid primary key default gen_random_uuid(),
  webhook_event_id uuid not null unique references public.provider_webhook_events(id) on delete cascade,
  provider_key text not null,
  provider_message_id text,
  event_type text not null,
  occurred_at timestamptz,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata)='object'),
  created_at timestamptz not null default now()
);
create index if not exists email_delivery_events_message_idx
  on public.email_delivery_events(provider_key, provider_message_id, occurred_at desc);

create table if not exists public.email_delivery_suppressions (
  email_hash text primary key check (email_hash ~ '^[a-f0-9]{64}$'),
  reason text not null check (reason in ('hard_bounce','spam_complaint')),
  provider_key text not null,
  provider_event_id text not null,
  created_at timestamptz not null default now()
);

alter table public.email_delivery_messages enable row level security;
alter table public.email_delivery_messages force row level security;
alter table public.email_delivery_events enable row level security;
alter table public.email_delivery_events force row level security;
alter table public.email_delivery_suppressions enable row level security;
alter table public.email_delivery_suppressions force row level security;

revoke all on public.email_delivery_messages, public.email_delivery_events, public.email_delivery_suppressions
  from public, anon, authenticated;
grant select, insert, update, delete on public.email_delivery_messages, public.email_delivery_events, public.email_delivery_suppressions
  to service_role;

comment on table public.email_delivery_messages is
  'Service-role-only email delivery status keyed by provider message ID; recipient identity is stored only as a SHA-256 hash.';
comment on table public.email_delivery_events is
  'Normalized, PII-minimized email provider events linked to the verified provider webhook inbox.';
comment on table public.email_delivery_suppressions is
  'Permanent service-managed suppression ledger for hard bounces and spam complaints; stores no raw email addresses.';

create or replace function public.get_service_provider_routing_config(p_capability text)
returns table(
  id uuid, capability text, provider_key text, enabled boolean, is_live boolean,
  priority integer, health_status text, base_url text, endpoints jsonb,
  settings jsonb, credential text
)
language sql
security definer
set search_path = public, vault, pg_temp
as $function$
  select b.id,b.capability,b.provider_key,b.enabled,b.is_live,b.priority,b.health_status,
    b.base_url,b.endpoints,
    coalesce(b.settings,'{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
      'supported_regions',case when cardinality(b.supported_regions)>0 then to_jsonb(b.supported_regions) end,
      'supported_currencies',case when cardinality(b.supported_currencies)>0 then to_jsonb(b.supported_currencies) end,
      'is_default',case when b.is_default then true end
    )),
    coalesce(mc.decrypted_secret,lc.decrypted_secret,'')
  from public.service_provider_bindings b
  left join vault.decrypted_secrets mc
    on mc.id=case when b.is_live then b.live_credential_secret_ref else b.test_credential_secret_ref end
  left join vault.decrypted_secrets lc on lc.id=b.credential_secret_ref
  where b.capability=p_capability and b.removed_at is null
  order by b.priority asc,b.provider_key asc;
$function$;

revoke all on function public.get_service_provider_routing_config(text) from public,anon,authenticated;
grant execute on function public.get_service_provider_routing_config(text) to service_role;

do $schedule_provider_event_dispatch$
begin
  if not exists (
    select 1 from cron.job where jobname='degame-provider-webhook-dispatch' and active
  ) then
    perform cron.schedule(
      'degame-provider-webhook-dispatch',
      '* * * * *',
      $job$
        select net.http_post(
          url := (
            select (setting_value #>> '{}') || '/functions/v1/dispatch-provider-webhooks'
            from public.platform_settings
            where setting_key='supabase_project_url'
          ),
          headers := jsonb_build_object(
            'Content-Type','application/json',
            'x-internal-worker-token',public.get_event_notification_worker_secret()
          ),
          body := jsonb_build_object('limit',50),
          timeout_milliseconds := 25000
        );
      $job$
    );
  end if;
end;
$schedule_provider_event_dispatch$;

commit;
