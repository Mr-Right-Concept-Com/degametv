-- DeGame Payment Provider Fabric
-- Extends the existing service_provider_bindings + Vault registry. No parallel
-- payment_providers table is introduced; existing checkout/webhook adapters,
-- secret rotation RPCs, health state, and priority routing remain canonical.
begin;

alter table public.service_provider_bindings
  add column if not exists display_name text,
  add column if not exists supported_currencies text[] not null default '{}',
  add column if not exists supported_regions text[] not null default '{}',
  add column if not exists config_public jsonb not null default '{}'::jsonb,
  add column if not exists is_default boolean not null default false;

alter table public.service_provider_bindings
  drop constraint if exists service_provider_bindings_config_public_object;
alter table public.service_provider_bindings
  add constraint service_provider_bindings_config_public_object
  check (jsonb_typeof(config_public) = 'object');

-- A narrow public catalog prevents the security-invoker view from requiring
-- public SELECT privileges on the secret-bearing provider binding table.
create table if not exists public.payment_provider_public_catalog (
  provider_key text primary key,
  display_name text not null,
  supported_currencies text[] not null default '{}',
  supported_regions text[] not null default '{}',
  priority integer not null default 100,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.payment_provider_public_catalog enable row level security;
drop policy if exists payment_provider_public_catalog_read on public.payment_provider_public_catalog;
create policy payment_provider_public_catalog_read
on public.payment_provider_public_catalog for select to anon, authenticated
using (enabled=true);
grant select on public.payment_provider_public_catalog to anon, authenticated;

create or replace function public.sync_payment_provider_public_catalog()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if TG_OP='DELETE' then
    if OLD.capability='payments' then
      update public.payment_provider_public_catalog set enabled=false,updated_at=now()
      where provider_key=OLD.provider_key;
    end if;
    return OLD;
  end if;
  if NEW.capability='payments' then
    insert into public.payment_provider_public_catalog
      (provider_key,display_name,supported_currencies,supported_regions,priority,enabled,updated_at)
    values
      (NEW.provider_key,coalesce(NEW.settings->>'display_name',NEW.display_name,NEW.provider_key),
       case when jsonb_typeof(NEW.settings->'supported_currencies')='array'
         then array(select jsonb_array_elements_text(NEW.settings->'supported_currencies'))
         else coalesce(NEW.supported_currencies,'{}'::text[]) end,
       case when jsonb_typeof(NEW.settings->'supported_regions')='array'
         then array(select jsonb_array_elements_text(NEW.settings->'supported_regions'))
         else coalesce(NEW.supported_regions,'{}'::text[]) end,
       coalesce(NEW.priority,100),NEW.enabled and NEW.removed_at is null,now())
    on conflict(provider_key) do update set
      display_name=excluded.display_name,
      supported_currencies=excluded.supported_currencies,
      supported_regions=excluded.supported_regions,
      priority=excluded.priority,
      enabled=excluded.enabled,
      updated_at=now();
  end if;
  return NEW;
end;
$function$;
revoke all on function public.sync_payment_provider_public_catalog() from public,anon,authenticated;
drop trigger if exists sync_payment_provider_public_catalog on public.service_provider_bindings;
create trigger sync_payment_provider_public_catalog
after insert or update or delete on public.service_provider_bindings
for each row execute function public.sync_payment_provider_public_catalog();

-- Day-one adapters are registered but deliberately disabled. Provider URLs,
-- credentials and webhook secrets are supplied by an authorized administrator.
insert into public.service_provider_bindings
  (capability, provider_key, display_name, enabled, is_live, priority,
   supported_currencies, supported_regions, config_public, endpoints, settings,
   health_status, removed_at)
values
  ('payments','paystack','Paystack',false,false,100,
   array['NGN','GHS','ZAR','KES'],array['NG','GH','ZA','KE'],'{}'::jsonb,'{}'::jsonb,'{}'::jsonb,'unknown',null),
  ('payments','stripe','Stripe',false,false,200,
   array['USD','EUR','GBP','CAD','AUD'],array[]::text[],'{}'::jsonb,'{}'::jsonb,'{}'::jsonb,'unknown',null),
  ('payments','flutterwave','Flutterwave',false,false,300,
   array['NGN','GHS','ZAR','KES','UGX','TZS','RWF'],array['NG','GH','ZA','KE','UG','TZ','RW'],'{}'::jsonb,'{}'::jsonb,'{}'::jsonb,'unknown',null),
  ('payments','mobile_money','Mobile Money',false,false,400,
   array[]::text[],array[]::text[],'{}'::jsonb,'{}'::jsonb,'{"checkout_adapter":"generic","verification_adapter":"generic","refund_adapter":"generic","webhook_adapter":"generic"}'::jsonb,'unknown',null)
on conflict (capability,provider_key) do update
set display_name=coalesce(public.service_provider_bindings.display_name,excluded.display_name),
    supported_currencies=case when cardinality(public.service_provider_bindings.supported_currencies)=0 then excluded.supported_currencies else public.service_provider_bindings.supported_currencies end,
    supported_regions=case when cardinality(public.service_provider_bindings.supported_regions)=0 then excluded.supported_regions else public.service_provider_bindings.supported_regions end,
    config_public=coalesce(public.service_provider_bindings.config_public,'{}'::jsonb);

drop view if exists public.public_active_payment_providers;
create view public.public_active_payment_providers
with (security_invoker=true, security_barrier=true)
as
select provider_key, display_name, supported_currencies, supported_regions, priority
from public.payment_provider_public_catalog
where enabled=true;

grant select on public.public_active_payment_providers to anon, authenticated;

create or replace function public.admin_set_payment_provider_routing(
  p_provider_key text,
  p_display_name text,
  p_supported_currencies text[],
  p_supported_regions text[],
  p_config_public jsonb,
  p_priority integer,
  p_is_default boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_actor uuid := auth.uid();
  v_id uuid;
begin
  if v_actor is null or not public.has_role(v_actor,'super_admin'::public.app_role) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$'
     or p_priority not between 0 and 10000
     or nullif(trim(p_display_name),'') is null
     or jsonb_typeof(coalesce(p_config_public,'{}'::jsonb)) <> 'object'
     or exists(select 1 from unnest(coalesce(p_supported_currencies,'{}'::text[])) c where c !~ '^[A-Z]{3}$')
     or exists(select 1 from unnest(coalesce(p_supported_regions,'{}'::text[])) r where r !~ '^[A-Z]{2}$') then
    raise exception 'invalid_payment_provider_routing_config' using errcode='22023';
  end if;
  update public.service_provider_bindings
  set display_name=trim(p_display_name),
      supported_currencies=coalesce(p_supported_currencies,'{}'::text[]),
      supported_regions=coalesce(p_supported_regions,'{}'::text[]),
      settings=coalesce(settings,'{}'::jsonb)||jsonb_build_object(
        'supported_currencies',coalesce(p_supported_currencies,'{}'::text[]),
        'supported_regions',coalesce(p_supported_regions,'{}'::text[]),
        'display_name',trim(p_display_name),'is_default',p_is_default),
      config_public=coalesce(p_config_public,'{}'::jsonb),
      priority=p_priority,
      is_default=p_is_default,
      updated_at=now(),
      updated_by=v_actor
  where capability='payments' and provider_key=p_provider_key and removed_at is null
  returning id into v_id;
  if v_id is null then raise exception 'payment_provider_not_registered' using errcode='P0002'; end if;
  if p_is_default then
    update public.service_provider_bindings
      set is_default=false, settings=coalesce(settings,'{}'::jsonb)||jsonb_build_object('is_default',false), updated_at=now(), updated_by=v_actor
    where capability='payments' and id<>v_id and (is_default=true or settings->>'is_default'='true');
  end if;
  insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
  values(v_actor,'payment_provider.routing_updated','service_provider',v_id,
    jsonb_build_object('provider_key',p_provider_key,'priority',p_priority,
      'supported_currencies',coalesce(p_supported_currencies,'{}'::text[]),
      'supported_regions',coalesce(p_supported_regions,'{}'::text[]),'is_default',p_is_default));
  return jsonb_build_object('updated',true,'provider_key',p_provider_key,'priority',p_priority);
end;
$function$;

revoke all on function public.admin_set_payment_provider_routing(text,text,text[],text[],jsonb,integer,boolean) from public, anon;
grant execute on function public.admin_set_payment_provider_routing(text,text,text[],text[],jsonb,integer,boolean) to authenticated;

commit;

-- Rollback: drop the view, policy, function and added columns only after
-- confirming no deployed application version depends on this provider metadata.
