-- Run: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/provider_boundary_baseline.sql
-- Provider-boundary acceptance guard.
-- Zero vendor-specific public routines/constraints/views/enums is the required end state.
-- Existing legacy violations intentionally fail this test until the reviewed forward migration is applied.
BEGIN;
DO $$
DECLARE
  v_routines text[];
  v_constraints text[];
  v_view_count integer;
  v_enum_count integer;
  v_legacy_reference_routines text[];
  v_legacy_tables text[];
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.platform_settings
    WHERE setting_key = 'public_site_url'
      AND is_public = true
      AND setting_value #>> '{}' ~ '^https://[^/@]+$'
  ) THEN
    RAISE EXCEPTION 'canonical_public_site_origin_not_configured';
  END IF;

  SELECT array_agg(p.proname ORDER BY p.proname)
    INTO v_routines
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prokind = 'f'
    AND lower(pg_get_functiondef(p.oid)) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  IF coalesce(array_length(v_routines, 1), 0) <> 0 THEN
    RAISE EXCEPTION 'provider_specific_public_routines_found: %', v_routines;
  END IF;

  SELECT array_agg(c.conname ORDER BY c.conname)
    INTO v_constraints
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public'
    AND lower(pg_get_constraintdef(c.oid)) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  IF coalesce(array_length(v_constraints, 1), 0) <> 0 THEN
    RAISE EXCEPTION 'provider_specific_public_constraints_found: %', v_constraints;
  END IF;

  -- A generic-looking RPC is still a provider leak if it reads legacy
  -- vendor configuration tables or decrypts credentials from those tables.
  SELECT array_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' ORDER BY p.proname)
    INTO v_legacy_reference_routines
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prokind = 'f'
    AND lower(p.prosrc) ~ '(payment_provider_configs|email_provider_configs|payment_gateways)';

  IF coalesce(array_length(v_legacy_reference_routines, 1), 0) <> 0 THEN
    RAISE EXCEPTION 'legacy_provider_configuration_routines_found: %', v_legacy_reference_routines;
  END IF;

  SELECT array_agg(table_name ORDER BY table_name)
    INTO v_legacy_tables
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_name IN ('payment_provider_configs', 'email_provider_configs', 'payment_gateways');

  IF coalesce(array_length(v_legacy_tables, 1), 0) <> 0 THEN
    RAISE EXCEPTION 'legacy_provider_configuration_tables_exposed: %', v_legacy_tables;
  END IF;

  SELECT count(*) INTO v_view_count
  FROM pg_views
  WHERE schemaname = 'public'
    AND lower(definition) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  IF v_view_count <> 0 THEN
    RAISE EXCEPTION 'provider_specific_public_views_found: %', v_view_count;
  END IF;

  SELECT count(*) INTO v_enum_count
  FROM pg_type t
  JOIN pg_enum e ON e.enumtypid = t.oid
  JOIN pg_namespace n ON n.oid = t.typnamespace
  WHERE n.nspname = 'public'
    AND lower(e.enumlabel) ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)';

  IF v_enum_count <> 0 THEN
    RAISE EXCEPTION 'provider_specific_public_enum_labels_found: %', v_enum_count;
  END IF;

  IF lower(pg_get_functiondef('public.get_service_provider_runtime_config(text)'::regprocedure))
    ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)' THEN
    RAISE EXCEPTION 'generic_provider_runtime_rpc_contains_vendor_logic';
  END IF;

  IF lower(pg_get_functiondef('public.get_service_provider_admin_secret(text,text)'::regprocedure))
    ~ '(paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|aws4|x-amz-)' THEN
    RAISE EXCEPTION 'generic_provider_secret_rpc_contains_vendor_logic';
  END IF;

  IF lower(pg_get_functiondef('public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text)'::regprocedure))
    !~ 'health_status[[:space:]]*=[[:space:]]*''healthy''' THEN
    RAISE EXCEPTION 'guest_checkout_does_not_require_healthy_provider_binding';
  END IF;
END
$$;
ROLLBACK;
