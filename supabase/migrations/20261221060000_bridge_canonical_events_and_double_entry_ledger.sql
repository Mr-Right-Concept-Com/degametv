-- Additive canonical event + double-entry ledger bridge.
-- Existing screenings/live_streams/tickets/wallet_ledger rows remain authoritative
-- for their current consumers; this migration adds a canonical extension surface.

DO $$ BEGIN
  CREATE TYPE public.event_mode AS ENUM ('FREE_LIVE','TICKETED_PPV','HYBRID_GATED','VOD_DROP');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE public.event_lifecycle_status AS ENUM ('DRAFT','SCHEDULED','PRE_SHOW_LOBBY','LIVE_OPEN','LIVE_GATED','ENDED','VOD_READY','ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_screening_id uuid UNIQUE REFERENCES public.screenings(id) ON DELETE SET NULL,
  legacy_live_stream_id uuid UNIQUE REFERENCES public.live_streams(id) ON DELETE SET NULL,
  event_mode public.event_mode NOT NULL DEFAULT 'FREE_LIVE',
  status public.event_lifecycle_status NOT NULL DEFAULT 'DRAFT',
  slug text UNIQUE,
  title text NOT NULL,
  description text,
  geo_policy jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(geo_policy)='object'),
  playback_manifest jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(playback_manifest)='object'),
  gate_switched_at timestamptz,
  scheduled_at timestamptz,
  vod_ready_at timestamptz,
  max_concurrent_streams integer NOT NULL DEFAULT 1 CHECK (max_concurrent_streams > 0),
  concurrency_policy text NOT NULL DEFAULT 'REJECT_NEW' CHECK (concurrency_policy IN ('EVICT_OLDEST','REJECT_NEW')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (legacy_screening_id IS NOT NULL OR legacy_live_stream_id IS NOT NULL OR status='DRAFT')
);
CREATE INDEX IF NOT EXISTS events_status_scheduled_idx ON public.events(status,scheduled_at);
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ticket_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  tier_key text NOT NULL,
  name text NOT NULL,
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  amount_minor bigint NOT NULL CHECK (amount_minor >= 0),
  capacity integer CHECK (capacity IS NULL OR capacity >= 0),
  sales_start_at timestamptz,
  sales_end_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(event_id,tier_key,currency)
);
ALTER TABLE public.ticket_tiers ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.event_split_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  beneficiary_kind text NOT NULL CHECK (beneficiary_kind IN ('CREATOR','COLLABORATOR','PLATFORM','RIGHTSHOLDER','RESERVE')),
  beneficiary_id uuid NOT NULL,
  split_bps integer NOT NULL CHECK (split_bps BETWEEN 0 AND 10000),
  priority integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(event_id,beneficiary_kind,beneficiary_id)
);
CREATE INDEX IF NOT EXISTS event_split_rules_order_idx ON public.event_split_rules(event_id,priority,id);
ALTER TABLE public.event_split_rules ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.guard_event_lifecycle()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
DECLARE
  allowed boolean := false;
  split_total integer;
BEGIN
  IF TG_OP='INSERT' THEN
    IF NEW.status <> 'DRAFT' THEN
      RAISE EXCEPTION 'events must be created as DRAFT' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    allowed := CASE OLD.status
      WHEN 'DRAFT' THEN NEW.status IN ('SCHEDULED','ARCHIVED')
      WHEN 'SCHEDULED' THEN NEW.status IN ('PRE_SHOW_LOBBY','LIVE_OPEN','ARCHIVED')
      WHEN 'PRE_SHOW_LOBBY' THEN NEW.status IN ('LIVE_OPEN','LIVE_GATED','ARCHIVED')
      WHEN 'LIVE_OPEN' THEN NEW.status IN ('LIVE_GATED','ENDED')
      WHEN 'LIVE_GATED' THEN NEW.status IN ('LIVE_OPEN','ENDED')
      WHEN 'ENDED' THEN NEW.status IN ('VOD_READY','ARCHIVED')
      WHEN 'VOD_READY' THEN NEW.status='ARCHIVED'
      ELSE false
    END;
    IF NOT allowed THEN
      RAISE EXCEPTION 'illegal event lifecycle transition: % -> %',OLD.status,NEW.status USING ERRCODE='23514';
    END IF;
    IF NEW.status='SCHEDULED' THEN
      SELECT COALESCE(sum(split_bps),0) INTO split_total
      FROM public.event_split_rules WHERE event_id=OLD.id;
      IF split_total <> 10000 THEN
        RAISE EXCEPTION 'event split rules must total exactly 10000 bps before publish (got %)',split_total USING ERRCODE='23514';
      END IF;
      IF NEW.scheduled_at IS NULL THEN
        RAISE EXCEPTION 'scheduled_at is required before publish' USING ERRCODE='23514';
      END IF;
    END IF;
    IF NEW.status='LIVE_GATED' AND OLD.status<>'LIVE_GATED' THEN
      NEW.gate_switched_at := COALESCE(NEW.gate_switched_at,now());
    END IF;
    IF NEW.status='VOD_READY' THEN
      NEW.vod_ready_at := COALESCE(NEW.vod_ready_at,now());
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_event_lifecycle ON public.events;
CREATE TRIGGER trg_guard_event_lifecycle
BEFORE INSERT OR UPDATE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.guard_event_lifecycle();

