-- PROPOSAL ONLY. Rehearse on a disposable database before creating a timestamped migration.
-- DEG-CI-ENV-001: platform-admin-managed test environment and GitHub OIDC secret delivery.
-- Depends on DEG-BRAND-002 capability tables and Supabase Vault.
-- All credentials are encrypted in Vault; this table stores only UUID references.

begin;

insert into public.platform_capabilities (capability_key, description)
values (
  'platform.ci_environment.manage',
  'Create, inspect and rotate disposable verification environment configuration.'
)
on conflict (capability_key) do update
set description = excluded.description, is_active = true;

insert into public.platform_role_capabilities (role, capability_id)
select roles.role, capability.id
from (values
  ('platform_admin'::public.app_role),
  ('super_admin'::public.app_role)
) as roles(role)
cross join public.platform_capabilities as capability
where capability.capability_key = 'platform.ci_environment.manage'
on conflict (role, capability_id) do nothing;

create table if not exists public.platform_test_environments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  repository text not null check (repository ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'),
  git_ref text not null check (length(git_ref) between 3 and 255 and git_ref !~ '[[:space:]]'),
  workflow_ref text not null check (length(workflow_ref) between 3 and 512 and workflow_ref !~ '[[:space:]]'),
  oidc_audience text not null check (oidc_audience ~ '^[A-Za-z0-9._:-]{3,128}$'),
  supabase_url text not null check (supabase_url ~ '^https://[^/@]+$'),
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

create or replace function public.platform_secret_adapter_store(
  p_secret text,
  p_name text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $function$
declare
  v_reference uuid;
begin
  if p_secret is null or length(p_secret) = 0 or length(p_secret) > 12000
     or p_secret ~ E'[\\r\\n]' then
    raise exception 'invalid_secret_value' using errcode = '22023';
  end if;
  v_reference := vault.create_secret(p_secret, p_name, 'Platform-managed encrypted test secret', null);
  return jsonb_build_object('adapter_key', 'vault', 'reference_id', v_reference);
end;
$function$;

create or replace function public.platform_secret_adapter_update(
  p_reference jsonb,
  p_secret text,
  p_name text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $function$
begin
  if p_reference->>'adapter_key' <> 'vault'
     or (p_reference->>'reference_id') !~ '^[0-9a-f-]{36}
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
as $function$
declare
  v_row public.platform_test_environments%rowtype;
  v_old_config jsonb;
  v_refs jsonb := '{}'::jsonb;
  v_key text;
  v_value text;
  v_ref jsonb;
  v_allowed constant text[] := array[
    'publishableKey', 'databaseUrl', 'creatorEmail', 'creatorPassword',
    'adminEmail', 'adminPassword', 'identityVerificationId',
    'providerReference', 'webhookSecret', 'storefrontHost'
  ];
begin
  if p_actor_id is null
     or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;

  if p_name is null or length(btrim(p_name)) not between 2 and 120
     or p_repository is null or p_repository !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'
     or p_git_ref is null or length(p_git_ref) not between 3 and 255 or p_git_ref ~ '[[:space:]]'
     or p_workflow_ref is null or length(p_workflow_ref) not between 3 and 512 or p_workflow_ref ~ '[[:space:]]'
     or p_oidc_audience is null or p_oidc_audience !~ '^[A-Za-z0-9._:-]{3,128}$'
     or p_supabase_url is null or p_supabase_url !~ '^https://[^/@]+$'
     or p_secrets is null or jsonb_typeof(p_secrets) <> 'object' then
    raise exception 'invalid_test_environment_configuration' using errcode = '22023';
  end if;

  if p_environment_id is null then
    insert into public.platform_test_environments (
      name, repository, git_ref, workflow_ref, oidc_audience, supabase_url, updated_by
    )
    values (
      btrim(p_name), btrim(p_repository), btrim(p_git_ref), btrim(p_workflow_ref),
      btrim(p_oidc_audience), btrim(p_supabase_url), p_actor_id
    )
    returning * into v_row;
  else
    select * into v_row
    from public.platform_test_environments
    where id = p_environment_id
    for update;

    if not found then
      raise exception 'test_environment_not_found' using errcode = 'P0002';
    end if;
    if p_expected_version is null or v_row.version <> p_expected_version then
      raise exception 'test_environment_version_conflict' using errcode = '40001';
    end if;

    v_old_config := jsonb_build_object(
      'name', v_row.name, 'repository', v_row.repository, 'git_ref', v_row.git_ref,
      'workflow_ref', v_row.workflow_ref, 'oidc_audience', v_row.oidc_audience,
      'supabase_url', v_row.supabase_url, 'version', v_row.version
    );
  end if;

  v_refs := coalesce(v_row.secret_refs, '{}'::jsonb);
  for v_key, v_value in
    select entry.key, entry.value #>> '{}'
    from jsonb_each(p_secrets) as entry(key, value)
  loop
    if not (v_key = any(v_allowed)) then
      raise exception 'unsupported_test_secret_field: %', v_key using errcode = '22023';
    end if;
    if v_value is null or length(v_value) = 0 or length(v_value) > 12000
       or v_value ~ E'[\r\n]' then
      raise exception 'invalid_test_secret_value: %', v_key using errcode = '22023';
    end if;

    v_ref := v_refs -> v_key;
    if v_ref is null or v_ref = 'null'::jsonb then
      v_ref := public.platform_secret_adapter_store(
        v_value,
        'platform-test-' || v_row.id::text || '-' || v_key
      );
      v_refs := jsonb_set(v_refs, array[v_key], v_ref, true);
    else
      perform public.platform_secret_adapter_update(
        v_ref,
        v_value,
        'platform-test-' || v_row.id::text || '-' || v_key
      );
    end if;
  end loop;

  if p_environment_id is null then
    update public.platform_test_environments
    set secret_refs = v_refs, updated_at = now()
    where id = v_row.id
    returning * into v_row;
  else
    update public.platform_test_environments
    set name = btrim(p_name),
        repository = btrim(p_repository),
        git_ref = btrim(p_git_ref),
        workflow_ref = btrim(p_workflow_ref),
        oidc_audience = btrim(p_oidc_audience),
        supabase_url = btrim(p_supabase_url),
        secret_refs = v_refs,
        version = version + 1,
        updated_by = p_actor_id,
        updated_at = now()
    where id = p_environment_id
    returning * into v_row;
  end if;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, old_data, new_data
  )
  values (
    p_actor_id,
    case when p_environment_id is null
      then 'platform_ci_environment.created'
      else 'platform_ci_environment.updated'
    end,
    'platform_ci_environment',
    v_row.id,
    v_old_config,
    jsonb_build_object(
      'name', v_row.name,
      'repository', v_row.repository,
      'git_ref', v_row.git_ref,
      'workflow_ref', v_row.workflow_ref,
      'oidc_audience', v_row.oidc_audience,
      'supabase_url', v_row.supabase_url,
      'configured_secret_fields',
        (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
         from jsonb_object_keys(v_refs) as fields(key)),
      'version', v_row.version
    )
  );

  return jsonb_build_object(
    'id', v_row.id,
    'version', v_row.version,
    'configured_secrets',
      (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
       from jsonb_object_keys(v_refs) as fields(key))
  );
end;
$function$;

create or replace function public.get_platform_test_environment_status(p_actor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_row public.platform_test_environments%rowtype;
begin
  if p_actor_id is null
     or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;

  select * into v_row
  from public.platform_test_environments
  order by updated_at desc
  limit 1;

  if not found then return null; end if;

  return jsonb_build_object(
    'id', v_row.id,
    'name', v_row.name,
    'config', jsonb_build_object(
      'repository', v_row.repository,
      'ref', v_row.git_ref,
      'workflow', v_row.workflow_ref,
      'oidcAudience', v_row.oidc_audience,
      'supabaseUrl', v_row.supabase_url
    ),
    'configuredSecrets',
      (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
       from jsonb_object_keys(v_row.secret_refs) as fields(key)),
    'version', v_row.version,
    'isActive', v_row.is_active,
    'updatedAt', v_row.updated_at
  );
end;
$function$;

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
as $function$
  select jsonb_build_object(
    'id', environment.id,
    'supabaseUrl', environment.supabase_url,
    'oidcAudience', environment.oidc_audience,
    'secrets', coalesce((
      select jsonb_object_agg(reference.key, public.platform_secret_adapter_resolve(reference.value))
      from jsonb_each(environment.secret_refs) as reference(key, value)
    ), '{}'::jsonb)
  )
  from public.platform_test_environments as environment
  where environment.repository = p_repository
    and environment.git_ref = p_git_ref
    and environment.workflow_ref = p_workflow_ref
    and environment.is_active = true
  limit 1;
$function$;

revoke all on function public.platform_secret_adapter_store(text,text) from public, anon, authenticated;
revoke all on function public.platform_secret_adapter_update(jsonb,text,text) from public, anon, authenticated;
revoke all on function public.platform_secret_adapter_resolve(jsonb) from public, anon, authenticated;
grant execute on function public.platform_secret_adapter_store(text,text) to service_role;
grant execute on function public.platform_secret_adapter_update(jsonb,text,text) to service_role;
grant execute on function public.platform_secret_adapter_resolve(jsonb) to service_role;

revoke all on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid)
  from public, anon, authenticated;
revoke all on function public.get_platform_test_environment_status(uuid)
  from public, anon, authenticated;
revoke all on function public.get_platform_ci_environment(text,text,text)
  from public, anon, authenticated;

grant execute on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid)
  to service_role;
grant execute on function public.get_platform_test_environment_status(uuid)
  to service_role;
grant execute on function public.get_platform_ci_environment(text,text,text)
  to service_role;

commit;
 then
    raise exception 'unsupported_secret_adapter_reference' using errcode = '22023';
  end if;
  if p_secret is null or length(p_secret) = 0 or length(p_secret) > 12000
     or p_secret ~ E'[\\r\\n]' then
    raise exception 'invalid_secret_value' using errcode = '22023';
  end if;
  perform vault.update_secret((p_reference->>'reference_id')::uuid, p_secret, p_name,
    'Platform-managed encrypted test secret', null);
end;
$function$;

create or replace function public.platform_secret_adapter_resolve(p_reference jsonb)
returns text
language plpgsql
stable
security definer
set search_path = pg_catalog, public, vault, pg_temp
as $function$
declare
  v_secret text;
begin
  if p_reference->>'adapter_key' <> 'vault'
     or (p_reference->>'reference_id') !~ '^[0-9a-f-]{36}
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
as $function$
declare
  v_row public.platform_test_environments%rowtype;
  v_old_config jsonb;
  v_refs jsonb := '{}'::jsonb;
  v_key text;
  v_value text;
  v_ref jsonb;
  v_allowed constant text[] := array[
    'publishableKey', 'databaseUrl', 'creatorEmail', 'creatorPassword',
    'adminEmail', 'adminPassword', 'identityVerificationId',
    'providerReference', 'webhookSecret', 'storefrontHost'
  ];
begin
  if p_actor_id is null
     or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;

  if p_name is null or length(btrim(p_name)) not between 2 and 120
     or p_repository is null or p_repository !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'
     or p_git_ref is null or length(p_git_ref) not between 3 and 255 or p_git_ref ~ '[[:space:]]'
     or p_workflow_ref is null or length(p_workflow_ref) not between 3 and 512 or p_workflow_ref ~ '[[:space:]]'
     or p_oidc_audience is null or p_oidc_audience !~ '^[A-Za-z0-9._:-]{3,128}$'
     or p_supabase_url is null or p_supabase_url !~ '^https://[^/@]+$'
     or p_secrets is null or jsonb_typeof(p_secrets) <> 'object' then
    raise exception 'invalid_test_environment_configuration' using errcode = '22023';
  end if;

  if p_environment_id is null then
    insert into public.platform_test_environments (
      name, repository, git_ref, workflow_ref, oidc_audience, supabase_url, updated_by
    )
    values (
      btrim(p_name), btrim(p_repository), btrim(p_git_ref), btrim(p_workflow_ref),
      btrim(p_oidc_audience), btrim(p_supabase_url), p_actor_id
    )
    returning * into v_row;
  else
    select * into v_row
    from public.platform_test_environments
    where id = p_environment_id
    for update;

    if not found then
      raise exception 'test_environment_not_found' using errcode = 'P0002';
    end if;
    if p_expected_version is null or v_row.version <> p_expected_version then
      raise exception 'test_environment_version_conflict' using errcode = '40001';
    end if;

    v_old_config := jsonb_build_object(
      'name', v_row.name, 'repository', v_row.repository, 'git_ref', v_row.git_ref,
      'workflow_ref', v_row.workflow_ref, 'oidc_audience', v_row.oidc_audience,
      'supabase_url', v_row.supabase_url, 'version', v_row.version
    );
  end if;

  v_refs := coalesce(v_row.secret_refs, '{}'::jsonb);
  for v_key, v_value in
    select entry.key, entry.value #>> '{}'
    from jsonb_each(p_secrets) as entry(key, value)
  loop
    if not (v_key = any(v_allowed)) then
      raise exception 'unsupported_test_secret_field: %', v_key using errcode = '22023';
    end if;
    if v_value is null or length(v_value) = 0 or length(v_value) > 12000
       or v_value ~ E'[\r\n]' then
      raise exception 'invalid_test_secret_value: %', v_key using errcode = '22023';
    end if;

    v_ref := v_refs -> v_key;
    if v_ref is null or v_ref = 'null'::jsonb then
      v_ref := public.platform_secret_adapter_store(
        v_value,
        'platform-test-' || v_row.id::text || '-' || v_key
      );
      v_refs := jsonb_set(v_refs, array[v_key], v_ref, true);
    else
      perform public.platform_secret_adapter_update(
        v_ref,
        v_value,
        'platform-test-' || v_row.id::text || '-' || v_key
      );
    end if;
  end loop;

  if p_environment_id is null then
    update public.platform_test_environments
    set secret_refs = v_refs, updated_at = now()
    where id = v_row.id
    returning * into v_row;
  else
    update public.platform_test_environments
    set name = btrim(p_name),
        repository = btrim(p_repository),
        git_ref = btrim(p_git_ref),
        workflow_ref = btrim(p_workflow_ref),
        oidc_audience = btrim(p_oidc_audience),
        supabase_url = btrim(p_supabase_url),
        secret_refs = v_refs,
        version = version + 1,
        updated_by = p_actor_id,
        updated_at = now()
    where id = p_environment_id
    returning * into v_row;
  end if;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, old_data, new_data
  )
  values (
    p_actor_id,
    case when p_environment_id is null
      then 'platform_ci_environment.created'
      else 'platform_ci_environment.updated'
    end,
    'platform_ci_environment',
    v_row.id,
    v_old_config,
    jsonb_build_object(
      'name', v_row.name,
      'repository', v_row.repository,
      'git_ref', v_row.git_ref,
      'workflow_ref', v_row.workflow_ref,
      'oidc_audience', v_row.oidc_audience,
      'supabase_url', v_row.supabase_url,
      'configured_secret_fields',
        (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
         from jsonb_object_keys(v_refs) as fields(key)),
      'version', v_row.version
    )
  );

  return jsonb_build_object(
    'id', v_row.id,
    'version', v_row.version,
    'configured_secrets',
      (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
       from jsonb_object_keys(v_refs) as fields(key))
  );
