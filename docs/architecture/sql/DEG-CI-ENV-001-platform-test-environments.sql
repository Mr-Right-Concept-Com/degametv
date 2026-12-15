-- PROPOSAL ONLY — do not apply to production until rehearsed on the disposable branch.
-- DEG-CI-ENV-001: Admin-managed disposable DB and authenticated E2E configuration.
-- Depends on DEG-BRAND-002 capability tables and Supabase Vault.
-- No plaintext credential values are stored in application tables or audit logs.

begin;

insert into public.platform_capabilities (capability_key, description)
values ('platform.ci_environment.manage',
  'Create, inspect and rotate disposable verification environment configuration.')
on conflict (capability_key) do update
set description = excluded.description, is_active = true;

insert into public.platform_role_capabilities (role, capability_id)
select roles.role, capability.id
from (values ('platform_admin'::public.app_role), ('super_admin'::public.app_role)) roles(role)
cross join public.platform_capabilities capability
where capability.capability_key = 'platform.ci_environment.manage'
on conflict (role, capability_id) do nothing;

create table if not exists public.platform_test_environments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  repository text not null check (repository ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'),
  git_ref text not null check (length(git_ref) between 3 and 255),
  workflow_ref text not null check (length(workflow_ref) between 3 and 512),
  oidc_audience text not null check (oidc_audience ~ '^[A-Za-z0-9._:-]{3,128},
  supabase_url text not null check (supabase_url ~ '^https://[^/]+$'),
  secret_refs jsonb not null default '{}'::jsonb check (jsonb_typeof(secret_refs) = 'object'),
  is_active boolean not null default true,
  version bigint not null default 1 check (version > 0),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (repository, git_ref, workflow_ref)
);

alter table public.platform_test_environments enable row level security;
alter table public.platform_test_environments force row level security;
revoke all on public.platform_test_environments from public, anon, authenticated;
grant select, insert, update, delete on public.platform_test_environments to service_role;

create or replace function public.manage_platform_test_environment(
  p_environment_id uuid,
  p_name text,
  p_repository text,
  p_git_ref text,
  p_workflow_ref text,
  p_oidc_audience text,
  p_supabase_url text,
  p_secrets jsonb,
  p_expected_version bigint,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $$
declare
  v_row public.platform_test_environments%rowtype;
  v_refs jsonb := '{}'::jsonb;
  v_key text;
  v_value text;
  v_ref uuid;
  v_allowed constant text[] := array[
    'publishableKey','databaseUrl','creatorEmail','creatorPassword',
    'adminEmail','adminPassword','identityVerificationId',
    'providerReference','webhookSecret','storefrontHost'
  ];
  v_configured text[] := array[]::text[];
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
     or p_repository !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'
     or p_git_ref is null or length(p_git_ref) not between 3 and 255
     or p_workflow_ref is null or length(p_workflow_ref) not between 3 and 512
     or p_oidc_audience is null or p_oidc_audience !~ '^[A-Za-z0-9._:-]{3,128}
     or p_supabase_url !~ '^https://[^/]+$'
     or p_secrets is null or jsonb_typeof(p_secrets) <> 'object' then
    raise exception 'invalid_test_environment_configuration' using errcode = '22023';
  end if;

  if p_environment_id is null then
    insert into public.platform_test_environments
      (name, repository, git_ref, workflow_ref, oidc_audience, supabase_url, updated_by)
    values (btrim(p_name), btrim(p_repository), btrim(p_git_ref), btrim(p_workflow_ref), btrim(p_oidc_audience), btrim(p_supabase_url), p_actor_id)
    returning * into v_row;
  else
    select * into v_row from public.platform_test_environments
    where id = p_environment_id for update;
    if not found then raise exception 'test_environment_not_found' using errcode = 'P0002'; end if;
    if p_expected_version is null or v_row.version <> p_expected_version then
      raise exception 'test_environment_version_conflict' using errcode = '40001';
    end if;
  end if;

  v_refs := coalesce(v_row.secret_refs, '{}'::jsonb);
  for v_key, v_value in
    select key, value #>> '{}'
    from jsonb_each(p_secrets)
  loop
    if not (v_key = any(v_allowed)) then
      raise exception 'unsupported_test_secret_field: %', v_key using errcode = '22023';
    end if;
    if v_value is null or length(v_value) = 0 or length(v_value) > 12000 or v_value ~ E'[\r\n]' then
      raise exception 'invalid_test_secret_value: %', v_key using errcode = '22023';
    end if;

    v_ref := nullif(v_refs->>v_key, '')::uuid;
    if v_ref is null then
      v_ref := vault.create_secret(v_value, 'platform-test-' || v_row.id::text || '-' || v_key, 'Encrypted disposable CI/E2E environment secret', null);
      v_refs := jsonb_set(v_refs, array[v_key], to_jsonb(v_ref::text), true);
    else
      perform vault.update_secret(v_ref, v_value, 'platform-test-' || v_key, 'Encrypted disposable CI/E2E environment secret', null);
    end if;
    v_configured := array_append(v_configured, v_key);
  end loop;

  if p_environment_id is null then
    update public.platform_test_environments
    set secret_refs = v_refs, updated_at = now()
    where id = v_row.id returning * into v_row;
  else
    update public.platform_test_environments
    set name = btrim(p_name), repository = btrim(p_repository), git_ref = btrim(p_git_ref),
        workflow_ref = btrim(p_workflow_ref), oidc_audience = btrim(p_oidc_audience), supabase_url = btrim(p_supabase_url),
        secret_refs = v_refs, version = version + 1, updated_by = p_actor_id, updated_at = now()
    where id = p_environment_id returning * into v_row;
  end if;

  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_data, new_data)
  values (
    p_actor_id,
    case when p_environment_id is null then 'platform_ci_environment.created' else 'platform_ci_environment.updated' end,
    'platform_ci_environment',
    v_row.id,
    null,
    jsonb_build_object('name', v_row.name, 'repository', v_row.repository,
      'git_ref', v_row.git_ref, 'workflow_ref', v_row.workflow_ref,
      'oidc_audience', v_row.oidc_audience, 'supabase_url', v_row.supabase_url, 'configured_secret_fields',
      (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_refs) as fields(key)),
      'version', v_row.version)
  );

  return jsonb_build_object('id', v_row.id, 'version', v_row.version,
    'configured_secrets', (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_refs) as fields(key)));
