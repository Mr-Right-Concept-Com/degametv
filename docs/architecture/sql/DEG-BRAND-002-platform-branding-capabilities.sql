-- PROPOSAL ONLY — forward-only SQL; not a Supabase migration and not applied.
-- DEG-BRAND-002: UUID capability-backed, renameable platform branding.
--
-- This proposal must be rehearsed against a disposable database before creating
-- a timestamped migration. It does not repair or rewrite historical migrations.
--
-- Platform admins receive all platform-branding CRUD capabilities. Super admins
-- retain the same capabilities. Tenant/licensee admins receive none by default.
-- Branding records and capability grants use UUID identifiers; stable capability
-- keys are namespaced contracts, not provider/vendor identifiers.

begin;

alter table public.platform_branding_registry
  add column if not exists id uuid default gen_random_uuid();

update public.platform_branding_registry
set id = gen_random_uuid()
where id is null;

alter table public.platform_branding_registry
  alter column id set not null;

create unique index if not exists platform_branding_registry_id_uidx
  on public.platform_branding_registry(id);

create table if not exists public.platform_capabilities (
  id uuid primary key default gen_random_uuid(),
  capability_key text not null unique,
  description text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint platform_capabilities_key_format
    check (capability_key ~ '^[a-z][a-z0-9]*(\.[a-z][a-z0-9_]*)+$')
);

create table if not exists public.platform_role_capabilities (
  id uuid primary key default gen_random_uuid(),
  role public.app_role not null,
  capability_id uuid not null references public.platform_capabilities(id) on delete restrict,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (role, capability_id)
);

insert into public.platform_capabilities (capability_key, description)
values
  ('platform.branding.read', 'Read platform brand profiles and public identity configuration.'),
  ('platform.branding.create', 'Create platform brand profiles.'),
  ('platform.branding.update', 'Rename the platform and update brand identity, theme, assets and domain metadata.'),
  ('platform.branding.delete', 'Delete non-default platform brand profiles.')
on conflict (capability_key) do update
set description = excluded.description, is_active = true;

insert into public.platform_role_capabilities (role, capability_id)
select roles.role, capabilities.id
from (values ('platform_admin'::public.app_role), ('super_admin'::public.app_role)) as roles(role)
cross join public.platform_capabilities capabilities
where capabilities.capability_key in (
  'platform.branding.read',
  'platform.branding.create',
  'platform.branding.update',
  'platform.branding.delete'
)
on conflict (role, capability_id) do nothing;

alter table public.platform_capabilities enable row level security;
alter table public.platform_capabilities force row level security;
alter table public.platform_role_capabilities enable row level security;
alter table public.platform_role_capabilities force row level security;

revoke all on public.platform_capabilities from public, anon, authenticated;
revoke all on public.platform_role_capabilities from public, anon, authenticated;
grant select, insert, update, delete on public.platform_capabilities to service_role;
grant select, insert, update, delete on public.platform_role_capabilities to service_role;

create or replace function public.has_platform_capability(
  p_actor_id uuid,
  p_capability_key text
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.platform_role_capabilities rc on rc.role = ur.role
    join public.platform_capabilities c on c.id = rc.capability_id
    where ur.user_id = p_actor_id
      and c.capability_key = p_capability_key
      and c.is_active
  );
$$;
revoke all on function public.has_platform_capability(uuid, text) from public, anon, authenticated;
grant execute on function public.has_platform_capability(uuid, text) to service_role;

create or replace function public.create_platform_branding(
  p_brand_key text,
  p_brand_config jsonb,
  p_is_public boolean,
  p_actor_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_row public.platform_branding_registry%rowtype;
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.branding.create') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  if p_brand_key !~ '^[a-z][a-z0-9._-]{1,95}$' or p_brand_config is null
     or jsonb_typeof(p_brand_config) <> 'object'
     or p_reason is null or length(btrim(p_reason)) < 3 then
    raise exception 'invalid_branding_payload' using errcode = '22023';
  end if;

  if p_is_public and exists (
    select 1
    from public.platform_branding_registry existing
    cross join lateral unnest(array[
      nullif(lower(btrim(existing.brand_config->>'customDomain')), ''),
      nullif(lower(btrim(existing.brand_config->>'controlDomain')), ''),
      nullif(lower(btrim(existing.brand_config->>'releaseDomain')), '')
    ]) as current_domain(domain)
    cross join lateral unnest(array[
      nullif(lower(btrim(p_brand_config->>'customDomain')), ''),
      nullif(lower(btrim(p_brand_config->>'controlDomain')), ''),
      nullif(lower(btrim(p_brand_config->>'releaseDomain')), '')
    ]) as incoming_domain(domain)
    where existing.is_public
      and existing.brand_key <> p_brand_key
      and current_domain.domain = incoming_domain.domain
  ) then
    raise exception 'branding_domain_already_assigned' using errcode = '23505';
  end if;

  insert into public.platform_branding_registry
    (brand_key, brand_config, is_public, version, updated_by, updated_at)
  values
    (p_brand_key, p_brand_config, p_is_public, 1, p_actor_id, now())
  returning * into v_row;

  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_data, new_data)
  values (p_actor_id, 'platform_branding.created', 'platform_branding', v_row.id, null,
    jsonb_build_object('brand_key', p_brand_key, 'brand_config', p_brand_config,
      'is_public', p_is_public, 'version', v_row.version, 'reason', p_reason));

  return to_jsonb(v_row);
