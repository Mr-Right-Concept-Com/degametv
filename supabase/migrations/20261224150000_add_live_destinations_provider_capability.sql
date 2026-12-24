-- Additive provider capability registration only.
-- This migration is committed for review; it has NOT been applied to production.
ALTER TABLE public.service_provider_bindings
  DROP CONSTRAINT IF EXISTS service_provider_bindings_capability_check;

ALTER TABLE public.service_provider_bindings
  ADD CONSTRAINT service_provider_bindings_capability_check
  CHECK (capability = ANY (ARRAY[
    'payments','identity','bank_verification','video_delivery','email','live_streaming',
    'live_destinations','fx_rates','storage','cdn','drm','sms','push','geolocation',
    'analytics','ai_text','ai_moderation','ai_embeddings','dns_resolution','domain_ssl',
    'media_storage','media_scanner','media_transcoder'
  ]::text[]));
