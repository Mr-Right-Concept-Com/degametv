-- Local-only deterministic fixtures for migration replay and SQL contract tests.
-- This file is invoked only by the isolated migration-replay workflow, never by db push.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_cron;

INSERT INTO auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) VALUES (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'ci-super-admin@example.invalid',
  crypt(gen_random_uuid()::text, gen_salt('bf')),
  now(),
  '',
  '',
  '',
  '',
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"CI Super Admin"}'::jsonb,
  now(),
  now()
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (provider_id,user_id,identity_data,provider,created_at,updated_at)
VALUES (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  '{"sub":"00000000-0000-4000-8000-000000000001","email":"ci-super-admin@example.invalid","email_verified":true}'::jsonb,
  'email',
  now(),
  now()
)
ON CONFLICT (provider_id,provider) DO UPDATE
SET user_id=EXCLUDED.user_id,identity_data=EXCLUDED.identity_data,updated_at=now();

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


-- Disposable CI only: permit the isolated in-network HTTP contract provider.
-- Production migrations retain the HTTPS-only provider URL constraint unchanged.
ALTER TABLE public.service_provider_bindings
  DROP CONSTRAINT IF EXISTS service_provider_bindings_base_url_check;
ALTER TABLE public.service_provider_bindings
  ADD CONSTRAINT service_provider_bindings_base_url_check
  CHECK (
    base_url IS NULL
    OR (
      (base_url ~ '^https://' AND base_url !~* '^https://[^/]*@')
      OR base_url IN ('http://de-game-ci-playback:3000', 'http://127.0.0.1:3000')
    )
  );

-- Synthetic viewer journey fixture. This file is loaded only into the disposable local CI database.
INSERT INTO auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) VALUES (
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'ci-viewer@example.invalid',
  crypt('ci-viewer-only-2026-12-20', gen_salt('bf')),
  now(),
  '',
  '',
  '',
  '',
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"CI Viewer"}'::jsonb,
  now(),
  now()
)
ON CONFLICT (id) DO UPDATE
SET encrypted_password = EXCLUDED.encrypted_password,
    email_confirmed_at = EXCLUDED.email_confirmed_at,
    confirmation_token = EXCLUDED.confirmation_token,
    recovery_token = EXCLUDED.recovery_token,
    email_change_token_new = EXCLUDED.email_change_token_new,
    email_change = EXCLUDED.email_change,
    raw_user_meta_data = EXCLUDED.raw_user_meta_data,
    updated_at = now();

INSERT INTO auth.identities (provider_id,user_id,identity_data,provider,created_at,updated_at)
VALUES (
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000002',
  '{"sub":"00000000-0000-4000-8000-000000000002","email":"ci-viewer@example.invalid","email_verified":true}'::jsonb,
  'email',
  now(),
  now()
)
ON CONFLICT (provider_id,provider) DO UPDATE
SET user_id=EXCLUDED.user_id,identity_data=EXCLUDED.identity_data,updated_at=now();

INSERT INTO public.tenants (id, name, slug, type)
VALUES (
  '00000000-0000-4000-8000-000000000101',
  'DeGame Isolated CI',
  'degame-isolated-ci',
  'platform'
)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name, slug = EXCLUDED.slug, type = EXCLUDED.type, updated_at = now();

INSERT INTO public.content (
  id, tenant_id, creator_id, title, slug, type, status, monetization, lifecycle_state
) VALUES (
  '00000000-0000-4000-8000-000000000102',
  '00000000-0000-4000-8000-000000000101',
  '00000000-0000-4000-8000-000000000001',
  'CI Viewer Journey',
  'ci-viewer-journey-content',
  'movie',
  'draft',
  'tvod',
  'DRAFT'
)
ON CONFLICT (id) DO UPDATE
SET tenant_id = EXCLUDED.tenant_id, creator_id = EXCLUDED.creator_id,
    title = EXCLUDED.title, slug = EXCLUDED.slug, type = EXCLUDED.type,
    monetization = EXCLUDED.monetization, updated_at = now();