end;
$$;

create or replace function public.get_platform_test_environment_status(p_actor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare v_row public.platform_test_environments%rowtype;
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  select * into v_row from public.platform_test_environments
  order by updated_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object(
    'id', v_row.id, 'name', v_row.name,
    'config', jsonb_build_object('repository', v_row.repository, 'ref', v_row.git_ref,
      'workflow', v_row.workflow_ref, 'oidcAudience', v_row.oidc_audience, 'supabaseUrl', v_row.supabase_url),
    'configuredSecrets', (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_row.secret_refs) as fields(key)),
    'version', v_row.version, 'isActive', v_row.is_active, 'updatedAt', v_row.updated_at
  );
end;
$$;

create or replace function public.get_platform_ci_environment(
  p_repository text,
  p_git_ref text,
  p_workflow_ref text
)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $$
  select jsonb_build_object(
    'id', e.id,
    'supabaseUrl', e.supabase_url,
    'oidcAudience', e.oidc_audience,
    'secrets', coalesce((
      select jsonb_object_agg(k.key, s.decrypted_secret)
      from jsonb_each_text(e.secret_refs) k
      join vault.decrypted_secrets s on s.id = k.value::uuid
    ), '{}'::jsonb)
  )
  from public.platform_test_environments e
  where e.repository = p_repository
    and e.git_ref = p_git_ref
    and e.workflow_ref = p_workflow_ref
    and e.is_active = true
  limit 1;
$$;

