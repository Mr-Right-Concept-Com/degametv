-- Forward-only correction: platform_settings.setting_value is jsonb.
DO $migration$
DECLARE
  v_definition text;
  v_old constant text := $old$regexp_replace(setting_value,'^https?://','', 'i')$old$;
  v_new constant text := $new$regexp_replace(setting_value #>> '{}','^https?://','', 'i')$new$;
BEGIN
  SELECT pg_get_functiondef('public.register_release_domain(uuid,text,text,jsonb)'::regprocedure)
    INTO v_definition;
  IF position(v_new IN v_definition)>0 THEN RETURN; END IF;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'register_release_domain JSONB origin expression drift; refusing rewrite';
  END IF;
  EXECUTE replace(v_definition,v_old,v_new);
END
$migration$;