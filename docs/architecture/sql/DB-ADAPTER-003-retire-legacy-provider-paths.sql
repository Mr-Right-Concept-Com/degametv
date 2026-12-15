-- PROPOSAL ONLY — not a Supabase migration and not applied to any database.
-- DEG-BASE-001 / DB-ADAPTER-003
--
-- Purpose:
--   1. Preserve inactive legacy Vault secret references in the canonical capability registry.
--   2. Remove obsolete vendor-specific SQL RPCs and provider configuration tables.
--   3. Move the unused tenant gateway table out of the exposed public schema without losing rows.
--   4. Keep checkout transaction invariants and make its canonical registry check health-aware.
--
-- Preconditions (must be verified on a disposable copy before generating a real migration):
--   - All legacy payment/email config rows remain disabled and non-live.
--   - No pending guest payment order depends on the legacy configuration.
--   - Every application caller has moved to admin-provider-control and the generic provider runtime.
--   - No client/native caller uses the retired RPCs or public legacy tables.
--   - Generated Supabase types will be regenerated after application.
--
-- This proposal intentionally contains no provider-name allowlist or provider protocol logic.
-- Opaque provider keys are copied as data from the legacy rows into service_provider_bindings.

BEGIN;

DO $guard$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.payment_provider_configs
    WHERE is_enabled OR is_live
  ) THEN
    RAISE EXCEPTION 'legacy_payment_provider_config_active; reconcile and disable before retirement';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.email_provider_configs
    WHERE is_enabled OR is_live
  ) THEN
    RAISE EXCEPTION 'legacy_email_provider_config_active; reconcile and disable before retirement';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.payment_gateways
    WHERE is_live
  ) THEN
    RAISE EXCEPTION 'legacy_tenant_gateway_live; preserve and migrate live tenant routing before archive';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.guest_payment_orders o
    WHERE o.status = 'pending'
      AND EXISTS (
        SELECT 1 FROM public.payment_provider_configs p
        WHERE p.provider = o.provider
      )
  ) THEN
    RAISE EXCEPTION 'pending_guest_payment_orders_depend_on_legacy_config';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.payment_provider_configs p
    JOIN public.service_provider_bindings b
      ON b.capability = 'payments' AND b.provider_key = p.provider
    WHERE b.enabled = true OR b.is_live = true
  ) OR EXISTS (
    SELECT 1
    FROM public.email_provider_configs e
    JOIN public.service_provider_bindings b
      ON b.capability = 'email' AND b.provider_key = e.provider
    WHERE b.enabled = true OR b.is_live = true
  ) THEN
    RAISE EXCEPTION 'matching_generic_provider_binding_is_live; manual reconciliation required';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.payment_gateways
    WHERE nullif(btrim(test_secret_key), '') IS NOT NULL
       OR nullif(btrim(live_secret_key), '') IS NOT NULL
       OR nullif(btrim(webhook_secret), '') IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'legacy_tenant_gateway_secret_present; migrate through Vault before archive';
  END IF;
END
$guard$;

-- Preserve every legacy credential reference in the generic registry.
-- Existing generic rows are only enriched when a corresponding reference is absent;
-- their endpoints, routing priority, settings and state are not overwritten.
INSERT INTO public.service_provider_bindings (
  capability, provider_key, enabled, is_live, base_url, endpoints, settings,
  credential_secret_ref, webhook_secret_ref,
  test_credential_secret_ref, live_credential_secret_ref,
  test_webhook_secret_ref, live_webhook_secret_ref,
  priority, health_status, updated_at
)
SELECT
  'payments',
  p.provider,
  false,
  false,
  NULL,
  '{}'::jsonb,
  jsonb_strip_nulls(jsonb_build_object(
    'test_public_key', nullif(p.test_public_key, ''),
    'live_public_key', nullif(p.live_public_key, '')
  )),
  p.test_secret_ref,
  p.webhook_secret_ref,
  p.test_secret_ref,
  p.live_secret_ref,
  p.webhook_secret_ref,
  NULL,
  1000,
  'unknown',
  now()
