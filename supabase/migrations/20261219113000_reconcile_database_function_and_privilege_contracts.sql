-- Forward-only reconciliation of live database function and privilege contracts.
-- This migration intentionally preserves the production baseline and historical migrations.
-- Every source rewrite is guarded against drift; an unexpected definition aborts the migration.

DO $migration$
DECLARE
  v_definition text;
  v_old text;
  v_new text;
  v_count integer;
BEGIN
  -- Wallet activity: name every CTE output column from the first UNION branch.
  SELECT pg_get_functiondef('public.get_my_wallet_activity(integer,timestamptz)'::regprocedure)
    INTO v_definition;
  v_old := $old$select st.id,'ticket_purchase'::text,'outgoing'::text,st.price,coalesce(st.currency,'NGN')::text,coalesce(st.payment_status,'unknown')::text,coalesce(s.title,'Screening ticket')::text,coalesce(nullif(p.display_name,''),nullif(p.full_name,''),'Creator')::text,st.payment_reference::text,st.created_at$old$;
  v_new := $new$select st.id as id,'ticket_purchase'::text as activity_type,'outgoing'::text as direction,st.price as amount_major,coalesce(st.currency,'NGN')::text as currency,coalesce(st.payment_status,'unknown')::text as status,coalesce(s.title,'Screening ticket')::text as description,coalesce(nullif(p.display_name,''),nullif(p.full_name,''),'Creator')::text as counterparty,st.payment_reference::text as reference,st.created_at as created_at$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'get_my_wallet_activity source drift; refusing function rewrite';
  END IF;
  EXECUTE replace(v_definition,v_old,v_new);

  -- Stream status is the canonical enum: scheduled/live/ended/cancelled.
  SELECT pg_get_functiondef('public.claim_free_live_ticket(uuid)'::regprocedure)
    INTO v_definition;
  v_old := $old$status in ('scheduled','live','starting')$old$;
  v_new := $new$status in ('scheduled','live')$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'claim_free_live_ticket stream lifecycle source drift';
  END IF;
  EXECUTE replace(v_definition,v_old,v_new);

  -- Contribution feed: qualify screening identifiers that collide with OUT parameters.
  SELECT pg_get_functiondef('public.get_event_contribution_feed(uuid,uuid)'::regprocedure)
    INTO v_definition;
  v_old := $old$select id,event_visibility,invite_only,status into v_screening_id,v_visibility,v_invite_only,v_status
  from public.screenings where id=p_screening_id;$old$;
  v_new := $new$select s.id,s.event_visibility,s.invite_only,s.status into v_screening_id,v_visibility,v_invite_only,v_status
  from public.screenings s where s.id=p_screening_id;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'get_event_contribution_feed direct-screening lookup source drift';
  END IF;
  v_definition := replace(v_definition,v_old,v_new);
  v_old := $old$select id,event_visibility,invite_only,status into v_screening_id,v_visibility,v_invite_only,v_status
   from public.screenings where id=v_screening_id;$old$;
  v_new := $new$select s.id,s.event_visibility,s.invite_only,s.status into v_screening_id,v_visibility,v_invite_only,v_status
   from public.screenings s where s.id=v_screening_id;$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'get_event_contribution_feed stream-screening lookup source drift';
  END IF;
  v_definition := replace(v_definition,v_old,v_new);
  v_old := $old$v_status not in ('published','scheduled','live','starting')$old$;
  v_new := $new$v_status not in ('published','scheduled','live')$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'get_event_contribution_feed lifecycle source drift';
  END IF;
  EXECUTE replace(v_definition,v_old,v_new);

  -- A content may have one platform subdomain and one custom domain; the
  -- canonical unique key is (content_id, domain_kind), not content_id alone.
  SELECT pg_get_functiondef('public.register_release_domain(uuid,text,text,jsonb)'::regprocedure)
    INTO v_definition;
  v_old := $old$select setting_value->>'releaseDomain' into v_root from public.platform_settings where setting_key='domain_settings';$old$;
  v_new := $new$select split_part(regexp_replace(setting_value,'^https?://','', 'i'),'/',1)
 into v_root from public.platform_settings where setting_key='public_site_url';$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'register_release_domain origin lookup source drift';
  END IF;
  v_definition := replace(v_definition,v_old,v_new);
  v_old := $old$on conflict(content_id) do update$old$;
  v_new := $new$on conflict(content_id,domain_kind) do update$new$;
  IF position(v_old IN v_definition)=0 THEN
    RAISE EXCEPTION 'register_release_domain conflict target source drift';
  END IF;
  EXECUTE replace(v_definition,v_old,v_new);
END
$migration$;

-- Storage metadata is part of the existing archive/ownership security contract.
-- Add only the exact production columns used by current authorization functions.
ALTER TABLE IF EXISTS storage.objects
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE IF EXISTS storage.objects
  ADD COLUMN IF NOT EXISTS is_delete_marker boolean NOT NULL DEFAULT false;

-- Recreate the exact uniqueness contracts in clean baseline replay. On production
-- these indexes already exist; IF NOT EXISTS leaves them untouched.
DO $indexes$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.release_domains
    GROUP BY content_id,domain_kind HAVING count(*)>1
  ) THEN
    RAISE EXCEPTION 'release_domains contains duplicate (content_id,domain_kind); refusing unique index';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.wallet_ledger
    WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund')
    GROUP BY ticket_id,kind HAVING count(*)>1
  ) THEN
    RAISE EXCEPTION 'wallet_ledger contains duplicate ticket sale/refund rows; refusing unique index';
  END IF;
END
$indexes$;

CREATE UNIQUE INDEX IF NOT EXISTS release_domains_content_kind_unique
  ON public.release_domains (content_id,domain_kind);
CREATE UNIQUE INDEX IF NOT EXISTS wallet_ledger_ticket_kind_unique
  ON public.wallet_ledger (ticket_id,kind)
  WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund');

-- Legacy gateway records are not the authoritative provider registry.
-- Keep read-only visibility for authenticated administrators under RLS;
-- remove anonymous access and direct authenticated mutation paths.
REVOKE ALL PRIVILEGES ON TABLE public.payment_gateways FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.payment_gateways FROM authenticated;
GRANT SELECT ON TABLE public.payment_gateways TO authenticated;

-- Playback authorization is an internal privileged decision, not a client RPC.
REVOKE ALL PRIVILEGES ON FUNCTION public.authorize_screening_ticket_playback(uuid,text,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_screening_ticket_playback(uuid,text,text,text)
  TO service_role;

-- Outbox data is internal. Enforce RLS even for the table owner; service_role
-- remains the only application role with table privileges.
ALTER TABLE public.event_notification_outbox FORCE ROW LEVEL SECURITY;
