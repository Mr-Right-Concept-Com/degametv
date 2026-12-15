-- Run only after DEG-BRAND-002 and DEG-CI-ENV-001 have been rehearsed/applied.
-- Security acceptance tests for admin-managed, Vault-backed verification configuration.
BEGIN;
DO $$
DECLARE
  v_rls boolean;
  v_force_rls boolean;
  v_bad_refs integer;
  v_sensitive_columns text[];
BEGIN
  SELECT c.relrowsecurity, c.relforcerowsecurity
    INTO v_rls, v_force_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'platform_test_environments';

  IF coalesce(v_rls, false) IS NOT TRUE OR coalesce(v_force_rls, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'platform_test_environments_requires_rls_and_force_rls';
  END IF;

  IF has_table_privilege('anon', 'public.platform_test_environments', 'SELECT')
     OR has_table_privilege('authenticated', 'public.platform_test_environments', 'SELECT')
     OR has_table_privilege('anon', 'public.platform_test_environments', 'INSERT')
     OR has_table_privilege('authenticated', 'public.platform_test_environments', 'INSERT') THEN
    RAISE EXCEPTION 'platform_test_environment_table_must_not_be_client_accessible';
  END IF;

  IF has_function_privilege('anon', 'public.get_platform_ci_environment(text,text,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.get_platform_ci_environment(text,text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'ci_secret_retrieval_must_not_be_client_executable';
  END IF;

  IF has_function_privilege('anon', 'public.platform_secret_adapter_resolve(jsonb)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.platform_secret_adapter_resolve(jsonb)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.platform_secret_adapter_resolve(jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'platform_secret_adapter_grants_invalid';
  END IF;

  IF NOT has_function_privilege('service_role', 'public.get_platform_ci_environment(text,text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'ci_secret_retrieval_service_role_grant_missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.platform_capabilities
    WHERE capability_key = 'platform.ci_environment.manage' AND is_active
  ) THEN
    RAISE EXCEPTION 'platform_ci_environment_capability_missing';
  END IF;

  IF EXISTS (
    SELECT roles.role
    FROM (values ('platform_admin'::public.app_role), ('super_admin'::public.app_role)) roles(role)
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.platform_role_capabilities rc
      JOIN public.platform_capabilities c ON c.id = rc.capability_id
      WHERE rc.role = roles.role AND c.capability_key = 'platform.ci_environment.manage' AND c.is_active
    )
  ) THEN
    RAISE EXCEPTION 'platform_admin_ci_environment_capability_grants_missing';
  END IF;

  SELECT count(*) INTO v_bad_refs
  FROM public.platform_test_environments e
  CROSS JOIN LATERAL jsonb_each(e.secret_refs) ref
  WHERE jsonb_typeof(ref.value) <> 'object'
     OR ref.value->>'adapter_key' IS NULL
     OR ref.value->>'reference_id' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}

  IF v_bad_refs <> 0 THEN
    RAISE EXCEPTION 'platform_test_environment_contains_non_uuid_secret_references';
  END IF;

  SELECT array_agg(a.attname ORDER BY a.attname) INTO v_sensitive_columns
  FROM pg_attribute a
  JOIN pg_class c ON c.oid = a.attrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'platform_test_environments'
    AND a.attnum > 0 AND NOT a.attisdropped
    AND a.attname IN ('database_url','publishable_key','creator_password','admin_password','webhook_secret');

  IF coalesce(array_length(v_sensitive_columns, 1), 0) <> 0 THEN
    RAISE EXCEPTION 'plaintext_ci_secret_columns_found: %', v_sensitive_columns;
  END IF;
END
$$;
ROLLBACK;
;

  IF v_bad_refs <> 0 THEN
    RAISE EXCEPTION 'platform_test_environment_contains_non_uuid_secret_references';
  END IF;

  SELECT array_agg(a.attname ORDER BY a.attname) INTO v_sensitive_columns
  FROM pg_attribute a
  JOIN pg_class c ON c.oid = a.attrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'platform_test_environments'
    AND a.attnum > 0 AND NOT a.attisdropped
    AND a.attname IN ('database_url','publishable_key','creator_password','admin_password','webhook_secret');

  IF coalesce(array_length(v_sensitive_columns, 1), 0) <> 0 THEN
    RAISE EXCEPTION 'plaintext_ci_secret_columns_found: %', v_sensitive_columns;
  END IF;
END
$$;
ROLLBACK;
