-- Extend the existing provider registry with DNS resolution.
-- This migration is intentionally forward-only; it does not alter the baseline or archived history.
ALTER TABLE public.service_provider_bindings
  DROP CONSTRAINT IF EXISTS service_provider_bindings_capability_check;

ALTER TABLE public.service_provider_bindings
  ADD CONSTRAINT service_provider_bindings_capability_check
  CHECK (capability = ANY (ARRAY[
    'payments','identity','bank_verification','video_delivery','email',
    'live_streaming','fx_rates','storage','cdn','drm','sms','push',
    'geolocation','analytics','ai_text','ai_moderation','ai_embeddings',
    'dns_resolution'
  ]::text[]));

DO $migration$
DECLARE
  v_definition text;
  v_old text := '''payments'',''identity'',''bank_verification'',''video_delivery'',''email'',''live_streaming'',''fx_rates'',''storage'',''cdn'',''drm'',''sms'',''push'',''geolocation'',''analytics'',''ai_text'',''ai_moderation'',''ai_embeddings''';
  v_new text := v_old || ',''dns_resolution''';
BEGIN
  SELECT pg_get_functiondef('public.admin_configure_service_provider_modes(text,text,boolean,boolean,text,jsonb,jsonb,text,text,text,text,boolean)'::regprocedure)
    INTO v_definition;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'Provider admin RPC capability allowlist changed; refusing unsafe automated replacement.';
  END IF;
  EXECUTE replace(v_definition,v_old,v_new);
END
$migration$;
