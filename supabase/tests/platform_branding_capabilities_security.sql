-- Run only after DEG-BRAND-002 has been rehearsed and applied.
-- UUID capability and platform-admin branding CRUD security acceptance tests.
BEGIN;
DO $$
DECLARE
  v_table record;
  v_expected text[] := array[
    'platform.branding.read',
    'platform.branding.create',
    'platform.branding.update',
    'platform.branding.delete'
  ];
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='platform_branding_registry'
      AND column_name='id' AND data_type='uuid' AND is_nullable='NO'
  ) THEN
    RAISE EXCEPTION 'platform_branding_registry_uuid_id_missing';
  END IF;

  FOR v_table IN
    SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
    FROM pg_class c
    JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public'
      AND c.relname IN ('platform_capabilities','platform_role_capabilities')
  LOOP
    IF NOT v_table.relrowsecurity OR NOT v_table.relforcerowsecurity THEN
      RAISE EXCEPTION 'platform_capability_table_requires_force_rls: %', v_table.relname;
    END IF;
  END LOOP;

  IF has_table_privilege('anon','public.platform_capabilities','SELECT')
     OR has_table_privilege('authenticated','public.platform_capabilities','SELECT')
     OR has_table_privilege('anon','public.platform_role_capabilities','SELECT')
     OR has_table_privilege('authenticated','public.platform_role_capabilities','SELECT') THEN
    RAISE EXCEPTION 'platform_capability_tables_must_not_be_client_readable';
  END IF;

  IF has_function_privilege('anon','public.has_platform_capability(uuid,text)','EXECUTE')
     OR has_function_privilege('authenticated','public.has_platform_capability(uuid,text)','EXECUTE')
     OR NOT has_function_privilege('service_role','public.has_platform_capability(uuid,text)','EXECUTE') THEN
    RAISE EXCEPTION 'platform_capability_check_function_grants_invalid';
  END IF;

  IF EXISTS (
    SELECT expected.capability_key
    FROM unnest(v_expected) AS expected(capability_key)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.platform_capabilities c
      WHERE c.capability_key=expected.capability_key AND c.is_active
    )
  ) THEN
    RAISE EXCEPTION 'platform_branding_crud_capabilities_missing';
  END IF;

  IF EXISTS (
    SELECT roles.role, expected.capability_key
    FROM (values ('platform_admin'::public.app_role),('super_admin'::public.app_role)) AS roles(role)
    CROSS JOIN unnest(v_expected) AS expected(capability_key)
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.platform_role_capabilities rc
      JOIN public.platform_capabilities c ON c.id=rc.capability_id
      WHERE rc.role=roles.role AND c.capability_key=expected.capability_key AND c.is_active
    )
  ) THEN
    RAISE EXCEPTION 'platform_admin_or_super_admin_branding_crud_grants_missing';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.platform_role_capabilities rc
    JOIN public.platform_capabilities c ON c.id=rc.capability_id
    WHERE rc.role='licensee_admin'::public.app_role
      AND c.capability_key = any(v_expected)
  ) THEN
    RAISE EXCEPTION 'licensee_admin_must_not_receive_platform_branding_capabilities';
  END IF;

  IF has_function_privilege('anon','public.create_platform_branding(text,jsonb,boolean,uuid,text)','EXECUTE')
     OR has_function_privilege('authenticated','public.create_platform_branding(text,jsonb,boolean,uuid,text)','EXECUTE')
     OR has_function_privilege('anon','public.update_platform_branding(text,jsonb,boolean,integer,uuid,text)','EXECUTE')
     OR has_function_privilege('authenticated','public.update_platform_branding(text,jsonb,boolean,integer,uuid,text)','EXECUTE')
     OR has_function_privilege('anon','public.delete_platform_branding(text,integer,uuid,text)','EXECUTE')
     OR has_function_privilege('authenticated','public.delete_platform_branding(text,integer,uuid,text)','EXECUTE') THEN
    RAISE EXCEPTION 'branding_crud_rpcs_must_not_be_client_executable';
  END IF;

  IF NOT has_function_privilege('service_role','public.create_platform_branding(text,jsonb,boolean,uuid,text)','EXECUTE')
     OR NOT has_function_privilege('service_role','public.update_platform_branding(text,jsonb,boolean,integer,uuid,text)','EXECUTE')
     OR NOT has_function_privilege('service_role','public.delete_platform_branding(text,integer,uuid,text)','EXECUTE') THEN
    RAISE EXCEPTION 'branding_crud_service_role_grants_missing';
  END IF;

  IF EXISTS (
    SELECT lower(domain_name)
    FROM public.platform_branding_registry r
    CROSS JOIN LATERAL unnest(array[
      nullif(r.brand_config->>'customDomain',''),
      nullif(r.brand_config->>'controlDomain',''),
      nullif(r.brand_config->>'releaseDomain','')
    ]) AS domains(domain_name)
    WHERE r.is_public AND domain_name IS NOT NULL
    GROUP BY lower(domain_name) HAVING count(distinct r.brand_key) > 1
  ) THEN
    RAISE EXCEPTION 'public_branding_domain_collision';
  END IF;

  IF position('default_branding_cannot_be_deleted' in pg_get_functiondef(
    'public.delete_platform_branding(text,integer,uuid,text)'::regprocedure
  )) = 0 THEN
    RAISE EXCEPTION 'default_brand_deletion_guard_missing';
  END IF;
END
$$;
ROLLBACK;