end;
$function$;

create or replace function public.get_platform_test_environment_status(p_actor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_row public.platform_test_environments%rowtype;
begin
  if p_actor_id is null
     or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;

  select * into v_row
  from public.platform_test_environments
  order by updated_at desc
  limit 1;

  if not found then return null; end if;

  return jsonb_build_object(
    'id', v_row.id,
    'name', v_row.name,
    'config', jsonb_build_object(
      'repository', v_row.repository,
      'ref', v_row.git_ref,
      'workflow', v_row.workflow_ref,
      'oidcAudience', v_row.oidc_audience,
      'supabaseUrl', v_row.supabase_url
    ),
    'configuredSecrets',
      (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
       from jsonb_object_keys(v_row.secret_refs) as fields(key)),
    'version', v_row.version,
    'isActive', v_row.is_active,
    'updatedAt', v_row.updated_at
  );
end;
$function$;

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
as $function$
  select jsonb_build_object(
    'id', environment.id,
    'supabaseUrl', environment.supabase_url,
    'oidcAudience', environment.oidc_audience,
    'secrets', coalesce((
      select jsonb_object_agg(reference.key, public.platform_secret_adapter_resolve(reference.value))
      from jsonb_each(environment.secret_refs) as reference(key, value)
    ), '{}'::jsonb)
  )
  from public.platform_test_environments as environment
  where environment.repository = p_repository
    and environment.git_ref = p_git_ref
    and environment.workflow_ref = p_workflow_ref
    and environment.is_active = true
  limit 1;
$function$;

revoke all on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid)
  from public, anon, authenticated;