-- Exercise the same valid lifecycle transitions as production; never insert published content directly.
UPDATE public.content SET lifecycle_state = 'REVIEW'
WHERE id = '00000000-0000-4000-8000-000000000102' AND lifecycle_state = 'DRAFT';
UPDATE public.content SET lifecycle_state = 'APPROVED'
WHERE id = '00000000-0000-4000-8000-000000000102' AND lifecycle_state = 'REVIEW';
UPDATE public.content SET lifecycle_state = 'PUBLISHED', status = 'published'
WHERE id = '00000000-0000-4000-8000-000000000102' AND lifecycle_state = 'APPROVED';

INSERT INTO public.screenings (
  id, tenant_id, content_id, title, slug, screening_date, status, lifecycle,
  replay_price_ngn, replay_base_price, base_price, base_currency, replay_access_hours,
  location_pricing, allowed_countries, blocked_countries, territory_allowlist,
  territory_blocklist, event_visibility, invite_only, release_access_at, event_timezone,
  sales_open_at, sales_close_at, max_streams_per_ticket, max_concurrent_streams
) VALUES (
  '00000000-0000-4000-8000-000000000103',
  '00000000-0000-4000-8000-000000000101',
  '00000000-0000-4000-8000-000000000102',
  'CI Viewer Journey',
  'ci-viewer-journey',
  now() - interval '1 day',
  'published',
  'replay',
  5000,
  5000,
  5000,
  'NGN',
  72,
  '{"nigeria":5000,"international":15}'::jsonb,
  ARRAY['NG']::text[],
  ARRAY[]::text[],
  ARRAY['NG']::text[],
  ARRAY[]::text[],
  'public',
  false,
  now() - interval '1 day',
  'Africa/Lagos',
  now() - interval '30 days',
  now() + interval '30 days',
  5,
  2
)
ON CONFLICT (id) DO UPDATE
SET tenant_id = EXCLUDED.tenant_id, content_id = EXCLUDED.content_id,
    title = EXCLUDED.title, slug = EXCLUDED.slug, screening_date = EXCLUDED.screening_date,
    status = EXCLUDED.status, lifecycle = EXCLUDED.lifecycle,
    replay_price_ngn = EXCLUDED.replay_price_ngn, replay_base_price = EXCLUDED.replay_base_price,
    base_price = EXCLUDED.base_price, base_currency = EXCLUDED.base_currency,
    replay_access_hours = EXCLUDED.replay_access_hours, location_pricing = EXCLUDED.location_pricing,
    allowed_countries = EXCLUDED.allowed_countries, blocked_countries = EXCLUDED.blocked_countries,
    territory_allowlist = EXCLUDED.territory_allowlist, territory_blocklist = EXCLUDED.territory_blocklist,
    event_visibility = EXCLUDED.event_visibility, invite_only = EXCLUDED.invite_only,
    release_access_at = EXCLUDED.release_access_at, event_timezone = EXCLUDED.event_timezone,
    sales_open_at = EXCLUDED.sales_open_at, sales_close_at = EXCLUDED.sales_close_at,
    max_streams_per_ticket = EXCLUDED.max_streams_per_ticket,
    max_concurrent_streams = EXCLUDED.max_concurrent_streams, updated_at = now();