FROM public.payment_provider_configs p
ON CONFLICT (capability, provider_key) DO UPDATE
SET
  credential_secret_ref = coalesce(public.service_provider_bindings.credential_secret_ref, EXCLUDED.credential_secret_ref),
  webhook_secret_ref = coalesce(public.service_provider_bindings.webhook_secret_ref, EXCLUDED.webhook_secret_ref),
  test_credential_secret_ref = coalesce(public.service_provider_bindings.test_credential_secret_ref, EXCLUDED.test_credential_secret_ref),
  live_credential_secret_ref = coalesce(public.service_provider_bindings.live_credential_secret_ref, EXCLUDED.live_credential_secret_ref),
  test_webhook_secret_ref = coalesce(public.service_provider_bindings.test_webhook_secret_ref, EXCLUDED.test_webhook_secret_ref),
  live_webhook_secret_ref = coalesce(public.service_provider_bindings.live_webhook_secret_ref, EXCLUDED.live_webhook_secret_ref),
  settings = public.service_provider_bindings.settings || EXCLUDED.settings,
  updated_at = now();

INSERT INTO public.service_provider_bindings (
  capability, provider_key, enabled, is_live, base_url, endpoints, settings,
  credential_secret_ref, test_credential_secret_ref, live_credential_secret_ref,
  priority, health_status, updated_at
)
SELECT
  'email',
  e.provider,
  false,
  false,
  NULL,
  '{}'::jsonb,
  jsonb_strip_nulls(jsonb_build_object(
    'from_name', e.from_name,
    'from_email', e.from_email,
    'reply_to', e.reply_to
  )),
  e.test_secret_ref,
  e.test_secret_ref,
  e.live_secret_ref,
  1000,
  'unknown',
  now()
FROM public.email_provider_configs e
ON CONFLICT (capability, provider_key) DO UPDATE
SET
  credential_secret_ref = coalesce(public.service_provider_bindings.credential_secret_ref, EXCLUDED.credential_secret_ref),
  test_credential_secret_ref = coalesce(public.service_provider_bindings.test_credential_secret_ref, EXCLUDED.test_credential_secret_ref),
  live_credential_secret_ref = coalesce(public.service_provider_bindings.live_credential_secret_ref, EXCLUDED.live_credential_secret_ref),
  settings = public.service_provider_bindings.settings || EXCLUDED.settings,
  updated_at = now();

-- Fail closed if any Vault reference would be orphaned by dropping the legacy tables.
DO $verify_refs$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.payment_provider_configs p
    WHERE (p.test_secret_ref IS NOT NULL OR p.live_secret_ref IS NOT NULL OR p.webhook_secret_ref IS NOT NULL)
      AND NOT EXISTS (
        SELECT 1
        FROM public.service_provider_bindings b
        WHERE b.capability = 'payments'
          AND b.provider_key = p.provider
          AND (
            (p.test_secret_ref IS NULL OR b.test_credential_secret_ref = p.test_secret_ref OR b.credential_secret_ref = p.test_secret_ref)
            AND (p.live_secret_ref IS NULL OR b.live_credential_secret_ref = p.live_secret_ref)
            AND (p.webhook_secret_ref IS NULL OR b.test_webhook_secret_ref = p.webhook_secret_ref OR b.webhook_secret_ref = p.webhook_secret_ref)
          )
      )
  ) THEN
    RAISE EXCEPTION 'payment_vault_reference_not_preserved';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.email_provider_configs e
    WHERE (e.test_secret_ref IS NOT NULL OR e.live_secret_ref IS NOT NULL)
      AND NOT EXISTS (
        SELECT 1
        FROM public.service_provider_bindings b
        WHERE b.capability = 'email'
          AND b.provider_key = e.provider
          AND (e.test_secret_ref IS NULL OR b.test_credential_secret_ref = e.test_secret_ref OR b.credential_secret_ref = e.test_secret_ref)
          AND (e.live_secret_ref IS NULL OR b.live_credential_secret_ref = e.live_secret_ref)
      )
  ) THEN
    RAISE EXCEPTION 'email_vault_reference_not_preserved';
  END IF;
END
$verify_refs$;

-- The current runtime and Admin UI use generic registry functions. Retire legacy
-- SECURITY DEFINER RPCs; DROP without CASCADE intentionally aborts on hidden dependencies.
DROP FUNCTION public.admin_configure_email_provider(text,text,text,text,text,boolean,boolean);
DROP FUNCTION public.admin_configure_payment_provider(text,text,text,text,text,text,boolean,boolean);
DROP FUNCTION public.get_email_provider_runtime_config();
DROP FUNCTION public.get_payment_provider_runtime_config(text);
DROP FUNCTION public.create_guest_payment_order(text,text,uuid,uuid,text,bigint,text,text,text,text);

DROP TABLE public.email_provider_configs;
DROP TABLE public.payment_provider_configs;

