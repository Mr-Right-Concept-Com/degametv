-- DEG-SECURITY-001: close client-role privilege inheritance and align payment origin policy.
-- Forward-only hardening. This repository change does not apply DDL to any remote database.
BEGIN;

-- Provider registry, secret versions and SLA escalation data are backend-only.
REVOKE ALL ON TABLE public.service_provider_bindings FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON TABLE public.support_sla_escalation_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.escalate_breached_support_tickets(integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.escalate_breached_support_tickets(integer) TO service_role;
REVOKE ALL ON TABLE public.payment_refunds FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.platform_security_alerts FROM PUBLIC, anon, authenticated;

-- Withdrawal bank coordinates and Vault references are not browser-readable.
REVOKE ALL ON TABLE public.withdrawal_requests FROM PUBLIC, anon, authenticated;
REVOKE SELECT (account_name,account_number,account_secret_ref,payout_provider_key,payout_reference,
  admin_note,failure_reason,approved_by,processing_by,rejected_by,fx_provider,fx_rate,fx_timestamp,
  original_currency,creator_base_currency,platform_base_currency,settlement_currency,payout_currency,
  approved_at,processing_at,paid_at,rejected_at)
  ON TABLE public.withdrawal_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT (id,user_id,amount,currency,bank_country,bank_name,status,created_at,updated_at)
  ON TABLE public.withdrawal_requests TO authenticated;

-- Screening comments are public-safe without exposing the submitter's email.
REVOKE SELECT ON TABLE public.screening_comments FROM PUBLIC, anon, authenticated;
REVOKE SELECT (email) ON TABLE public.screening_comments FROM PUBLIC, anon, authenticated;
GRANT SELECT (id,screening_id,nickname,comment,created_at)
  ON TABLE public.screening_comments TO anon, authenticated;

REVOKE ALL ON FUNCTION public.accept_studio_invitation(uuid,uuid,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_studio_invitation(uuid,uuid,text) TO service_role;

REVOKE ALL ON FUNCTION public.transition_withdrawal_request(uuid,text,uuid,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.transition_withdrawal_request(uuid,text,uuid,text) TO service_role;

REVOKE ALL ON FUNCTION public.get_media_worker_secret() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_media_worker_secret() TO service_role;
REVOKE ALL ON FUNCTION public.get_media_transcoder_callback_secret() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_media_transcoder_callback_secret() TO service_role;
REVOKE ALL ON FUNCTION public.resolve_platform_security_alert(uuid,uuid,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_platform_security_alert(uuid,uuid,text) TO service_role;
REVOKE ALL ON FUNCTION public.claim_media_processing_jobs(text,integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_media_processing_jobs(text,integer) TO service_role;
REVOKE ALL ON FUNCTION public.store_creator_vault_material(uuid,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_creator_vault_material(uuid,text,text) TO service_role;

-- Browser roles may read public branding, but only the service role may mutate it.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.platform_branding_registry FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.platform_branding_registry TO anon, authenticated;
REVOKE ALL ON FUNCTION public.update_platform_branding(text,jsonb,boolean,integer,uuid,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_platform_branding(text,jsonb,boolean,integer,uuid,text)
  TO service_role;

-- Provider runtime configuration returns decrypted Vault credentials; secret history is backend-only.
REVOKE ALL ON FUNCTION public.get_service_provider_runtime_config(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_service_provider_runtime_config(text) TO service_role;
REVOKE ALL ON TABLE public.service_provider_secret_versions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.service_provider_secret_versions TO service_role;

-- The browser keeps only the reviewed column-level Studio projection, never a table-wide read grant.
REVOKE SELECT ON TABLE public.studio_accounts FROM PUBLIC, anon, authenticated;
GRANT SELECT (id,user_id,tier,company_name,rights_declared,seats,status,created_at,updated_at,base_currency,entity_type,verification_status)
  ON TABLE public.studio_accounts TO authenticated;

-- A wallet ledger is immutable to browser clients; all reads and writes flow through owner-scoped RPCs.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.personal_wallet_ledger FROM PUBLIC, anon, authenticated;

-- Legacy playback authorization and payout secret retrieval are service-role adapter operations.
REVOKE ALL ON FUNCTION public.authorize_legacy_screening_ticket_playback(text,text,text,text,timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_legacy_screening_ticket_playback(text,text,text,text,timestamptz)
  TO service_role;
REVOKE ALL ON FUNCTION public.get_withdrawal_bank_details(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_withdrawal_bank_details(uuid) TO service_role;

-- The masked account-number constraint had an over-escaped star quantifier.
ALTER TABLE public.withdrawal_requests
  DROP CONSTRAINT IF EXISTS withdrawal_account_number_masked_check;
ALTER TABLE public.withdrawal_requests
  ADD CONSTRAINT withdrawal_account_number_masked_check
  CHECK (account_number ~ '^\*{4}[A-Za-z0-9]{4}$');

-- Test-mode loopback origins are allowed only for isolated test providers.
-- Live providers and all non-loopback origins remain HTTPS-only.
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
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_ticket uuid;
  v_lifecycle text;
  v_origin text;
  v_provider_mode text;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
  END IF;
  IF p_provider !~ '^[a-z][a-z0-9_-]{1,63}$'
    OR p_reference !~ '^DTV_[A-Za-z0-9]+$'
    OR p_amount_minor <= 0
    OR p_amount_major <= 0
    OR p_platform_fee_major < 0
    OR p_platform_fee_major > p_amount_major
    OR p_currency !~ '^[A-Z]{3}$'
    OR p_location NOT IN ('nigeria','international')
    OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
    OR p_ticket_code !~ '^[A-F0-9]{8,64}$'
    OR p_watch_code !~ '^[a-f0-9]{40}$' THEN
    RAISE EXCEPTION 'invalid_order' USING ERRCODE='22023';
  END IF;

  v_origin := p_app_origin;
  SELECT CASE WHEN b.is_live THEN 'live' ELSE 'test' END
    INTO v_provider_mode
  FROM public.service_provider_bindings b
  WHERE b.capability='payments'
    AND b.provider_key=p_provider
    AND b.enabled=true
    AND b.removed_at IS NULL
    AND b.health_status='healthy'
    AND coalesce(b.settings->'supported_currencies','[]'::jsonb) ? p_currency
  FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'payment_provider_unavailable_for_currency' USING ERRCODE='22023';
  END IF;

  IF v_origin IS NULL OR (
    v_origin !~ '^https://[^/]+$'
    AND NOT (v_provider_mode='test' AND v_origin ~ '^http://(localhost|127[.]0[.]0[.]1)(:[0-9]+)?$')
  ) THEN
    RAISE EXCEPTION 'invalid_app_origin' USING ERRCODE='22023';
  END IF;

  SELECT lifecycle INTO v_lifecycle
  FROM public.screenings
  WHERE id=p_screening_id AND tenant_id=p_tenant_id AND status='published';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'screening_unavailable' USING ERRCODE='22023';
  END IF;

  INSERT INTO public.screening_tickets(
    tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,
    payment_status,payment_method,payment_reference,watch_code,ticket_kind
  ) VALUES (
    p_tenant_id,p_screening_id,NULL,lower(trim(p_email)),p_ticket_code,p_location,
    p_amount_major,p_currency,'[]'::jsonb,'pending',p_provider,p_reference,p_watch_code,
    CASE WHEN v_lifecycle='replay' THEN 'replay' ELSE 'live' END
  ) RETURNING id INTO v_ticket;

  INSERT INTO public.guest_payment_orders(
    ticket_id,provider,provider_reference,email,amount_minor,currency,provider_mode,app_origin,platform_fee_major
  ) VALUES (
    v_ticket,p_provider,p_reference,lower(trim(p_email)),p_amount_minor,p_currency,v_provider_mode,v_origin,p_platform_fee_major
  );
  RETURN v_ticket;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_guest_payment_order_v3(text,text,uuid,uuid,text,bigint,numeric,numeric,text,text,text,text,text)
  TO service_role;

-- Every public SECURITY DEFINER routine pins pg_temp last in its search path.
ALTER FUNCTION public.cast_screening_poll_vote(uuid,uuid) SET search_path TO public, pg_temp;
ALTER FUNCTION public.release_expired_seat_holds() SET search_path TO public, pg_temp;
ALTER FUNCTION public.reserve_screening_seat(uuid,uuid,uuid,uuid,uuid,uuid,integer) SET search_path TO public, pg_temp;

-- Retire the provider-specific compatibility RPCs and tables. Refuse to discard
-- any configured provider or tenant gateway; a populated legacy installation
-- must first be migrated into service_provider_bindings through a reviewed process.
CREATE OR REPLACE FUNCTION public.admin_configure_email_provider(
  p_test_secret text DEFAULT NULL,
  p_live_secret text DEFAULT NULL,
  p_from_name text DEFAULT NULL,
  p_from_email text DEFAULT NULL,
  p_reply_to text DEFAULT NULL,
  p_enabled boolean DEFAULT false,
  p_live boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'legacy_email_provider_configuration_disabled' USING ERRCODE='0A000';
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_configure_payment_provider(
  p_provider text,
  p_test_public_key text DEFAULT NULL,
  p_test_secret text DEFAULT NULL,
  p_live_public_key text DEFAULT NULL,
  p_live_secret text DEFAULT NULL,
  p_webhook_secret text DEFAULT NULL,
  p_enabled boolean DEFAULT false,
  p_live boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'legacy_payment_provider_configuration_disabled' USING ERRCODE='0A000';
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_guest_payment_order(
  p_provider text,
  p_reference text,
  p_screening_id uuid,
  p_tenant_id uuid,
  p_email text,
  p_amount_minor bigint,
  p_currency text,
  p_location text,
  p_ticket_code text,
  p_watch_code text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'legacy_guest_payment_order_path_disabled' USING ERRCODE='0A000';
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_payment_provider_runtime_config(p_provider text)
RETURNS TABLE(provider text,is_enabled boolean,is_live boolean,public_key text,secret_key text,webhook_secret text)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'legacy_payment_runtime_configuration_disabled' USING ERRCODE='0A000';
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_email_provider_runtime_config()
RETURNS TABLE(is_enabled boolean,is_live boolean,api_key text,from_name text,from_email text,reply_to text)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RAISE EXCEPTION 'legacy_email_runtime_configuration_disabled' USING ERRCODE='0A000';
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_configure_email_provider(text,text,text,text,text,boolean,boolean)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_configure_payment_provider(text,text,text,text,text,text,boolean,boolean)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.create_guest_payment_order(text,text,uuid,uuid,text,bigint,text,text,text,text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_payment_provider_runtime_config(text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_email_provider_runtime_config()
  FROM PUBLIC, anon, authenticated, service_role;

-- Retire obsolete direct RPC paths. The current application uses the v3
-- guest-order contract, the priority-aware provider registry and the
-- service-role invitation acceptance endpoint.
REVOKE ALL ON FUNCTION public.create_guest_payment_order_v2(text,text,uuid,uuid,text,bigint,numeric,text,text,text,text,text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.accept_studio_invites()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_configure_service_provider(text,text,boolean,boolean,text,jsonb,jsonb,text,text,boolean)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_configure_service_provider_modes(text,text,boolean,boolean,text,jsonb,jsonb,text,text,text,text,boolean)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_configure_email_provider(text,text,text,text,text,boolean,boolean)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_configure_payment_provider(text,text,text,text,text,text,boolean,boolean)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_upsert_country_currency_rule(text,text,text,text,text,boolean,text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_upsert_feature_control(text,boolean,integer,text,jsonb,text)
  FROM PUBLIC, anon, authenticated, service_role;

-- Authenticated viewers use these self-service ticket and poll operations.
GRANT EXECUTE ON FUNCTION public.claim_live_guest_ticket(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cast_screening_poll_vote(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_screening_seat(uuid,uuid,uuid,uuid,uuid,uuid,integer) TO authenticated;

-- Future public-schema functions are private by default. Remove inherited
-- PUBLIC/anon execution from every existing SECURITY DEFINER routine except
-- the explicitly reviewed public feed/resolution contract.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
DO $public_definer_boundary$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS signature
    FROM pg_proc p
    WHERE p.prokind='f'
      AND p.prosecdef
      AND p.pronamespace='public'::regnamespace
      AND p.proname NOT IN (
        'get_content_support_feed',
        'get_event_contribution_feed',
        'get_event_contribution_leaderboard',
        'get_event_contribution_totals',
        'resolve_release_domain',
        'has_active_page_role',
        'is_screening_seat_available',
        'is_super_admin'
      )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', r.signature);
  END LOOP;
END;
$public_definer_boundary$;

-- Safe for anon: the helper returns false unless auth.uid() is non-null and matches its argument.
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO anon, authenticated;

-- Preserve the legacy provider configuration before retiring the old tables.
-- Credentials are Vault references; raw gateway secret fields must be empty.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO service_role;
CREATE TABLE IF NOT EXISTS private.legacy_provider_config_archive (
  archive_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_table text NOT NULL,
  source_key text NOT NULL,
  archived_at timestamptz NOT NULL DEFAULT now(),
  row_data jsonb NOT NULL,
  UNIQUE (source_table, source_key)
);
REVOKE ALL ON TABLE private.legacy_provider_config_archive FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE private.legacy_provider_config_archive TO service_role;

DO $legacy_provider_secret_integrity$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.payment_gateways
    WHERE test_secret_key IS NOT NULL OR live_secret_key IS NOT NULL OR webhook_secret IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'legacy_payment_gateway_raw_secret_requires_vault_migration';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.payment_provider_configs p
    WHERE (p.test_secret_ref IS NOT NULL AND NOT EXISTS (SELECT 1 FROM vault.secrets v WHERE v.id=p.test_secret_ref))
       OR (p.live_secret_ref IS NOT NULL AND NOT EXISTS (SELECT 1 FROM vault.secrets v WHERE v.id=p.live_secret_ref))
       OR (p.webhook_secret_ref IS NOT NULL AND NOT EXISTS (SELECT 1 FROM vault.secrets v WHERE v.id=p.webhook_secret_ref))
  ) THEN
    RAISE EXCEPTION 'legacy_payment_provider_vault_reference_missing';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.email_provider_configs e
    WHERE (e.test_secret_ref IS NOT NULL AND NOT EXISTS (SELECT 1 FROM vault.secrets v WHERE v.id=e.test_secret_ref))
       OR (e.live_secret_ref IS NOT NULL AND NOT EXISTS (SELECT 1 FROM vault.secrets v WHERE v.id=e.live_secret_ref))
  ) THEN
    RAISE EXCEPTION 'legacy_email_provider_vault_reference_missing';
  END IF;
END;
$legacy_provider_secret_integrity$;

INSERT INTO private.legacy_provider_config_archive(source_table,source_key,row_data)
SELECT 'payment_gateways',g.id::text,to_jsonb(g) FROM public.payment_gateways g
ON CONFLICT(source_table,source_key) DO NOTHING;
INSERT INTO private.legacy_provider_config_archive(source_table,source_key,row_data)
SELECT 'payment_provider_configs',p.provider,to_jsonb(p) FROM public.payment_provider_configs p
ON CONFLICT(source_table,source_key) DO NOTHING;
INSERT INTO private.legacy_provider_config_archive(source_table,source_key,row_data)
SELECT 'email_provider_configs',e.provider,to_jsonb(e) FROM public.email_provider_configs e
ON CONFLICT(source_table,source_key) DO NOTHING;

-- Move Vault references and non-secret configuration into the canonical registry.
UPDATE public.service_provider_bindings b
SET test_credential_secret_ref=coalesce(b.test_credential_secret_ref,p.test_secret_ref),
    live_credential_secret_ref=coalesce(b.live_credential_secret_ref,p.live_secret_ref),
    test_webhook_secret_ref=coalesce(b.test_webhook_secret_ref,CASE WHEN p.is_live THEN NULL ELSE p.webhook_secret_ref END),
    live_webhook_secret_ref=coalesce(b.live_webhook_secret_ref,CASE WHEN p.is_live THEN p.webhook_secret_ref ELSE NULL END),
    settings=coalesce(b.settings,'{}'::jsonb)||jsonb_build_object(
      'legacy_payment_provider_config',jsonb_build_object(
        'is_enabled',p.is_enabled,'is_live',p.is_live,
        'test_public_key',p.test_public_key,'live_public_key',p.live_public_key)),
    updated_at=now()
FROM public.payment_provider_configs p
WHERE b.capability='payments' AND b.provider_key=lower(p.provider);

UPDATE public.service_provider_bindings b
SET settings=coalesce(b.settings,'{}'::jsonb)||jsonb_build_object(
      'legacy_payment_gateways',g.gateway_rows),
    updated_at=now()
FROM (
  SELECT lower(gateway_name) provider_key,
         jsonb_agg(jsonb_build_object(
           'tenant_id',tenant_id,'is_enabled',is_enabled,'is_live',is_live,
           'test_public_key',test_public_key,'live_public_key',live_public_key,
           'settings',settings
         ) ORDER BY tenant_id) gateway_rows
  FROM public.payment_gateways
  GROUP BY lower(gateway_name)
) g
WHERE b.capability='payments' AND b.provider_key=g.provider_key;

INSERT INTO public.service_provider_bindings(
  capability,provider_key,display_name,enabled,is_live,priority,endpoints,settings,
  test_credential_secret_ref,live_credential_secret_ref,health_status,removed_at
)
SELECT 'email',lower(e.provider),e.provider,false,false,500,'{}'::jsonb,
       jsonb_build_object('from_name',e.from_name,'from_email',e.from_email,'reply_to',e.reply_to),
       e.test_secret_ref,e.live_secret_ref,'unknown',NULL
FROM public.email_provider_configs e
ON CONFLICT(capability,provider_key) DO UPDATE
SET display_name=coalesce(public.service_provider_bindings.display_name,excluded.display_name),
    test_credential_secret_ref=coalesce(public.service_provider_bindings.test_credential_secret_ref,excluded.test_credential_secret_ref),
    live_credential_secret_ref=coalesce(public.service_provider_bindings.live_credential_secret_ref,excluded.live_credential_secret_ref),
    settings=coalesce(public.service_provider_bindings.settings,'{}'::jsonb)||excluded.settings,
    enabled=false,is_live=false,updated_at=now();

-- The canonical binding remains disabled. Legacy test-only enabled flags are retained
-- in the private archive, never promoted into live provider activation.
UPDATE public.payment_provider_configs
SET is_enabled=false,is_live=false,test_public_key=NULL,live_public_key=NULL,
    test_secret_ref=NULL,live_secret_ref=NULL,webhook_secret_ref=NULL;
UPDATE public.email_provider_configs
SET is_enabled=false,is_live=false,test_secret_ref=NULL,live_secret_ref=NULL;
DELETE FROM public.payment_gateways;

DO $legacy_provider_data_guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.payment_gateways) THEN
    RAISE EXCEPTION 'legacy_payment_gateway_data_requires_reviewed_provider_migration';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.payment_provider_configs
    WHERE is_enabled OR test_public_key IS NOT NULL OR live_public_key IS NOT NULL
      OR test_secret_ref IS NOT NULL OR live_secret_ref IS NOT NULL OR webhook_secret_ref IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'legacy_payment_provider_data_requires_reviewed_provider_migration';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.email_provider_configs
    WHERE is_enabled OR test_secret_ref IS NOT NULL OR live_secret_ref IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'legacy_email_provider_data_requires_reviewed_provider_migration';
  END IF;
END;
$legacy_provider_data_guard$;

DROP TABLE public.payment_gateways;
DROP TABLE public.payment_provider_configs;
DROP TABLE public.email_provider_configs;

COMMIT;