revoke all on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid) from public, anon, authenticated;
revoke all on function public.get_platform_test_environment_status(uuid) from public, anon, authenticated;
revoke all on function public.get_platform_ci_environment(text,text,text) from public, anon, authenticated;
grant execute on function public.manage_platform_test_environment(uuid,text,text,text,text,text,jsonb,bigint,uuid) to service_role;
grant execute on function public.get_platform_test_environment_status(uuid) to service_role;
grant execute on function public.get_platform_ci_environment(text,text,text) to service_role;

commit;
),
  supabase_url text not null check (supabase_url ~ '^https://[^/]+$'),
  secret_refs jsonb not null default '{}'::jsonb check (jsonb_typeof(secret_refs) = 'object'),
  is_active boolean not null default true,
  version bigint not null default 1 check (version > 0),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (repository, git_ref, workflow_ref)
);

alter table public.platform_test_environments enable row level security;
alter table public.platform_test_environments force row level security;
revoke all on public.platform_test_environments from public, anon, authenticated;
grant select, insert, update, delete on public.platform_test_environments to service_role;

create or replace function public.manage_platform_test_environment(
  p_environment_id uuid,
  p_name text,
  p_repository text,
  p_git_ref text,
  p_workflow_ref text,
  p_oidc_audience text,
  p_supabase_url text,
  p_secrets jsonb,
  p_expected_version bigint,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $$
declare
  v_row public.platform_test_environments%rowtype;
  v_refs jsonb := '{}'::jsonb;
  v_key text;
  v_value text;
  v_ref uuid;
  v_allowed constant text[] := array[
    'publishableKey','databaseUrl','creatorEmail','creatorPassword',
    'adminEmail','adminPassword','identityVerificationId',
    'providerReference','webhookSecret'
  ];
  v_configured text[] := array[]::text[];
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
     or p_repository !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'
     or p_git_ref is null or length(p_git_ref) not between 3 and 255
     or p_workflow_ref is null or length(p_workflow_ref) not between 3 and 512
     or p_oidc_audience is null or length(p_oidc_audience) not between 3 and 128
     or p_supabase_url !~ '^https://[^/]+$'
     or p_secrets is null or jsonb_typeof(p_secrets) <> 'object' then
    raise exception 'invalid_test_environment_configuration' using errcode = '22023';
  end if;

  if p_environment_id is null then
    insert into public.platform_test_environments
      (name, repository, git_ref, workflow_ref, oidc_audience, supabase_url, updated_by)
    values (btrim(p_name), btrim(p_repository), btrim(p_git_ref), btrim(p_workflow_ref), btrim(p_oidc_audience), btrim(p_supabase_url), p_actor_id)
    returning * into v_row;
  else
    select * into v_row from public.platform_test_environments
    where id = p_environment_id for update;
    if not found then raise exception 'test_environment_not_found' using errcode = 'P0002'; end if;
    if p_expected_version is null or v_row.version <> p_expected_version then
      raise exception 'test_environment_version_conflict' using errcode = '40001';
    end if;
  end if;

  v_refs := coalesce(v_row.secret_refs, '{}'::jsonb);
  for v_key, v_value in
    select key, value #>> '{}'
    from jsonb_each(p_secrets)
  loop
    if not (v_key = any(v_allowed)) then
      raise exception 'unsupported_test_secret_field: %', v_key using errcode = '22023';
    end if;
    if v_value is null or length(v_value) = 0 or length(v_value) > 12000 or v_value ~ E'[\r\n]' then
      raise exception 'invalid_test_secret_value: %', v_key using errcode = '22023';
    end if;

    v_ref := nullif(v_refs->>v_key, '')::uuid;
    if v_ref is null then
      v_ref := vault.create_secret(v_value, 'platform-test-' || v_key, 'Encrypted disposable CI/E2E environment secret', null);
      v_refs := jsonb_set(v_refs, array[v_key], to_jsonb(v_ref::text), true);
    else
      perform vault.update_secret(v_ref, v_value, 'platform-test-' || v_key, 'Encrypted disposable CI/E2E environment secret', null);
    end if;
    v_configured := array_append(v_configured, v_key);
  end loop;

  if p_environment_id is null then
    update public.platform_test_environments
    set secret_refs = v_refs, updated_at = now()
    where id = v_row.id returning * into v_row;
  else
    update public.platform_test_environments
    set name = btrim(p_name), repository = btrim(p_repository), git_ref = btrim(p_git_ref),
        workflow_ref = btrim(p_workflow_ref), oidc_audience = btrim(p_oidc_audience), supabase_url = btrim(p_supabase_url),
        secret_refs = v_refs, version = version + 1, updated_by = p_actor_id, updated_at = now()
    where id = p_environment_id returning * into v_row;
  end if;

  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_data, new_data)
  values (
    p_actor_id,
    case when p_environment_id is null then 'platform_ci_environment.created' else 'platform_ci_environment.updated' end,
    'platform_ci_environment',
    v_row.id,
    null,
    jsonb_build_object('name', v_row.name, 'repository', v_row.repository,
      'git_ref', v_row.git_ref, 'workflow_ref', v_row.workflow_ref,
      'oidc_audience', v_row.oidc_audience, 'supabase_url', v_row.supabase_url, 'configured_secret_fields',
      (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_refs) as fields(key)),
      'version', v_row.version)
  );

  return jsonb_build_object('id', v_row.id, 'version', v_row.version,
    'configured_secrets', (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_refs) as fields(key)));
