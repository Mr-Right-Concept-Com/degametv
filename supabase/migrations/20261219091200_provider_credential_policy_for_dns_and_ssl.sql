-- Make provider authentication declarative and require authenticated SSL callbacks.
-- DNS resolvers may be public; credential policy is an adapter setting.
DO $migration$
DECLARE
  v_definition text;
  v_old text := 'if p_enabled and (case when p_is_live then v_live_credential else v_test_credential end) is null then raise exception ''provider_credential_required'';end if;';
  v_new text := 'if p_enabled and coalesce(nullif(p_settings->>''credential_required'','''')::boolean,p_capability <> ''dns_resolution'') and (case when p_is_live then v_live_credential else v_test_credential end) is null then raise exception ''provider_credential_required'';end if;' || E'\n ' ||
    'if p_enabled and p_capability = ''domain_ssl'' and (case when p_is_live then v_live_webhook else v_test_webhook end) is null then raise exception ''provider_webhook_secret_required'';end if;';
BEGIN
  SELECT pg_get_functiondef('public.admin_configure_service_provider_modes(text,text,boolean,boolean,text,jsonb,jsonb,text,text,text,text,boolean)'::regprocedure)
    INTO v_definition;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Provider credential policy source changed; refusing unsafe migration.';
  END IF;
  EXECUTE replace(v_definition,v_old,v_new);
END
$migration$;
