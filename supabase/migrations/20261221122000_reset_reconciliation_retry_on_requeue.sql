-- Re-enqueueing an unresolved job starts a fresh bounded retry cycle.
BEGIN;
CREATE OR REPLACE FUNCTION public.enqueue_payment_reconciliation_job(p_provider_key text,p_payment_reference text,p_payment_mode text,p_expected_amount_minor bigint,p_expected_currency text,p_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_id uuid;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 INSERT INTO public.payment_reconciliation_jobs(provider_key,payment_reference,payment_mode,expected_amount_minor,expected_currency,reason)
 VALUES(btrim(p_provider_key),btrim(p_payment_reference),p_payment_mode,p_expected_amount_minor,upper(p_expected_currency),btrim(p_reason))
 ON CONFLICT(provider_key,payment_reference,reason) DO UPDATE SET
   status=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.status ELSE 'queued' END,
   attempts=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.attempts ELSE 0 END,
   available_at=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.available_at ELSE now() END,
   lease_token=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.lease_token ELSE NULL END,
   lease_expires_at=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.lease_expires_at ELSE NULL END,
   last_error_code=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.last_error_code ELSE NULL END,
   last_error_at=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.last_error_at ELSE NULL END,
   completed_at=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.completed_at ELSE NULL END,
   provider_status=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.provider_status ELSE NULL END,
   provider_transaction_id=CASE WHEN payment_reconciliation_jobs.status IN ('completed','mismatch') THEN payment_reconciliation_jobs.provider_transaction_id ELSE NULL END,
   updated_at=now()
 RETURNING id INTO v_id;
 RETURN v_id;
END $$;
COMMIT;