end;
$$;

create or replace function public.get_platform_test_environment_status(p_actor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare v_row public.platform_test_environments%rowtype;
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  select * into v_row from public.platform_test_environments
  order by updated_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object(
    'id', v_row.id, 'name', v_row.name,
    'config', jsonb_build_object('repository', v_row.repository, 'ref', v_row.git_ref,
      'workflow', v_row.workflow_ref, 'oidcAudience', v_row.oidc_audience, 'supabaseUrl', v_row.supabase_url),
    'configuredSecrets', (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_row.secret_refs) as fields(key)),
    'version', v_row.version, 'isActive', v_row.is_active, 'updatedAt', v_row.updated_at
  );
end;
$$;

create or replace function public.get_platform_ci_environment(
  p_repository text,
  p_git_ref text,
  p_workflow_ref text
)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $$
  select jsonb_build_object(
    'id', e.id,
    'supabaseUrl', e.supabase_url,
    'oidcAudience', e.oidc_audience,
    'secrets', coalesce((
      select jsonb_object_agg(k.key, s.decrypted_secret)
      from jsonb_each_text(e.secret_refs) k
      join vault.decrypted_secrets s on s.id = k.value::uuid
    ), '{}'::jsonb)
  )
  from public.platform_test_environments e
  where e.repository = p_repository
    and e.git_ref = p_git_ref
    and e.workflow_ref = p_workflow_ref
    and e.is_active = true
  limit 1;
$$;

revoke all on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid) from public, anon, authenticated;
revoke all on function public.get_platform_test_environment_status(uuid) from public, anon, authenticated;
revoke all on function public.get_platform_ci_environment(text,text,text) from public, anon, authenticated;
grant execute on function public.manage_platform_test_environment(uuid,text,text,text,text,text,jsonb,bigint,uuid) to service_role;
grant execute on function public.get_platform_test_environment_status(uuid) to service_role;
grant execute on function public.get_platform_ci_environment(text,text,text) to service_role;

