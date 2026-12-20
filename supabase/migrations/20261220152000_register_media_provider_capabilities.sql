-- Media ingest is a first-class provider capability group. These are
-- capability identifiers, not vendor/provider names.
BEGIN;
ALTER TABLE public.service_provider_bindings
  DROP CONSTRAINT IF EXISTS service_provider_bindings_capability_check;
ALTER TABLE public.service_provider_bindings
  ADD CONSTRAINT service_provider_bindings_capability_check
  CHECK (capability = ANY (ARRAY[
    'payments','identity','bank_verification','video_delivery','email',
    'live_streaming','fx_rates','storage','cdn','drm','sms','push',
    'geolocation','analytics','ai_text','ai_moderation','ai_embeddings',
    'dns_resolution','domain_ssl','media_storage','media_scanner','media_transcoder'
  ]::text[]));
COMMIT;