revoke all on function public.get_platform_test_environment_status(uuid)
  from public, anon, authenticated;
revoke all on function public.get_platform_ci_environment(text,text,text)
  from public, anon, authenticated;

grant execute on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid)
  to service_role;
grant execute on function public.get_platform_test_environment_status(uuid)
  to service_role;
grant execute on function public.get_platform_ci_environment(text,text,text)
  to service_role;

commit;
 then
    raise exception 'unsupported_secret_adapter_reference' using errcode = '22023';
  end if;
  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where id = (p_reference->>'reference_id')::uuid;
  return v_secret;
end;
$function$;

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
as $function$
declare
  v_row public.platform_test_environments%rowtype;
  v_old_config jsonb;
  v_refs jsonb := '{}'::jsonb;
  v_key text;
  v_value text;
  v_ref jsonb;
  v_allowed constant text[] := array[
    'publishableKey', 'databaseUrl', 'creatorEmail', 'creatorPassword',
    'adminEmail', 'adminPassword', 'identityVerificationId',
    'providerReference', 'webhookSecret', 'storefrontHost'
  ];
begin
  if p_actor_id is null
     or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;

  if p_name is null or length(btrim(p_name)) not between 2 and 120
     or p_repository is null or p_repository !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'
     or p_git_ref is null or length(p_git_ref) not between 3 and 255 or p_git_ref ~ '[[:space:]]'
     or p_workflow_ref is null or length(p_workflow_ref) not between 3 and 512 or p_workflow_ref ~ '[[:space:]]'
     or p_oidc_audience is null or p_oidc_audience !~ '^[A-Za-z0-9._:-]{3,128}$'
     or p_supabase_url is null or p_supabase_url !~ '^https://[^/@]+$'
     or p_secrets is null or jsonb_typeof(p_secrets) <> 'object' then
    raise exception 'invalid_test_environment_configuration' using errcode = '22023';
  end if;

  if p_environment_id is null then
    insert into public.platform_test_environments (
      name, repository, git_ref, workflow_ref, oidc_audience, supabase_url, updated_by
    )
    values (
      btrim(p_name), btrim(p_repository), btrim(p_git_ref), btrim(p_workflow_ref),
      btrim(p_oidc_audience), btrim(p_supabase_url), p_actor_id
    )
    returning * into v_row;
  else
    select * into v_row
    from public.platform_test_environments
    where id = p_environment_id
    for update;

    if not found then
      raise exception 'test_environment_not_found' using errcode = 'P0002';
    end if;
    if p_expected_version is null or v_row.version <> p_expected_version then
      raise exception 'test_environment_version_conflict' using errcode = '40001';
    end if;

    v_old_config := jsonb_build_object(
      'name', v_row.name, 'repository', v_row.repository, 'git_ref', v_row.git_ref,
      'workflow_ref', v_row.workflow_ref, 'oidc_audience', v_row.oidc_audience,
      'supabase_url', v_row.supabase_url, 'version', v_row.version
    );
  end if;

  v_refs := coalesce(v_row.secret_refs, '{}'::jsonb);
  for v_key, v_value in
    select entry.key, entry.value #>> '{}'
    from jsonb_each(p_secrets) as entry(key, value)
  loop
    if not (v_key = any(v_allowed)) then
      raise exception 'unsupported_test_secret_field: %', v_key using errcode = '22023';
    end if;
    if v_value is null or length(v_value) = 0 or length(v_value) > 12000
       or v_value ~ E'[\r\n]' then
      raise exception 'invalid_test_secret_value: %', v_key using errcode = '22023';
    end if;

    v_ref := v_refs -> v_key;
    if v_ref is null or v_ref = 'null'::jsonb then
      v_ref := public.platform_secret_adapter_store(
        v_value,
        'platform-test-' || v_row.id::text || '-' || v_key
      );
      v_refs := jsonb_set(v_refs, array[v_key], v_ref, true);
    else
      perform public.platform_secret_adapter_update(
        v_ref,
        v_value,
        'platform-test-' || v_row.id::text || '-' || v_key
      );
    end if;
  end loop;

  if p_environment_id is null then
    update public.platform_test_environments
    set secret_refs = v_refs, updated_at = now()
    where id = v_row.id
    returning * into v_row;
  else
    update public.platform_test_environments
    set name = btrim(p_name),
        repository = btrim(p_repository),
        git_ref = btrim(p_git_ref),
        workflow_ref = btrim(p_workflow_ref),
        oidc_audience = btrim(p_oidc_audience),
        supabase_url = btrim(p_supabase_url),
        secret_refs = v_refs,
        version = version + 1,
        updated_by = p_actor_id,
        updated_at = now()
    where id = p_environment_id
    returning * into v_row;
  end if;

  insert into public.audit_logs (
    user_id, action, entity_type, entity_id, old_data, new_data
  )
  values (
    p_actor_id,
    case when p_environment_id is null
      then 'platform_ci_environment.created'
      else 'platform_ci_environment.updated'
    end,
    'platform_ci_environment',
    v_row.id,
    v_old_config,
    jsonb_build_object(
      'name', v_row.name,
      'repository', v_row.repository,
      'git_ref', v_row.git_ref,
      'workflow_ref', v_row.workflow_ref,
      'oidc_audience', v_row.oidc_audience,
      'supabase_url', v_row.supabase_url,
      'configured_secret_fields',
        (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
         from jsonb_object_keys(v_refs) as fields(key)),
      'version', v_row.version
    )
  );

  return jsonb_build_object(
    'id', v_row.id,
    'version', v_row.version,
    'configured_secrets',
      (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
       from jsonb_object_keys(v_refs) as fields(key))
  );