CREATE OR REPLACE FUNCTION public.guard_published_event_splits()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
DECLARE eid uuid; st public.event_lifecycle_status; total_bps integer;
BEGIN
  eid := COALESCE(NEW.event_id,OLD.event_id);
  SELECT status INTO st FROM public.events WHERE id=eid FOR UPDATE;
  IF st IS NOT NULL AND st <> 'DRAFT' THEN
    SELECT COALESCE(sum(split_bps),0) INTO total_bps FROM public.event_split_rules WHERE event_id=eid;
    IF total_bps <> 10000 THEN
      RAISE EXCEPTION 'published event split rules must total 10000 bps' USING ERRCODE='23514';
    END IF;
  END IF;
  RETURN NULL;
END $;
DROP TRIGGER IF EXISTS trg_guard_published_event_splits ON public.event_split_rules;
CREATE TRIGGER trg_guard_published_event_splits
AFTER INSERT OR UPDATE OR DELETE ON public.event_split_rules
FOR EACH ROW EXECUTE FUNCTION public.guard_published_event_splits();

CREATE TABLE IF NOT EXISTS public.payment_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_kind text NOT NULL CHECK (source_kind IN ('GUEST_ORDER','LIVE_ORDER','CONTRIBUTION','WALLET_TOPUP','OTHER')),
  source_id uuid NOT NULL,
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','AUTHORIZED','SETTLED','REFUNDED','CHARGEBACK','FAILED')),
  provider_key text,
  provider_reference text,
  idempotency_key text NOT NULL UNIQUE,
  settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source_kind,source_id)
);
ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ledger_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_code text NOT NULL,
  account_kind text NOT NULL CHECK (account_kind IN ('CLEARING','CREATOR_PAYABLE','COLLABORATOR_PAYABLE','PLATFORM_REVENUE','RIGHTSHOLDER_PAYABLE','RESERVE','REFUND_PAYABLE','PAYOUT_CLEARING')),
  owner_id uuid,
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(account_code,currency)
);
ALTER TABLE public.ledger_accounts ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_intent_id uuid REFERENCES public.payment_intents(id) ON DELETE RESTRICT,
  idempotency_key text NOT NULL UNIQUE,
  entry_kind text NOT NULL CHECK (entry_kind IN ('SALE_SETTLEMENT','REFUND','CHARGEBACK','PAYOUT','PAYOUT_REVERSAL','RESERVE_RELEASE')),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(payment_intent_id,entry_kind)
);
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ledger_postings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL REFERENCES public.ledger_entries(id) ON DELETE RESTRICT,
  account_id uuid NOT NULL REFERENCES public.ledger_accounts(id) ON DELETE RESTRICT,
  side text NOT NULL CHECK (side IN ('DEBIT','CREDIT')),
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ledger_postings_entry_idx ON public.ledger_postings(entry_id);
ALTER TABLE public.ledger_postings ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.reject_ledger_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
  RAISE EXCEPTION 'ledger postings are immutable; post a compensating entry' USING ERRCODE='55000';
END $$;
DROP TRIGGER IF EXISTS trg_ledger_postings_immutable ON public.ledger_postings;
CREATE TRIGGER trg_ledger_postings_immutable
BEFORE UPDATE OR DELETE ON public.ledger_postings
FOR EACH ROW EXECUTE FUNCTION public.reject_ledger_mutation();

CREATE OR REPLACE FUNCTION public.assert_balanced_ledger_entry()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
DECLARE eid uuid; debits numeric; credits numeric; posting_count bigint;
BEGIN
  eid := COALESCE(NEW.entry_id,OLD.entry_id);
  SELECT COALESCE(sum(amount_minor) FILTER (WHERE side='DEBIT'),0),
         COALESCE(sum(amount_minor) FILTER (WHERE side='CREDIT'),0),count(*)
    INTO debits,credits,posting_count
    FROM public.ledger_postings WHERE entry_id=eid;
  IF posting_count < 2 OR debits <> credits THEN
    RAISE EXCEPTION 'ledger entry % is not balanced (debits %, credits %, postings %)',eid,debits,credits,posting_count
      USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS trg_balanced_ledger_entry ON public.ledger_postings;
CREATE CONSTRAINT TRIGGER trg_balanced_ledger_entry
AFTER INSERT OR UPDATE OR DELETE ON public.ledger_postings
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION public.assert_balanced_ledger_entry();