commit;

     or p_supabase_url !~ '^https://[^/]+$'
     or p_secrets is null or jsonb_typeof(p_secrets) <> 'object' then
    raise exception 'invalid_test_environment_configuration' using errcode = '22023';
  end if;

  if p_environment_id is null then
    insert into public.platform_test_environments
      (name, repository, git_ref, workflow_ref, oidc_audience, supabase_url, updated_by)
    values (btrim(p_name), btrim(p_repository), btrim(p_git_ref), btrim(p_workflow_ref), btrim(p_oidc_audience), btrim(p_supabase_url), p_actor_id)
    returning * into v_row;
  else
    select * into v_row from public.platform_test_environments
    where id = p_environment_id for update;
    if not found then raise exception 'test_environment_not_found' using errcode = 'P0002'; end if;
    if p_expected_version is null or v_row.version <> p_expected_version then
      raise exception 'test_environment_version_conflict' using errcode = '40001';
    end if;
  end if;

  v_refs := coalesce(v_row.secret_refs, '{}'::jsonb);
  for v_key, v_value in
    select key, value #>> '{}'
    from jsonb_each(p_secrets)
  loop
    if not (v_key = any(v_allowed)) then
      raise exception 'unsupported_test_secret_field: %', v_key using errcode = '22023';
    end if;
    if v_value is null or length(v_value) = 0 or length(v_value) > 12000 or v_value ~ E'[\r\n]' then
      raise exception 'invalid_test_secret_value: %', v_key using errcode = '22023';
    end if;

    v_ref := nullif(v_refs->>v_key, '')::uuid;
    if v_ref is null then
      v_ref := vault.create_secret(v_value, 'platform-test-' || v_key, 'Encrypted disposable CI/E2E environment secret', null);
      v_refs := jsonb_set(v_refs, array[v_key], to_jsonb(v_ref::text), true);
    else
      perform vault.update_secret(v_ref, v_value, 'platform-test-' || v_key, 'Encrypted disposable CI/E2E environment secret', null);
    end if;
    v_configured := array_append(v_configured, v_key);
  end loop;

  if p_environment_id is null then
    update public.platform_test_environments
    set secret_refs = v_refs, updated_at = now()
    where id = v_row.id returning * into v_row;
  else
    update public.platform_test_environments
    set name = btrim(p_name), repository = btrim(p_repository), git_ref = btrim(p_git_ref),
        workflow_ref = btrim(p_workflow_ref), oidc_audience = btrim(p_oidc_audience), supabase_url = btrim(p_supabase_url),
        secret_refs = v_refs, version = version + 1, updated_by = p_actor_id, updated_at = now()
    where id = p_environment_id returning * into v_row;
  end if;

  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_data, new_data)
  values (
    p_actor_id,
    case when p_environment_id is null then 'platform_ci_environment.created' else 'platform_ci_environment.updated' end,
    'platform_ci_environment',
    v_row.id,
    null,
    jsonb_build_object('name', v_row.name, 'repository', v_row.repository,
      'git_ref', v_row.git_ref, 'workflow_ref', v_row.workflow_ref,
      'oidc_audience', v_row.oidc_audience, 'supabase_url', v_row.supabase_url, 'configured_secret_fields',
      (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_refs) as fields(key)),
      'version', v_row.version)
  );

  return jsonb_build_object('id', v_row.id, 'version', v_row.version,
    'configured_secrets', (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_refs) as fields(key)));
end;
$$;

create or replace function public.get_platform_test_environment_status(p_actor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare v_row public.platform_test_environments%rowtype;
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  select * into v_row from public.platform_test_environments
  order by updated_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object(
    'id', v_row.id, 'name', v_row.name,
    'config', jsonb_build_object('repository', v_row.repository, 'ref', v_row.git_ref,
      'workflow', v_row.workflow_ref, 'oidcAudience', v_row.oidc_audience, 'supabaseUrl', v_row.supabase_url),
    'configuredSecrets', (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_row.secret_refs) as fields(key)),
    'version', v_row.version, 'isActive', v_row.is_active, 'updatedAt', v_row.updated_at
  );
end;
$$;

create or replace function public.get_platform_ci_environment(
  p_repository text,
  p_git_ref text,
  p_workflow_ref text
)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $$
  select jsonb_build_object(
    'id', e.id,
    'supabaseUrl', e.supabase_url,
    'oidcAudience', e.oidc_audience,
    'secrets', coalesce((
      select jsonb_object_agg(k.key, s.decrypted_secret)
      from jsonb_each_text(e.secret_refs) k
      join vault.decrypted_secrets s on s.id = k.value::uuid
    ), '{}'::jsonb)
  )
  from public.platform_test_environments e
  where e.repository = p_repository
    and e.git_ref = p_git_ref
    and e.workflow_ref = p_workflow_ref
    and e.is_active = true
  limit 1;
