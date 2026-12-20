-- Local-only deterministic fixtures for migration replay and SQL contract tests.
-- This file is invoked only by the isolated migration-replay workflow, never by db push.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_cron;

INSERT INTO auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) VALUES (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'ci-super-admin@example.invalid',
  crypt(gen_random_uuid()::text, gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"CI Super Admin"}'::jsonb,
  now(),
  now()
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT '00000000-0000-4000-8000-000000000001', 'super_admin'
WHERE NOT EXISTS (
  SELECT 1 FROM public.user_roles
  WHERE user_id = '00000000-0000-4000-8000-000000000001'
    AND role::text = 'super_admin'
);

INSERT INTO public.platform_settings (setting_key, setting_value, description, is_public)
VALUES
  ('base_currency', to_jsonb('USD'::text), 'Isolated SQL test fixture', false),
  ('public_site_url', to_jsonb('https://example.test'::text), 'Isolated SQL test fixture', true),
  ('commission_rates', '{"creator":0.10}'::jsonb, 'Isolated SQL test fixture', false),
  ('domain_settings', '{"controlDomain":"example.test","releaseDomain":"example.test"}'::jsonb, 'Isolated SQL test fixture', true)
ON CONFLICT (setting_key) DO UPDATE
SET setting_value = EXCLUDED.setting_value,
    description = EXCLUDED.description,
    is_public = EXCLUDED.is_public,
    updated_at = now();

INSERT INTO public.platform_branding_registry (
  brand_key, brand_config, is_public, version, updated_by
) VALUES (
  'platform.default',
  '{"name":"CI fixture","customDomain":"example.test","controlDomain":"example.test","releaseDomain":"example.test"}'::jsonb,
  true,
  1,
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (brand_key) DO UPDATE
SET brand_config = EXCLUDED.brand_config,
    is_public = EXCLUDED.is_public,
    version = 1,
    updated_by = EXCLUDED.updated_by,
    updated_at = now();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'degame-media-worker-token') THEN
    PERFORM vault.create_secret(encode(gen_random_bytes(32), 'hex'), 'degame-media-worker-token', 'Isolated CI fixture secret', null);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'degame-media-transcoder-callback-token') THEN
    PERFORM vault.create_secret(encode(gen_random_bytes(32), 'hex'), 'degame-media-transcoder-callback-token', 'Isolated CI fixture secret', null);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'degame-media-ingest-worker' AND active) THEN
    PERFORM cron.schedule('degame-media-ingest-worker', '*/5 * * * *', 'SELECT 1');
  END IF;
END
$$;

COMMIT;
