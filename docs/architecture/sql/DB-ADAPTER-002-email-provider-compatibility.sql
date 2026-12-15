-- SUPERSEDED PROPOSAL — do not apply. Current Admin email settings use ProviderRegistryPanel/admin-provider-control and the legacy manage-email-provider endpoint returns 410. The compatibility wrapper below uses the older single-credential API and does not preserve the generic test/live credential model. Retire the unused legacy RPCs through DB-ADAPTER-003 instead.
-- PROPOSAL ONLY — not a migration and not applied.
-- DEG-DB-001: bridge the legacy email control functions to the canonical provider registry.
-- This removes the fixed Resend provider rule without changing the existing client-facing function signatures.
-- Before application: reconcile every caller, confirm generic registry settings keys, then generate a migration with the Supabase CLI.

create or replace function public.get_email_provider_runtime_config()
returns table(is_enabled boolean,is_live boolean,api_key text,from_name text,from_email text,reply_to text)
language sql security definer
set search_path=public,vault,pg_temp
as $$
  select
    r.provider_key is not null,
    r.is_live,
    r.credential,
    coalesce(r.settings->>'from_name','DeGame'),
    r.settings->>'from_email',
    r.settings->>'reply_to'
  from public.get_service_provider_runtime_config('email') r
  limit 1;
$$;

-- Legacy admin signature retained only as a compatibility facade.
create or replace function public.admin_configure_email_provider(
  p_test_secret text default null,
  p_live_secret text default null,
  p_from_name text default null,
  p_from_email text default null,
  p_reply_to text default null,
  p_enabled boolean default false,
  p_live boolean default false
) returns jsonb
language plpgsql security definer
set search_path=public,vault,pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_provider text;
  v_current jsonb := '{}'::jsonb;
  v_result jsonb;
begin
  if v_actor is null or not public.has_role(v_actor,'super_admin'::public.app_role) then
    raise exception 'forbidden';
  end if;

  select provider_key, settings
    into v_provider, v_current
  from public.service_provider_bindings
  where capability='email' and removed_at is null
  order by enabled desc, updated_at desc
  limit 1;

  if v_provider is null then
    raise exception 'email_provider_binding_required';
  end if;

  select public.admin_configure_service_provider(
    'email', v_provider, p_enabled, p_live,
    coalesce((v_current->>'base_url'), null),
    coalesce((select endpoints from public.service_provider_bindings where capability='email' and provider_key=v_provider), '{}'::jsonb),
    coalesce(v_current, '{}'::jsonb)
      || jsonb_build_object(
        'from_name', coalesce(nullif(trim(p_from_name),''), v_current->>'from_name','DeGame'),
        'from_email', coalesce(nullif(trim(p_from_email),''), v_current->>'from_email'),
        'reply_to', coalesce(nullif(trim(p_reply_to),''), v_current->>'reply_to')
      ),
    nullif(trim(coalesce(p_live_secret,p_test_secret)),''),
    null,
    false
  ) into v_result;

  return v_result;
end;
$$;

-- Note: the generic admin function stores only opaque provider keys and Vault references.
-- Provider protocol, API URL, authentication format and payload handling remain in the
-- code-owned email adapter. This proposal deliberately does not touch legacy tables.