end;
$function$;

create or replace function public.get_platform_test_environment_status(p_actor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_row public.platform_test_environments%rowtype;
begin
  if p_actor_id is null
     or not public.has_platform_capability(p_actor_id, 'platform.ci_environment.manage') then
    raise exception 'platform_capability_required' using errcode = '42501';
  end if;

  select * into v_row
  from public.platform_test_environments
  order by updated_at desc
  limit 1;

  if not found then return null; end if;

  return jsonb_build_object(
    'id', v_row.id,
    'name', v_row.name,
    'config', jsonb_build_object(
      'repository', v_row.repository,
      'ref', v_row.git_ref,
      'workflow', v_row.workflow_ref,
      'oidcAudience', v_row.oidc_audience,
      'supabaseUrl', v_row.supabase_url
    ),
    'configuredSecrets',
      (select coalesce(jsonb_agg(fields.key), '[]'::jsonb)
       from jsonb_object_keys(v_row.secret_refs) as fields(key)),
    'version', v_row.version,
    'isActive', v_row.is_active,
    'updatedAt', v_row.updated_at
  );
end;
$function$;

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
as $function$
  select jsonb_build_object(
    'id', environment.id,
    'supabaseUrl', environment.supabase_url,
    'oidcAudience', environment.oidc_audience,
    'secrets', coalesce((
      select jsonb_object_agg(reference.key, public.platform_secret_adapter_resolve(reference.value))
      from jsonb_each(environment.secret_refs) as reference(key, value)
    ), '{}'::jsonb)
  )
  from public.platform_test_environments as environment
  where environment.repository = p_repository
    and environment.git_ref = p_git_ref
    and environment.workflow_ref = p_workflow_ref
    and environment.is_active = true
  limit 1;
$function$;

revoke all on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid)
  from public, anon, authenticated;
revoke all on function public.get_platform_test_environment_status(uuid)
  from public, anon, authenticated;
revoke all on function public.get_platform_ci_environment(text,text,text)
  from public, anon, authenticated;

grant execute on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid)
  to service_role;
grant execute on function public.get_platform_test_environment_status(uuid)
  to service_role;
grant execute on function public.get_platform_ci_environment(text,text,text)
  to service_role;

commit;
