-- Atomic, append-only rollback for provider credential references.
-- Existing history is preserved; this migration extends its audit metadata only.
ALTER TABLE public.service_provider_secret_versions
  ADD COLUMN IF NOT EXISTS actor_uuid uuid,
  ADD COLUMN IF NOT EXISTS previous_version integer,
  ADD COLUMN IF NOT EXISTS reason text;

UPDATE public.service_provider_secret_versions
SET actor_uuid = created_by
WHERE actor_uuid IS NULL AND created_by IS NOT NULL;

CREATE OR REPLACE FUNCTION public.rollback_service_provider_secret_version(
  p_capability text,
  p_provider text,
  p_secret_kind text,
  p_target_version integer DEFAULT NULL,
  p_actor_uuid uuid DEFAULT NULL,
  p_reason text DEFAULT 'admin_rollback'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_binding public.service_provider_bindings%ROWTYPE;
  v_current_ref uuid;
  v_current_version integer;
  v_target public.service_provider_secret_versions%ROWTYPE;
  v_new_version integer;
  v_reason text;
BEGIN
  IF p_secret_kind NOT IN ('test', 'live') THEN
    RAISE EXCEPTION 'secret_kind must be test or live';
  END IF;
  IF p_actor_uuid IS NULL THEN
    RAISE EXCEPTION 'actor UUID is required';
  END IF;

  SELECT *
    INTO v_binding
    FROM public.service_provider_bindings
   WHERE capability = p_capability
     AND provider_key = p_provider
     AND removed_at IS NULL
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'provider binding not found';
  END IF;

  v_current_ref := CASE p_secret_kind
    WHEN 'test' THEN v_binding.test_credential_secret_ref
    ELSE v_binding.live_credential_secret_ref
  END;

  SELECT max(version)
    INTO v_current_version
    FROM public.service_provider_secret_versions
   WHERE capability = p_capability
     AND provider_key = p_provider
     AND secret_kind = p_secret_kind
     AND secret_ref = v_current_ref;

  IF p_target_version IS NULL THEN
    SELECT *
      INTO v_target
      FROM public.service_provider_secret_versions
     WHERE capability = p_capability
       AND provider_key = p_provider
       AND secret_kind = p_secret_kind
       AND retired_at IS NULL
       AND (v_current_version IS NULL OR version < v_current_version)
     ORDER BY version DESC
     LIMIT 1;
  ELSE
    SELECT *
      INTO v_target
      FROM public.service_provider_secret_versions
     WHERE capability = p_capability
       AND provider_key = p_provider
       AND secret_kind = p_secret_kind
       AND version = p_target_version
     LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'target provider secret version not found';
  END IF;

  SELECT COALESCE(max(version), 0) + 1
    INTO v_new_version
    FROM public.service_provider_secret_versions
   WHERE capability = p_capability
     AND provider_key = p_provider
     AND secret_kind = p_secret_kind;

  v_reason := COALESCE(NULLIF(btrim(p_reason), ''), 'admin_rollback');

  IF p_secret_kind = 'test' THEN
    UPDATE public.service_provider_bindings
       SET test_credential_secret_ref = v_target.secret_ref,
           updated_at = now(),
           updated_by = p_actor_uuid
     WHERE id = v_binding.id;
  ELSE
    UPDATE public.service_provider_bindings
       SET live_credential_secret_ref = v_target.secret_ref,
           updated_at = now(),
           updated_by = p_actor_uuid
     WHERE id = v_binding.id;
  END IF;

  INSERT INTO public.service_provider_secret_versions (
    capability, provider_key, secret_kind, version, secret_ref,
    created_by, actor_uuid, previous_version, reason
  ) VALUES (
    p_capability, p_provider, p_secret_kind, v_new_version, v_target.secret_ref,
    p_actor_uuid, p_actor_uuid, v_target.version, v_reason
  );

  RETURN jsonb_build_object(
    'ok', true,
    'capability', p_capability,
    'provider', p_provider,
    'secret_kind', p_secret_kind,
    'restored_from_version', v_target.version,
    'new_version', v_new_version,
    'vault_ref_present', true
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.rollback_service_provider_secret_version(text, text, text, integer, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rollback_service_provider_secret_version(text, text, text, integer, uuid, text) TO service_role;