INSERT INTO public.platform_feature_controls (
  feature_key, enabled, rollout_percentage, release_state, config, change_reason, updated_by
) VALUES (
  'cinema.ticketing', true, 100, 'released', '{}'::jsonb,
  'Disposable local CI viewer journey fixture',
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (feature_key) DO UPDATE
SET enabled = EXCLUDED.enabled, rollout_percentage = EXCLUDED.rollout_percentage,
    release_state = EXCLUDED.release_state, config = EXCLUDED.config,
    change_reason = EXCLUDED.change_reason, updated_by = EXCLUDED.updated_by, updated_at = now();

INSERT INTO public.country_currency_rules (
  country_code, currency_code, currency_symbol, locale_code, timezone_name, enabled, source, metadata
) VALUES (
  'NG', 'NGN', '₦', 'en-NG', 'Africa/Lagos', true, 'ci_fixture', '{"isolated":true}'::jsonb
)
ON CONFLICT (country_code) DO UPDATE
SET currency_code = EXCLUDED.currency_code, currency_symbol = EXCLUDED.currency_symbol,
    locale_code = EXCLUDED.locale_code, timezone_name = EXCLUDED.timezone_name,
    enabled = EXCLUDED.enabled, source = EXCLUDED.source, metadata = EXCLUDED.metadata, updated_at = now();

INSERT INTO public.personal_wallet_accounts (user_id, currency, balance_minor)
VALUES ('00000000-0000-4000-8000-000000000002', 'NGN', 1000000)
ON CONFLICT (user_id, currency) DO UPDATE
SET balance_minor = EXCLUDED.balance_minor, updated_at = now();

INSERT INTO public.personal_wallet_ledger (
  user_id, currency, entry_type, amount_minor, balance_after_minor, idempotency_key, reference, metadata
) VALUES (
  '00000000-0000-4000-8000-000000000002',
  'NGN',
  'topup_credit',
  1000000,
  1000000,
  'ci-fixture-wallet-credit-ngn',
  'CI-FIXTURE-WALLET-CREDIT',
  '{"isolated":true,"fixture":"viewer-wallet-playback"}'::jsonb
)
ON CONFLICT (user_id, idempotency_key) DO NOTHING;

SELECT vault.create_secret(:'playback_token', 'degame-ci-playback-credential', 'Disposable local CI playback provider credential', null) AS ci_playback_secret_id \gset

INSERT INTO public.service_provider_bindings (
  id, capability, provider_key, enabled, is_live, base_url, endpoints, settings,
  test_credential_secret_ref, health_status, health_checked_at, priority, updated_by
) VALUES (
  '00000000-0000-4000-8000-000000000104',
  'video_delivery',
  'ci-local-media',
  true,
  false,
  'http://de-game-ci-playback:3000',
  '{"playback_authorize":"/authorize"}'::jsonb,
  '{"credential_header":"Authorization","credential_prefix":"Bearer ","allowed_playback_origins":["https://example.test"]}'::jsonb,
  :'ci_playback_secret_id'::uuid,
  'healthy',
  now(),
  1,
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (capability, provider_key) DO UPDATE
SET enabled = EXCLUDED.enabled, is_live = EXCLUDED.is_live, base_url = EXCLUDED.base_url,
    endpoints = EXCLUDED.endpoints, settings = EXCLUDED.settings,
    test_credential_secret_ref = EXCLUDED.test_credential_secret_ref,
    health_status = EXCLUDED.health_status, health_checked_at = EXCLUDED.health_checked_at,
    priority = EXCLUDED.priority, updated_by = EXCLUDED.updated_by, updated_at = now();

INSERT INTO public.service_provider_bindings (
  id, capability, provider_key, enabled, is_live, base_url, endpoints, settings,
  test_credential_secret_ref, health_status, health_checked_at, priority, updated_by
) VALUES (
  '00000000-0000-4000-8000-000000000105',
  'video_delivery',
  'ci-local-media-loopback',
  true,
  false,
  'http://127.0.0.1:3000',
  '{"playback_authorize":"/authorize"}'::jsonb,
  '{"credential_header":"Authorization","credential_prefix":"Bearer ","allowed_playback_origins":["https://example.test"]}'::jsonb,
  :'ci_playback_secret_id'::uuid,
  'healthy',
  now(),
  2,
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (capability, provider_key) DO UPDATE
SET enabled = EXCLUDED.enabled, is_live = EXCLUDED.is_live, base_url = EXCLUDED.base_url,
    endpoints = EXCLUDED.endpoints, settings = EXCLUDED.settings,
    test_credential_secret_ref = EXCLUDED.test_credential_secret_ref,
    health_status = EXCLUDED.health_status, health_checked_at = EXCLUDED.health_checked_at,
    priority = EXCLUDED.priority, updated_by = EXCLUDED.updated_by, updated_at = now();


INSERT INTO public.service_provider_bindings (
  id, capability, provider_key, enabled, is_live, base_url, endpoints, settings,
  test_credential_secret_ref, health_status, health_checked_at, priority, updated_by
) VALUES (
  '00000000-0000-4000-8000-000000000106',
  'live_streaming',
  'ci-local-media',
  true,
  false,
  'http://de-game-ci-playback:3000',
  '{"playback_authorize":"/authorize"}'::jsonb,
  '{"credential_header":"Authorization","credential_prefix":"Bearer ","allowed_playback_origins":["https://example.test"]}'::jsonb,
  :'ci_playback_secret_id'::uuid,
  'healthy',
  now(),
  1,
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (capability, provider_key) DO UPDATE
SET enabled = EXCLUDED.enabled, is_live = EXCLUDED.is_live, base_url = EXCLUDED.base_url,
    endpoints = EXCLUDED.endpoints, settings = EXCLUDED.settings,
    test_credential_secret_ref = EXCLUDED.test_credential_secret_ref,
    health_status = EXCLUDED.health_status, health_checked_at = EXCLUDED.health_checked_at,
    priority = EXCLUDED.priority, updated_by = EXCLUDED.updated_by, updated_at = now();

INSERT INTO public.service_provider_bindings (
  id, capability, provider_key, enabled, is_live, base_url, endpoints, settings,
  test_credential_secret_ref, health_status, health_checked_at, priority, updated_by
) VALUES (
  '00000000-0000-4000-8000-000000000107',
  'payments',
  'ci-local-payments',
  true,
  false,
  'http://de-game-ci-playback:3000',
  '{"checkout_initialize":"/checkout","payment_verify":"/verify","refund":"/refund"}'::jsonb,
  '{"checkout_adapter":"generic","verification_adapter":"generic","webhook_adapter":"generic","credential_header":"Authorization","credential_prefix":"Bearer ","supported_currencies":["NGN"],"allowed_checkout_origins":["https://example.test"],"verify_method":"POST","verify_reference_mode":"body","verify_reference_field":"reference"}'::jsonb,
  :'ci_playback_secret_id'::uuid,
  'healthy',
  now(),
  1,
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (capability, provider_key) DO UPDATE
SET enabled = EXCLUDED.enabled, is_live = EXCLUDED.is_live, base_url = EXCLUDED.base_url,
    endpoints = EXCLUDED.endpoints, settings = EXCLUDED.settings,
    test_credential_secret_ref = EXCLUDED.test_credential_secret_ref,
    health_status = EXCLUDED.health_status, health_checked_at = EXCLUDED.health_checked_at,
    priority = EXCLUDED.priority, updated_by = EXCLUDED.updated_by, updated_at = now();

INSERT INTO public.service_provider_bindings (
  id, capability, provider_key, enabled, is_live, base_url, endpoints, settings,
  test_credential_secret_ref, health_status, health_checked_at, priority, updated_by
) VALUES (
  '00000000-0000-4000-8000-000000000108',
  'email',
  'ci-local-email',
  true,
  false,
  'http://de-game-ci-playback:3000',
  '{"send_email":"/send-email"}'::jsonb,
  '{"adapter":"generic","credential_header":"Authorization","credential_prefix":"Bearer ","from_email":"noreply@degame.invalid","from_name":"DeGame CI"}'::jsonb,
  :'ci_playback_secret_id'::uuid,
  'healthy',
  now(),
  1,
  '00000000-0000-4000-8000-000000000001'
)
ON CONFLICT (capability, provider_key) DO UPDATE
SET enabled = EXCLUDED.enabled, is_live = EXCLUDED.is_live, base_url = EXCLUDED.base_url,
    endpoints = EXCLUDED.endpoints, settings = EXCLUDED.settings,
    test_credential_secret_ref = EXCLUDED.test_credential_secret_ref,
    health_status = EXCLUDED.health_status, health_checked_at = EXCLUDED.health_checked_at,
    priority = EXCLUDED.priority, updated_by = EXCLUDED.updated_by, updated_at = now();

COMMIT;