$$;

revoke all on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid) from public, anon, authenticated;
revoke all on function public.get_platform_test_environment_status(uuid) from public, anon, authenticated;
revoke all on function public.get_platform_ci_environment(text,text,text) from public, anon, authenticated;
grant execute on function public.manage_platform_test_environment(uuid,text,text,text,text,text,jsonb,bigint,uuid) to service_role;
grant execute on function public.get_platform_test_environment_status(uuid) to service_role;
grant execute on function public.get_platform_ci_environment(text,text,text) to service_role;

commit;
),
  supabase_url text not null check (supabase_url ~ '^https://[^/]+$'),
  secret_refs jsonb not null default '{}'::jsonb check (jsonb_typeof(secret_refs) = 'object'),
  is_active boolean not null default true,
  version bigint not null default 1 check (version > 0),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (repository, git_ref, workflow_ref)
);

alter table public.platform_test_environments enable row level security;
alter table public.platform_test_environments force row level security;
revoke all on public.platform_test_environments from public, anon, authenticated;
grant select, insert, update, delete on public.platform_test_environments to service_role;

create or replace function public.manage_platform_test_environment(
  p_environment_id uuid,
  p_name text,
  p_repository text,
  p_git_ref text,
  p_workflow_ref text,
  p_oidc_audience text,
  p_supabase_url text,
  p_secrets jsonb,
  p_expected_version bigint,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $$
declare
  v_row public.platform_test_environments%rowtype;
  v_refs jsonb := '{}'::jsonb;
  v_key text;
  v_value text;
  v_ref uuid;
  v_allowed constant text[] := array[
    'publishableKey','databaseUrl','creatorEmail','creatorPassword',
    'adminEmail','adminPassword','identityVerificationId',
    'providerReference','webhookSecret'
  ];
  v_configured text[] := array[]::text[];
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
     or p_repository !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'
     or p_git_ref is null or length(p_git_ref) not between 3 and 255
     or p_workflow_ref is null or length(p_workflow_ref) not between 3 and 512
     or p_oidc_audience is null or length(p_oidc_audience) not between 3 and 128
     or p_supabase_url !~ '^https://[^/]+$'
     or p_secrets is null or jsonb_typeof(p_secrets) <> 'object' then
    raise exception 'invalid_test_environment_configuration' using errcode = '22023';
  end if;

  if p_environment_id is null then
    insert into public.platform_test_environments
      (name, repository, git_ref, workflow_ref, oidc_audience, supabase_url, updated_by)
    values (btrim(p_name), btrim(p_repository), btrim(p_git_ref), btrim(p_workflow_ref), btrim(p_oidc_audience), btrim(p_supabase_url), p_actor_id)
    returning * into v_row;
  else
    select * into v_row from public.platform_test_environments
    where id = p_environment_id for update;
    if not found then raise exception 'test_environment_not_found' using errcode = 'P0002'; end if;
    if p_expected_version is null or v_row.version <> p_expected_version then
      raise exception 'test_environment_version_conflict' using errcode = '40001';
    end if;
  end if;

  v_refs := coalesce(v_row.secret_refs, '{}'::jsonb);
  for v_key, v_value in
    select key, value #>> '{}'
    from jsonb_each(p_secrets)
  loop
    if not (v_key = any(v_allowed)) then
      raise exception 'unsupported_test_secret_field: %', v_key using errcode = '22023';
    end if;
    if v_value is null or length(v_value) = 0 or length(v_value) > 12000 or v_value ~ E'[\r\n]' then
      raise exception 'invalid_test_secret_value: %', v_key using errcode = '22023';
    end if;

    v_ref := nullif(v_refs->>v_key, '')::uuid;
    if v_ref is null then
      v_ref := vault.create_secret(v_value, 'platform-test-' || v_key, 'Encrypted disposable CI/E2E environment secret', null);
      v_refs := jsonb_set(v_refs, array[v_key], to_jsonb(v_ref::text), true);
    else
      perform vault.update_secret(v_ref, v_value, 'platform-test-' || v_key, 'Encrypted disposable CI/E2E environment secret', null);
    end if;
    v_configured := array_append(v_configured, v_key);
  end loop;

  if p_environment_id is null then
    update public.platform_test_environments
    set secret_refs = v_refs, updated_at = now()
    where id = v_row.id returning * into v_row;
  else
    update public.platform_test_environments
    set name = btrim(p_name), repository = btrim(p_repository), git_ref = btrim(p_git_ref),
        workflow_ref = btrim(p_workflow_ref), oidc_audience = btrim(p_oidc_audience), supabase_url = btrim(p_supabase_url),
        secret_refs = v_refs, version = version + 1, updated_by = p_actor_id, updated_at = now()
    where id = p_environment_id returning * into v_row;
  end if;

  insert into public.audit_logs(user_id, action, entity_type, entity_id, old_data, new_data)
  values (
    p_actor_id,
    case when p_environment_id is null then 'platform_ci_environment.created' else 'platform_ci_environment.updated' end,
    'platform_ci_environment',
    v_row.id,
    null,
    jsonb_build_object('name', v_row.name, 'repository', v_row.repository,
      'git_ref', v_row.git_ref, 'workflow_ref', v_row.workflow_ref,
      'oidc_audience', v_row.oidc_audience, 'supabase_url', v_row.supabase_url, 'configured_secret_fields',
      (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_refs) as fields(key)),
      'version', v_row.version)
  );

  return jsonb_build_object('id', v_row.id, 'version', v_row.version,
    'configured_secrets', (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_refs) as fields(key)));
