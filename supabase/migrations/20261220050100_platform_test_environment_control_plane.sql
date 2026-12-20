-- DEG-CI-ENV-001: platform-managed isolated test environments
-- Secrets remain in Vault; only opaque references are persisted in the control table.
begin;
insert into public.platform_capabilities(capability_key,description) values('platform.ci_environment.manage','Manage disposable CI/E2E environments') on conflict(capability_key) do update set description=excluded.description,is_active=true;
insert into public.platform_role_capabilities(role,capability_id) select r.role,c.id from (values('platform_admin'::public.app_role),('super_admin'::public.app_role)) r(role) cross join public.platform_capabilities c where c.capability_key='platform.ci_environment.manage' on conflict(role,capability_id) do nothing;
create table if not exists public.platform_test_environments(id uuid primary key default gen_random_uuid(),name text not null check(length(btrim(name)) between 2 and 120),repository text not null check(repository ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'),git_ref text not null check(length(git_ref) between 3 and 255 and git_ref !~ '[[:space:]]'),workflow_ref text not null check(length(workflow_ref) between 3 and 512 and workflow_ref !~ '[[:space:]]'),oidc_audience text not null check(oidc_audience ~ '^[A-Za-z0-9._:-]{3,128}$'),supabase_url text not null check(supabase_url ~ '^https://[^/@]+$'),secret_refs jsonb not null default '{}'::jsonb check(jsonb_typeof(secret_refs)='object'),is_active boolean not null default true,version bigint not null default 1 check(version>0),updated_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(repository,git_ref,workflow_ref));
alter table public.platform_test_environments enable row level security;
alter table public.platform_test_environments force row level security;
revoke all on public.platform_test_environments from public,anon,authenticated;
grant select,insert,update,delete on public.platform_test_environments to service_role;
create or replace function public.platform_secret_adapter_store(p_secret text,p_name text) returns jsonb language plpgsql security definer set search_path=pg_catalog,public,vault,pg_temp as $$
declare v_id uuid; begin
if p_secret is null or length(p_secret)=0 or length(p_secret)>12000 or p_secret ~ E'[\r\n]' then raise exception 'invalid_secret_value' using errcode='22023'; end if;
v_id:=vault.create_secret(p_secret,p_name,'Platform-managed encrypted test secret',null);
return jsonb_build_object('adapter_key','vault','reference_id',v_id); end; $$;
create or replace function public.platform_secret_adapter_update(p_ref jsonb,p_secret text,p_name text) returns void language plpgsql security definer set search_path=pg_catalog,public,vault,pg_temp as $$
begin
if p_ref is null or jsonb_typeof(p_ref)<>'object' or p_ref->>'adapter_key'<>'vault' or (p_ref->>'reference_id') !~ '^[0-9a-f-]{36}$' then raise exception 'unsupported_secret_adapter_reference' using errcode='22023'; end if;
if p_secret is null or length(p_secret)=0 or length(p_secret)>12000 or p_secret ~ E'[\r\n]' then raise exception 'invalid_secret_value' using errcode='22023'; end if;
perform vault.update_secret((p_ref->>'reference_id')::uuid,p_secret,p_name,'Platform-managed encrypted test secret',null); end; $$;
create or replace function public.platform_secret_adapter_resolve(p_ref jsonb) returns text language plpgsql stable security definer set search_path=pg_catalog,public,vault,pg_temp as $$
declare v_secret text; begin
if p_ref is null or jsonb_typeof(p_ref)<>'object' or p_ref->>'adapter_key'<>'vault' or (p_ref->>'reference_id') !~ '^[0-9a-f-]{36}$' then raise exception 'unsupported_secret_adapter_reference' using errcode='22023'; end if;
select decrypted_secret into v_secret from vault.decrypted_secrets where id=(p_ref->>'reference_id')::uuid; return v_secret; end; $$;
create or replace function public.manage_platform_test_environment(p_environment_id uuid,p_name text,p_repository text,p_git_ref text,p_workflow_ref text,p_oidc_audience text,p_supabase_url text,p_secrets jsonb,p_expected_version bigint,p_actor_id uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public,vault,pg_temp as $$
declare v public.platform_test_environments%rowtype; old_cfg jsonb; refs jsonb:='{}'::jsonb; k text; val text; ref jsonb; allowed constant text[]:=array['publishableKey','databaseUrl','creatorEmail','creatorPassword','adminEmail','adminPassword','identityVerificationId','providerReference','webhookSecret','storefrontHost','playbackReference','playbackUrl'];
begin
if p_actor_id is null or not public.has_platform_capability(p_actor_id,'platform.ci_environment.manage') then raise exception 'platform_capability_required' using errcode='42501'; end if;
if p_name is null or length(btrim(p_name)) not between 2 and 120 or p_repository is null or p_repository !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' or p_git_ref is null or length(p_git_ref) not between 3 and 255 or p_git_ref ~ '[[:space:]]' or p_workflow_ref is null or length(p_workflow_ref) not between 3 and 512 or p_workflow_ref ~ '[[:space:]]' or p_oidc_audience is null or p_oidc_audience !~ '^[A-Za-z0-9._:-]{3,128}$' or p_supabase_url is null or p_supabase_url !~ '^https://[^/@]+$' or p_secrets is null or jsonb_typeof(p_secrets)<>'object' then raise exception 'invalid_test_environment_configuration' using errcode='22023'; end if;
if p_environment_id is null then
insert into public.platform_test_environments(name,repository,git_ref,workflow_ref,oidc_audience,supabase_url,updated_by) values(btrim(p_name),btrim(p_repository),btrim(p_git_ref),btrim(p_workflow_ref),btrim(p_oidc_audience),btrim(p_supabase_url),p_actor_id) returning * into v;
else
select * into v from public.platform_test_environments where id=p_environment_id for update;
if not found then raise exception 'test_environment_not_found' using errcode='P0002'; end if;
if p_expected_version is null or v.version<>p_expected_version then raise exception 'test_environment_version_conflict' using errcode='40001'; end if;
old_cfg:=jsonb_build_object('name',v.name,'repository',v.repository,'git_ref',v.git_ref,'workflow_ref',v.workflow_ref,'oidc_audience',v.oidc_audience,'supabase_url',v.supabase_url,'version',v.version);
end if;
refs:=coalesce(v.secret_refs,'{}'::jsonb);
for k,val in select e.key,e.value#>>'{}' from jsonb_each(p_secrets) e loop
if not(k=any(allowed)) then raise exception 'unsupported_test_secret_field: %',k using errcode='22023'; end if;
if val is null or length(val)=0 or length(val)>12000 or val~E'[\r\n]' then raise exception 'invalid_test_secret_value: %',k using errcode='22023'; end if;
ref:=refs->k;
if ref is null then ref:=public.platform_secret_adapter_store(val,'platform-test-'||v.id::text||'-'||k); refs:=jsonb_set(refs,array[k],ref,true);
else perform public.platform_secret_adapter_update(ref,val,'platform-test-'||v.id::text||'-'||k); end if;
end loop;
if p_environment_id is null then update public.platform_test_environments set secret_refs=refs,updated_at=now() where id=v.id returning * into v;
else update public.platform_test_environments set name=btrim(p_name),repository=btrim(p_repository),git_ref=btrim(p_git_ref),workflow_ref=btrim(p_workflow_ref),oidc_audience=btrim(p_oidc_audience),supabase_url=btrim(p_supabase_url),secret_refs=refs,version=version+1,updated_by=p_actor_id,updated_at=now() where id=p_environment_id returning * into v; end if;
insert into public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data) values(p_actor_id,case when p_environment_id is null then 'platform_ci_environment.created' else 'platform_ci_environment.updated' end,'platform_ci_environment',v.id,old_cfg,jsonb_build_object('name',v.name,'repository',v.repository,'git_ref',v.git_ref,'workflow_ref',v.workflow_ref,'oidc_audience',v.oidc_audience,'supabase_url',v.supabase_url,'configured_secret_fields',(select coalesce(jsonb_agg(x.key),'[]'::jsonb) from jsonb_object_keys(refs) x(key)),'version',v.version));
return jsonb_build_object('id',v.id,'version',v.version,'configured_secrets',(select coalesce(jsonb_agg(x.key),'[]'::jsonb) from jsonb_object_keys(refs) x(key))); end; $$;
create or replace function public.get_platform_ci_environment(p_repository text,p_git_ref text,p_workflow_ref text) returns jsonb language sql stable security definer set search_path=pg_catalog,public,vault,pg_temp as $$
select jsonb_build_object('id',e.id,'supabaseUrl',e.supabase_url,'oidcAudience',e.oidc_audience,'secrets',coalesce((select jsonb_object_agg(x.key,public.platform_secret_adapter_resolve(x.value)) from jsonb_each(e.secret_refs) x(key,value)),'{}'::jsonb))
from public.platform_test_environments e where e.repository=p_repository and e.git_ref=p_git_ref and e.workflow_ref=p_workflow_ref and e.is_active limit 1; $$;
revoke all on function public.platform_secret_adapter_store(text,text) from public,anon,authenticated;
revoke all on function public.platform_secret_adapter_update(jsonb,text,text) from public,anon,authenticated;
revoke all on function public.platform_secret_adapter_resolve(jsonb) from public,anon,authenticated;
revoke all on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid) from public,anon,authenticated;
revoke all on function public.get_platform_ci_environment(text,text,text) from public,anon,authenticated;
grant execute on function public.platform_secret_adapter_store(text,text) to service_role;
grant execute on function public.platform_secret_adapter_update(jsonb,text,text) to service_role;
grant execute on function public.platform_secret_adapter_resolve(jsonb) to service_role;
grant execute on function public.manage_platform_test_environment(uuid,text,text,text,text,text,text,jsonb,bigint,uuid) to service_role;
grant execute on function public.get_platform_ci_environment(text,text,text) to service_role;
commit;
