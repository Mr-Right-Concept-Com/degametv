-- Durable provider-neutral payment reconciliation queue.
BEGIN;
CREATE TABLE public.payment_reconciliation_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_key text NOT NULL CHECK (length(btrim(provider_key)) BETWEEN 1 AND 120),
  payment_reference text NOT NULL CHECK (length(btrim(payment_reference)) BETWEEN 1 AND 160),
  payment_mode text NOT NULL CHECK (payment_mode IN ('test','live')),
  expected_amount_minor bigint NOT NULL CHECK (expected_amount_minor > 0),
  expected_currency text NOT NULL CHECK (expected_currency ~ '^[A-Z]{3}$'),
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 120),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','processing','completed','mismatch','failed','dead_letter')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 8 CHECK (max_attempts BETWEEN 1 AND 20),
  available_at timestamptz NOT NULL DEFAULT now(),
  lease_token uuid,
  lease_expires_at timestamptz,
  provider_status text,
  provider_transaction_id text,
  last_error_code text,
  last_error_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider_key,payment_reference,reason),
  CHECK ((status='processing' AND lease_token IS NOT NULL AND lease_expires_at IS NOT NULL) OR status<>'processing')
);
CREATE INDEX payment_reconciliation_claim_idx ON public.payment_reconciliation_jobs(status,available_at,created_at);
CREATE INDEX payment_reconciliation_reference_idx ON public.payment_reconciliation_jobs(provider_key,payment_reference);
ALTER TABLE public.payment_reconciliation_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_reconciliation_jobs FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.payment_reconciliation_jobs TO service_role;

CREATE OR REPLACE FUNCTION public.enqueue_payment_reconciliation_job(
 p_provider_key text,p_payment_reference text,p_payment_mode text,
 p_expected_amount_minor bigint,p_expected_currency text,p_reason text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_id uuid;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 INSERT INTO public.payment_reconciliation_jobs(provider_key,payment_reference,payment_mode,expected_amount_minor,expected_currency,reason)
 VALUES(btrim(p_provider_key),btrim(p_payment_reference),p_payment_mode,p_expected_amount_minor,upper(p_expected_currency),btrim(p_reason))
 ON CONFLICT(provider_key,payment_reference,reason) DO UPDATE SET
   status=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.status ELSE 'queued' END,
   available_at=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.available_at ELSE now() END,
   updated_at=now()
 RETURNING id INTO v_id;
 RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.claim_payment_reconciliation_jobs(p_limit integer DEFAULT 10,p_lease_seconds integer DEFAULT 90)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_jobs jsonb;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_limit NOT BETWEEN 1 AND 50 OR p_lease_seconds NOT BETWEEN 15 AND 600 THEN RAISE EXCEPTION 'invalid_claim_bounds' USING ERRCODE='22023'; END IF;
 WITH picked AS (
   SELECT id FROM public.payment_reconciliation_jobs
   WHERE attempts < max_attempts
     AND available_at <= now()
     AND (status IN ('queued','failed') OR (status='processing' AND lease_expires_at < now()))
   ORDER BY available_at,created_at
   FOR UPDATE SKIP LOCKED LIMIT p_limit
 ), claimed AS (
   UPDATE public.payment_reconciliation_jobs j
   SET status='processing',attempts=j.attempts+1,lease_token=gen_random_uuid(),
       lease_expires_at=now()+make_interval(secs=>p_lease_seconds),updated_at=now()
   FROM picked WHERE j.id=picked.id
   RETURNING j.id,j.provider_key,j.payment_reference,j.payment_mode,j.expected_amount_minor,j.expected_currency,j.attempts,j.max_attempts,j.lease_token
 )
 SELECT COALESCE(jsonb_agg(to_jsonb(claimed)),'[]'::jsonb) INTO v_jobs FROM claimed;
 RETURN v_jobs;
END $$;

CREATE OR REPLACE FUNCTION public.complete_payment_reconciliation_job(
 p_job_id uuid,p_lease_token uuid,p_outcome text,p_provider_status text,p_provider_transaction_id text
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_outcome NOT IN ('completed','mismatch') THEN RAISE EXCEPTION 'invalid_reconciliation_outcome' USING ERRCODE='22023'; END IF;
 UPDATE public.payment_reconciliation_jobs SET status=p_outcome,provider_status=p_provider_status,
   provider_transaction_id=p_provider_transaction_id,completed_at=now(),lease_token=NULL,lease_expires_at=NULL,
   last_error_code=CASE WHEN p_outcome='mismatch' THEN 'provider_amount_or_currency_mismatch' ELSE NULL END,updated_at=now()
 WHERE id=p_job_id AND status='processing' AND lease_token=p_lease_token AND lease_expires_at>now();
 RETURN FOUND;
END $$;

CREATE OR REPLACE FUNCTION public.fail_payment_reconciliation_job(
 p_job_id uuid,p_lease_token uuid,p_error_code text,p_retry_after_seconds integer DEFAULT 60
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_status text;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_retry_after_seconds NOT BETWEEN 15 AND 86400 THEN RAISE EXCEPTION 'invalid_retry_delay' USING ERRCODE='22023'; END IF;
 UPDATE public.payment_reconciliation_jobs SET
   status=CASE WHEN attempts>=max_attempts THEN 'dead_letter' ELSE 'failed' END,
   available_at=now()+make_interval(secs=>p_retry_after_seconds),
   lease_token=NULL,lease_expires_at=NULL,
   last_error_code=left(regexp_replace(coalesce(p_error_code,'reconciliation_failed'),'[^a-zA-Z0-9_.-]','','g'),120),
   last_error_at=now(),updated_at=now()
 WHERE id=p_job_id AND status='processing' AND lease_token=p_lease_token;
 IF NOT FOUND THEN RETURN 'lease_lost'; END IF;
 SELECT status INTO v_status FROM public.payment_reconciliation_jobs WHERE id=p_job_id;
 RETURN v_status;
END $$;

REVOKE ALL ON FUNCTION public.enqueue_payment_reconciliation_job(text,text,text,bigint,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.claim_payment_reconciliation_jobs(integer,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.complete_payment_reconciliation_job(uuid,uuid,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.fail_payment_reconciliation_job(uuid,uuid,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_payment_reconciliation_job(text,text,text,bigint,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_payment_reconciliation_jobs(integer,integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_payment_reconciliation_job(uuid,uuid,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fail_payment_reconciliation_job(uuid,uuid,text,integer) TO service_role;
COMMIT;