end;
$$;

create or replace function public.get_platform_test_environment_status(p_actor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare v_row public.platform_test_environments%rowtype;
begin
  if p_actor_id is null or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;
  select * into v_row from public.platform_test_environments
  order by updated_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object(
    'id', v_row.id, 'name', v_row.name,
    'config', jsonb_build_object('repository', v_row.repository, 'ref', v_row.git_ref,
      'workflow', v_row.workflow_ref, 'oidcAudience', v_row.oidc_audience, 'supabaseUrl', v_row.supabase_url),
    'configuredSecrets', (select coalesce(jsonb_agg(key), '[]'::jsonb) from jsonb_object_keys(v_row.secret_refs) as fields(key)),
    'version', v_row.version, 'isActive', v_row.is_active, 'updatedAt', v_row.updated_at
  );
end;
$$;

create or replace function public.get_platform_ci_environment(
  p_repository text,
  p_git_ref text,
  p_workflow_ref text
)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $$
  select jsonb_build_object(
    'id', e.id,
    'supabaseUrl', e.supabase_url,
    'oidcAudience', e.oidc_audience,
    'secrets', coalesce((
      select jsonb_object_agg(k.key, s.decrypted_secret)
      from jsonb_each_text(e.secret_refs) k
      join vault.decrypted_secrets s on s.id = k.value::uuid
    ), '{}'::jsonb)
  )
  from public.platform_test_environments e
  where e.repository = p_repository
    and e.git_ref = p_git_ref
    and e.workflow_ref = p_workflow_ref
    and e.is_active = true
  limit 1;
$$;

revoke all on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid) from public, anon, authenticated;
revoke all on function public.get_platform_test_environment_status(uuid) from public, anon, authenticated;
revoke all on function public.get_platform_ci_environment(text,text,text) from public, anon, authenticated;
grant execute on function public.manage_platform_test_environment(uuid,text,text,text,text,text,jsonb,bigint,uuid) to service_role;
grant execute on function public.get_platform_test_environment_status(uuid) to service_role;
grant execute on function public.get_platform_ci_environment(text,text,text) to service_role;

commit;
