-- A revoked device may later sign in to a different account on the same handset.
-- Enforce token uniqueness only while a device registration is active.
BEGIN;
ALTER TABLE public.user_push_devices
  DROP CONSTRAINT IF EXISTS user_push_devices_token_hash_unique;
CREATE UNIQUE INDEX IF NOT EXISTS user_push_devices_active_token_hash_uidx
  ON public.user_push_devices(token_hash)
  WHERE enabled AND revoked_at IS NULL;
COMMIT;
