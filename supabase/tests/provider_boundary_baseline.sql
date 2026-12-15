-- Run: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/provider_boundary_baseline.sql
-- Provider-boundary acceptance guard.
-- Zero vendor-specific public routines/constraints/views/enums is the required end state.
-- Existing legacy violations intentionally fail this test until the reviewed forward migration is applied.
begin;
do $$
declare
  v_routines text[];
  v_constraints text[];
  v_view_count integer;
  v_enum_count integer;
  v_legacy_reference_routines text[];
  v_legacy_tables text[];
begin
  if not exists (
    select 1
    from public.platform_settings
    where setting_key='public_site_url'
      and is_public=true
      and setting_value #>> '{}' ~ '^https://[^/@]+  select array_agg(p.proname order by p.proname)
    into v_routines
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public'
    and lower(pg_get_functiondef(p.oid)) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  if coalesce(array_length(v_routines, 1), 0) <> 0 then
    raise exception 'provider_specific_public_routines_found: %', v_routines;
  end if;

  select array_agg(c.conname order by c.conname)
    into v_constraints
  from pg_constraint c
  join pg_class t on t.oid=c.conrelid
  join pg_namespace n on n.oid=t.relnamespace
  where n.nspname='public'
    and lower(pg_get_constraintdef(c.oid)) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  if coalesce(array_length(v_constraints, 1), 0) <> 0 then
    raise exception 'provider_specific_public_constraints_found: %', v_constraints;
  end if;

  -- A generic-looking RPC is still a provider leak if it reads legacy
  -- vendor configuration tables or decrypts credentials from those tables.
  select array_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' order by p.proname)
    into v_legacy_reference_routines
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public'
    and p.prokind='f'
    and lower(p.prosrc) ~ '(payment_provider_configs|email_provider_configs|payment_gateways)';

  if coalesce(array_length(v_legacy_reference_routines, 1), 0) <> 0 then
    raise exception 'legacy_provider_configuration_routines_found: %', v_legacy_reference_routines;
  end if;

  select array_agg(table_name order by table_name)
    into v_legacy_tables
  from information_schema.tables
  where table_schema='public'
    and table_name in ('payment_provider_configs','email_provider_configs','payment_gateways');

  if coalesce(array_length(v_legacy_tables, 1), 0) <> 0 then
    raise exception 'legacy_provider_configuration_tables_exposed: %', v_legacy_tables;
  end if;

  select count(*) into v_view_count
  from pg_views
  where schemaname='public'
    and lower(definition) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';
  if v_view_count<>0 then raise exception 'provider_specific_public_views_found: %',v_view_count; end if;

  select count(*) into v_enum_count
  from pg_type t
  join pg_enum e on e.enumtypid=t.oid
  join pg_namespace n on n.oid=t.typnamespace
  where n.nspname='public'
    and lower(e.enumlabel) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';
  if v_enum_count<>0 then raise exception 'provider_specific_public_enum_labels_found: %',v_enum_count; end if;

  if lower(pg_get_functiondef('public.get_service_provider_runtime_config(text)'::regprocedure))
    ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)' then
    raise exception 'generic_provider_runtime_rpc_contains_vendor_logic';
  end if;
  if lower(pg_get_functiondef('public.get_service_provider_admin_secret(text,text)'::regprocedure))
    ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)' then
    raise exception 'generic_provider_secret_rpc_contains_vendor_logic';
  end if;

  if lower(pg_get_functiondef('public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text)'::regprocedure))
    !~ 'health_status[[:space:]]*=[[:space:]]*''healthy''' then
    raise exception 'guest_checkout_does_not_require_healthy_provider_binding';
  end if;
end $$;
rollback;

  ) then
    raise exception 'canonical_public_site_origin_not_configured';
  end if;
  select array_agg(p.proname order by p.proname)
    into v_routines
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public'
    and lower(pg_get_functiondef(p.oid)) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  if coalesce(array_length(v_routines, 1), 0) <> 0 then
    raise exception 'provider_specific_public_routines_found: %', v_routines;
  end if;

  select array_agg(c.conname order by c.conname)
    into v_constraints
  from pg_constraint c
  join pg_class t on t.oid=c.conrelid
  join pg_namespace n on n.oid=t.relnamespace
  where n.nspname='public'
    and lower(pg_get_constraintdef(c.oid)) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  if coalesce(array_length(v_constraints, 1), 0) <> 0 then
    raise exception 'provider_specific_public_constraints_found: %', v_constraints;
  end if;

  -- A generic-looking RPC is still a provider leak if it reads legacy
  -- vendor configuration tables or decrypts credentials from those tables.
  select array_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' order by p.proname)
    into v_legacy_reference_routines
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public'
    and p.prokind='f'
    and lower(p.prosrc) ~ '(payment_provider_configs|email_provider_configs|payment_gateways)';

  if coalesce(array_length(v_legacy_reference_routines, 1), 0) <> 0 then
    raise exception 'legacy_provider_configuration_routines_found: %', v_legacy_reference_routines;
  end if;

  select array_agg(table_name order by table_name)
    into v_legacy_tables
  from information_schema.tables
  where table_schema='public'
    and table_name in ('payment_provider_configs','email_provider_configs','payment_gateways');

  if coalesce(array_length(v_legacy_tables, 1), 0) <> 0 then
    raise exception 'legacy_provider_configuration_tables_exposed: %', v_legacy_tables;
  end if;

  select count(*) into v_view_count
  from pg_views
  where schemaname='public'
    and lower(definition) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';
  if v_view_count<>0 then raise exception 'provider_specific_public_views_found: %',v_view_count; end if;

  select count(*) into v_enum_count
  from pg_type t
  join pg_enum e on e.enumtypid=t.oid
  join pg_namespace n on n.oid=t.typnamespace
  where n.nspname='public'
    and lower(e.enumlabel) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';
  if v_enum_count<>0 then raise exception 'provider_specific_public_enum_labels_found: %',v_enum_count; end if;

  if lower(pg_get_functiondef('public.get_service_provider_runtime_config(text)'::regprocedure))
    ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)' then
    raise exception 'generic_provider_runtime_rpc_contains_vendor_logic';
  end if;
  if lower(pg_get_functiondef('public.get_service_provider_admin_secret(text,text)'::regprocedure))
    ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)' then
    raise exception 'generic_provider_secret_rpc_contains_vendor_logic';
  end if;

  if lower(pg_get_functiondef('public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text)'::regprocedure))
    !~ 'health_status[[:space:]]*=[[:space:]]*''healthy''' then
    raise exception 'guest_checkout_does_not_require_healthy_provider_binding';
  end if;
end $$;
rollback;