end;
$$;

create or replace function public.update_platform_branding(
  p_brand_key text,
  p_brand_config jsonb,
  p_is_public boolean,
  p_expected_version integer,
  p_actor_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_row public.platform_branding_registry%rowtype; v_previous jsonb;
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.branding.update') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  if p_brand_key !~ '^[a-z][a-z0-9._-]{1,95}$' or p_brand_config is null
     or jsonb_typeof(p_brand_config) <> 'object'
     or p_reason is null or length(btrim(p_reason)) < 3 then
    raise exception 'invalid_branding_payload' using errcode = '22023';
  end if;

  select * into v_row from public.platform_branding_registry
  where brand_key = p_brand_key for update;
  if not found then raise exception 'branding_record_not_found' using errcode = 'P0002'; end if;
  if v_row.version <> p_expected_version then
    raise exception 'branding_version_conflict' using errcode = '40001';
  end if;

  if p_is_public and exists (
    select 1
    from public.platform_branding_registry existing
    cross join lateral unnest(array[
      nullif(lower(btrim(existing.brand_config->>'customDomain')), ''),
      nullif(lower(btrim(existing.brand_config->>'controlDomain')), ''),
      nullif(lower(btrim(existing.brand_config->>'releaseDomain')), '')
    ]) as current_domain(domain)
    cross join lateral unnest(array[
      nullif(lower(btrim(p_brand_config->>'customDomain')), ''),
      nullif(lower(btrim(p_brand_config->>'controlDomain')), ''),
      nullif(lower(btrim(p_brand_config->>'releaseDomain')), '')
    ]) as incoming_domain(domain)
    where existing.is_public
      and existing.brand_key <> p_brand_key
      and current_domain.domain = incoming_domain.domain
  ) then
    raise exception 'branding_domain_already_assigned' using errcode = '23505';
  end if;

  v_previous := jsonb_build_object('brand_config', v_row.brand_config,
    'is_public', v_row.is_public, 'version', v_row.version);

  update public.platform_branding_registry
  set brand_config = p_brand_config, is_public = p_is_public,
      version = v_row.version + 1, updated_by = p_actor_id, updated_at = now()
  where brand_key = p_brand_key
  returning * into v_row;

  -- Keep the existing domain-settings reader compatible while the app migrates
  -- to the canonical branding registry.
  if p_brand_key = 'platform.default'
     and (p_brand_config ? 'controlDomain' or p_brand_config ? 'releaseDomain') then
    insert into public.platform_settings(setting_key, setting_value, description, is_public, updated_at)
    values (
      'domain_settings',
      jsonb_build_object(
        'controlDomain', coalesce(p_brand_config->>'controlDomain', ''),
        'releaseDomain', coalesce(p_brand_config->>'releaseDomain', '')
      ),
      'Compatibility projection from the canonical platform branding registry.',
      true,
      now()
    )
    on conflict (setting_key) do update
      set setting_value = excluded.setting_value,
          description = excluded.description,
          is_public = true,
          updated_at = now();
  end if;

  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_data, new_data)
  values (p_actor_id, 'platform_branding.updated', 'platform_branding', v_row.id, v_previous,
    jsonb_build_object('brand_key', p_brand_key, 'brand_config', p_brand_config,
      'is_public', p_is_public, 'version', v_row.version, 'reason', p_reason));

  return to_jsonb(v_row);
end;
$$;

create or replace function public.delete_platform_branding(
  p_brand_key text,
  p_expected_version integer,
  p_actor_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_row public.platform_branding_registry%rowtype;
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.branding.delete') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  if p_brand_key = 'platform.default' then
    raise exception 'default_branding_cannot_be_deleted' using errcode = '22023';
  end if;
  if p_reason is null or length(btrim(p_reason)) < 3 then
    raise exception 'branding_change_reason_required' using errcode = '22023';
  end if;

  select * into v_row from public.platform_branding_registry
  where brand_key = p_brand_key for update;
  if not found then raise exception 'branding_record_not_found' using errcode = 'P0002'; end if;
  if v_row.version <> p_expected_version then
    raise exception 'branding_version_conflict' using errcode = '40001';
  end if;

  delete from public.platform_branding_registry where brand_key = p_brand_key;
  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_data, new_data)
  values (p_actor_id, 'platform_branding.deleted', 'platform_branding', v_row.id,
    jsonb_build_object('brand_key', v_row.brand_key, 'brand_config', v_row.brand_config,
      'is_public', v_row.is_public, 'version', v_row.version, 'reason', p_reason), null);
  return jsonb_build_object('deleted', true, 'id', v_row.id, 'brand_key', v_row.brand_key);
end;
$$;

revoke all on function public.create_platform_branding(text, jsonb, boolean, uuid, text) from public, anon, authenticated;
revoke all on function public.update_platform_branding(text, jsonb, boolean, integer, uuid, text) from public, anon, authenticated;
revoke all on function public.delete_platform_branding(text, integer, uuid, text) from public, anon, authenticated;
grant execute on function public.create_platform_branding(text, jsonb, boolean, uuid, text) to service_role;
grant execute on function public.update_platform_branding(text, jsonb, boolean, integer, uuid, text) to service_role;
grant execute on function public.delete_platform_branding(text, integer, uuid, text) to service_role;

commit;