-- Preserve the three legacy tenant gateway rows in a private, non-Data-API archive.
-- No live gateway rows or populated secret columns were present in the audited snapshot.
CREATE SCHEMA IF NOT EXISTS legacy_provider_archive;
REVOKE ALL ON SCHEMA legacy_provider_archive FROM PUBLIC, anon, authenticated, service_role;
ALTER TABLE public.payment_gateways SET SCHEMA legacy_provider_archive;
REVOKE ALL ON TABLE legacy_provider_archive.payment_gateways FROM PUBLIC, anon, authenticated, service_role;
COMMENT ON TABLE legacy_provider_archive.payment_gateways IS
  'Archived legacy tenant gateway configuration. Not a runtime registry; retained for audit/recovery only.';

-- Defense in depth: the checkout transaction must independently require a healthy
-- generic binding, even though process-payment already routes via the healthy registry RPC.
CREATE OR REPLACE FUNCTION public.create_guest_payment_order_v3(
  p_provider text,
  p_reference text,
  p_screening_id uuid,
  p_tenant_id uuid,
  p_email text,
  p_amount_minor bigint,
  p_amount_major numeric,
  p_platform_fee_major numeric,
  p_currency text,
  p_location text,
  p_ticket_code text,
  p_watch_code text,
  p_app_origin text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_ticket uuid;
  v_lifecycle text;
  v_origin text;
BEGIN
  IF current_setting('request.jwt.claim.role', true) <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  IF p_provider !~ '^[a-z][a-z0-9_-]{1,63}$'
    OR p_reference !~ '^DTV_[A-Za-z0-9]+$'
    OR p_amount_minor <= 0
    OR p_amount_major <= 0
    OR p_platform_fee_major < 0
    OR p_platform_fee_major > p_amount_major
    OR p_currency !~ '^[A-Z]{3}$'
    OR p_location NOT IN ('nigeria', 'international')
    OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
    OR p_ticket_code !~ '^[A-F0-9]{8,64}$'
    OR p_watch_code !~ '^[a-f0-9]{40}$'
  THEN
    RAISE EXCEPTION 'invalid_order' USING ERRCODE = '22023';
  END IF;

  v_origin := p_app_origin;
  IF v_origin !~ '^https://[^/]+$' THEN
    RAISE EXCEPTION 'invalid_app_origin' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.service_provider_bindings b
    WHERE b.capability = 'payments'
      AND b.provider_key = p_provider
      AND b.enabled = true
      AND b.is_live = true
      AND b.health_status = 'healthy'
      AND b.removed_at IS NULL
      AND coalesce(b.settings->'supported_currencies', '[]'::jsonb) ? p_currency
  ) THEN
    RAISE EXCEPTION 'payment_provider_unavailable_for_currency' USING ERRCODE = '22023';
  END IF;

  SELECT lifecycle
    INTO v_lifecycle
  FROM public.screenings
  WHERE id = p_screening_id
    AND tenant_id = p_tenant_id
    AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'screening_unavailable' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.screening_tickets(
    tenant_id, screening_id, user_id, email, ticket_code, location, price, currency,
    addons, payment_status, payment_method, payment_reference, watch_code, ticket_kind
  )
  VALUES (
    p_tenant_id, p_screening_id, NULL, lower(trim(p_email)), p_ticket_code,
    p_location, p_amount_major, p_currency, '[]'::jsonb, 'pending', p_provider,
    p_reference, p_watch_code,
    CASE WHEN v_lifecycle = 'replay' THEN 'replay' ELSE 'live' END
  )
  RETURNING id INTO v_ticket;

  INSERT INTO public.guest_payment_orders(
    ticket_id, provider, provider_reference, email, amount_minor, currency,
    provider_mode, app_origin, platform_fee_major
  )
  VALUES (
    v_ticket, p_provider, p_reference, lower(trim(p_email)), p_amount_minor,
    p_currency, 'live', v_origin, p_platform_fee_major
  );

  RETURN v_ticket;
END;
$function$;

COMMIT;

-- Rehearsal acceptance:
--   * provider_boundary_baseline.sql passes after this proposal is converted to a
--     real timestamped migration and applied to a disposable DeGame database.
--   * legacy_provider_archive.payment_gateways contains the original three rows.
--   * all former payment/email Vault refs still resolve through service_provider_bindings.
--   * all five retired routines are absent and no SQL/source caller remains.
--   * create_guest_payment_order_v3 rejects disabled, unhealthy, non-live, removed,
--     or currency-ineligible bindings before creating any ticket/order rows.
--   * rerun lint, typecheck, build, Deno checks, a11y and authenticated E2E.
