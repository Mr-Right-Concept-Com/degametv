-- Run: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/provider_boundary_baseline.sql
-- Temporary baseline guard. The four routines/two constraints listed here are known legacy debt.
-- DB-ADAPTER-001 must remove these exceptions and change this test to expect zero.
begin;
do $$
declare
  v_routines text[];
  v_constraints text[];
  v_view_count integer;
  v_enum_count integer;
begin
  select array_agg(p.proname order by p.proname)
    into v_routines
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public'
    and lower(pg_get_functiondef(p.oid)) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  if v_routines is distinct from array[
    'admin_configure_email_provider',
    'admin_configure_payment_provider',
    'create_guest_payment_order',
    'get_email_provider_runtime_config'
  ]::text[] then
    raise exception 'unexpected_provider_specific_public_routines: %', v_routines;
  end if;

  select array_agg(c.conname order by c.conname)
    into v_constraints
  from pg_constraint c
  join pg_class t on t.oid=c.conrelid
  join pg_namespace n on n.oid=t.relnamespace
  where n.nspname='public'
    and lower(pg_get_constraintdef(c.oid)) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  if v_constraints is distinct from array[
    'email_provider_configs_provider_check',
    'payment_provider_configs_provider_check'
  ]::text[] then
    raise exception 'unexpected_provider_specific_public_constraints: %', v_constraints;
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
end $$;
rollback;
