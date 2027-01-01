-- Ensure exhausted workers cannot strand expired leases and re-enqueue clears stale leases.
BEGIN;
CREATE OR REPLACE FUNCTION public.claim_payment_reconciliation_jobs(p_limit integer DEFAULT 10,p_lease_seconds integer DEFAULT 90)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_jobs jsonb;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_limit NOT BETWEEN 1 AND 50 OR p_lease_seconds NOT BETWEEN 15 AND 600 THEN RAISE EXCEPTION 'invalid_claim_bounds' USING ERRCODE='22023'; END IF;
 UPDATE public.payment_reconciliation_jobs
 SET status='dead_letter',lease_token=NULL,lease_expires_at=NULL,
     last_error_code='worker_lease_expired_after_max_attempts',last_error_at=now(),updated_at=now()
 WHERE status='processing' AND lease_expires_at<now() AND attempts>=max_attempts;
 WITH picked AS (
   SELECT id FROM public.payment_reconciliation_jobs
   WHERE attempts<max_attempts AND available_at<=now()
     AND (status IN ('queued','failed') OR (status='processing' AND lease_expires_at<now()))
   ORDER BY available_at,created_at FOR UPDATE SKIP LOCKED LIMIT p_limit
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
CREATE OR REPLACE FUNCTION public.enqueue_payment_reconciliation_job(p_provider_key text,p_payment_reference text,p_payment_mode text,p_expected_amount_minor bigint,p_expected_currency text,p_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_id uuid;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 INSERT INTO public.payment_reconciliation_jobs(provider_key,payment_reference,payment_mode,expected_amount_minor,expected_currency,reason)
 VALUES(btrim(p_provider_key),btrim(p_payment_reference),p_payment_mode,p_expected_amount_minor,upper(p_expected_currency),btrim(p_reason))
 ON CONFLICT(provider_key,payment_reference,reason) DO UPDATE SET
   status=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.status ELSE 'queued' END,
   available_at=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.available_at ELSE now() END,
   lease_token=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.lease_token ELSE NULL END,
   lease_expires_at=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.lease_expires_at ELSE NULL END,
   updated_at=now()
 RETURNING id INTO v_id;
 RETURN v_id;
END $$;
COMMIT;