CREATE OR REPLACE FUNCTION public.fn_settle_payment_intent_split(
  p_payment_intent_id uuid,
  p_idempotency_key text
) RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path=pg_catalog,public
AS $$
DECLARE
  intent public.payment_intents%ROWTYPE;
  existing_entry uuid;
  clearing_id uuid;
  entry_id uuid;
  rule record;
  allocated bigint := 0;
  portion bigint;
  remaining_rules integer;
  rule_count integer;
BEGIN
  SELECT * INTO intent FROM public.payment_intents
   WHERE id=p_payment_intent_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'payment intent not found' USING ERRCODE='P0002'; END IF;
  SELECT id INTO existing_entry FROM public.ledger_entries
   WHERE payment_intent_id=intent.id AND entry_kind='SALE_SETTLEMENT';
  IF existing_entry IS NOT NULL THEN RETURN existing_entry; END IF;
  IF intent.status <> 'SETTLED' THEN
    RAISE EXCEPTION 'payment intent must be SETTLED before ledger posting (status=%)',intent.status USING ERRCODE='23514';
  END IF;
  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key))=0 THEN
    RAISE EXCEPTION 'idempotency key is required' USING ERRCODE='22023';
  END IF;
  IF intent.event_id IS NULL THEN RAISE EXCEPTION 'event-linked payment intent required'; END IF;
  SELECT count(*) INTO rule_count FROM public.event_split_rules WHERE event_id=intent.event_id;
  IF rule_count=0 THEN RAISE EXCEPTION 'event split rules missing'; END IF;
  IF (SELECT sum(split_bps) FROM public.event_split_rules WHERE event_id=intent.event_id) <> 10000 THEN
    RAISE EXCEPTION 'event split rules must total 10000 bps';
  END IF;

  INSERT INTO public.ledger_accounts(account_code,account_kind,event_id,currency)
  VALUES ('clearing:'||intent.currency,'CLEARING',intent.event_id,intent.currency)
  ON CONFLICT(account_code,currency) DO UPDATE SET account_code=EXCLUDED.account_code
  RETURNING id INTO clearing_id;

  INSERT INTO public.ledger_entries(payment_intent_id,idempotency_key,entry_kind,currency,description)
  VALUES (intent.id,p_idempotency_key,'SALE_SETTLEMENT',intent.currency,'Deterministic event split settlement')
  ON CONFLICT(payment_intent_id,entry_kind) DO NOTHING
  RETURNING id INTO entry_id;
  IF entry_id IS NULL THEN
    SELECT id INTO entry_id FROM public.ledger_entries WHERE payment_intent_id=intent.id AND entry_kind='SALE_SETTLEMENT';
    RETURN entry_id;
  END IF;

  INSERT INTO public.ledger_postings(entry_id,account_id,side,amount_minor)
  VALUES(entry_id,clearing_id,'DEBIT',intent.amount_minor);

  remaining_rules := rule_count;
  FOR rule IN
    SELECT * FROM public.event_split_rules WHERE event_id=intent.event_id ORDER BY priority,id
  LOOP
    remaining_rules := remaining_rules - 1;
    IF remaining_rules=0 THEN
      portion := intent.amount_minor - allocated;
    ELSE
      portion := floor((intent.amount_minor::numeric * rule.split_bps::numeric)/10000)::bigint;
    END IF;
    allocated := allocated + portion;
    IF portion > 0 THEN
      INSERT INTO public.ledger_accounts(account_code,account_kind,owner_id,event_id,currency)
      VALUES (
        'beneficiary:'||rule.beneficiary_kind||':'||rule.beneficiary_id::text,
        CASE rule.beneficiary_kind
          WHEN 'CREATOR' THEN 'CREATOR_PAYABLE'
          WHEN 'COLLABORATOR' THEN 'COLLABORATOR_PAYABLE'
          WHEN 'PLATFORM' THEN 'PLATFORM_REVENUE'
          WHEN 'RIGHTSHOLDER' THEN 'RIGHTSHOLDER_PAYABLE'
          ELSE 'RESERVE' END,
        rule.beneficiary_id,intent.event_id,intent.currency
      )
      ON CONFLICT(account_code,currency) DO UPDATE SET account_code=EXCLUDED.account_code
      RETURNING id INTO clearing_id;
      INSERT INTO public.ledger_postings(entry_id,account_id,side,amount_minor)
      VALUES(entry_id,clearing_id,'CREDIT',portion);
    END IF;
  END LOOP;
  IF allocated <> intent.amount_minor THEN
    RAISE EXCEPTION 'split allocation failed to conserve minor units';
  END IF;
  RETURN entry_id;
END $$;

REVOKE ALL ON public.events,public.ticket_tiers,public.event_split_rules,
  public.payment_intents,public.ledger_accounts,public.ledger_entries,public.ledger_postings FROM anon,authenticated;
REVOKE ALL ON FUNCTION public.fn_settle_payment_intent_split(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fn_settle_payment_intent_split(uuid,text) TO service_role;
