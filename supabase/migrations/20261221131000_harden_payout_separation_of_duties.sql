BEGIN;
CREATE OR REPLACE FUNCTION public.transition_withdrawal_request(
 p_request_id uuid,p_transition text,p_actor_id uuid,p_admin_note text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.withdrawal_requests%rowtype; v_status text;
BEGIN
 IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_actor_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='super_admin') THEN
  RAISE EXCEPTION 'super_admin_required' USING ERRCODE='42501';
 END IF;
 IF p_transition NOT IN ('approve','reject','start_processing') THEN RAISE EXCEPTION 'unsupported_withdrawal_transition' USING ERRCODE='22023'; END IF;
 IF p_transition='reject' AND length(btrim(coalesce(p_admin_note,'')))<5 THEN RAISE EXCEPTION 'withdrawal_rejection_reason_required' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_row FROM public.withdrawal_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'withdrawal_request_not_found' USING ERRCODE='P0002'; END IF;
 IF p_actor_id=v_row.user_id THEN RAISE EXCEPTION 'requester_cannot_approve_own_payout' USING ERRCODE='42501'; END IF;
 IF p_transition IN ('approve','reject') THEN
  IF v_row.status<>'pending' THEN RAISE EXCEPTION 'withdrawal_request_state_conflict' USING ERRCODE='40001'; END IF;
  IF p_transition='approve' THEN
   UPDATE public.withdrawal_requests SET status='approved',approved_by=p_actor_id,approved_at=now(),admin_note=nullif(btrim(coalesce(p_admin_note,'')),''),updated_at=now()
    WHERE id=p_request_id RETURNING * INTO v_row; v_status:='approved';
  ELSE
   UPDATE public.withdrawal_requests SET status='rejected',rejected_by=p_actor_id,rejected_at=now(),admin_note=btrim(p_admin_note),updated_at=now()
    WHERE id=p_request_id RETURNING * INTO v_row; v_status:='rejected';
  END IF;
 ELSE
  IF v_row.status<>'approved' THEN RAISE EXCEPTION 'withdrawal_request_state_conflict' USING ERRCODE='40001'; END IF;
  IF p_actor_id=v_row.approved_by THEN RAISE EXCEPTION 'approver_cannot_process_own_payout' USING ERRCODE='42501'; END IF;
  UPDATE public.withdrawal_requests SET status='processing',processing_by=p_actor_id,processing_at=now(),updated_at=now()
   WHERE id=p_request_id RETURNING * INTO v_row; v_status:='processing';
 END IF;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
 VALUES(p_actor_id,'withdrawal.'||v_status,'withdrawal_request',v_row.id,
  jsonb_build_object('status',CASE p_transition WHEN 'approve' THEN 'pending' WHEN 'reject' THEN 'pending' ELSE 'approved' END),
  jsonb_build_object('status',v_status,'admin_note',v_row.admin_note,'amount',v_row.amount,'currency',v_row.currency));
 RETURN to_jsonb(v_row)-'account_number'-'account_secret_ref';
END $$;

CREATE OR REPLACE FUNCTION public.complete_withdrawal_payout(
 p_request_id uuid,p_processor_id uuid,p_provider_key text,p_provider_reference text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.withdrawal_requests%rowtype;
BEGIN
 IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_processor_id IS NULL OR length(btrim(coalesce(p_provider_key,''))) NOT BETWEEN 1 AND 120
   OR length(btrim(coalesce(p_provider_reference,''))) NOT BETWEEN 1 AND 180 THEN
  RAISE EXCEPTION 'invalid_provider_payout_confirmation' USING ERRCODE='22023';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_processor_id AND role='super_admin') THEN
  RAISE EXCEPTION 'super_admin_required' USING ERRCODE='42501';
 END IF;
 SELECT * INTO v_row FROM public.withdrawal_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'withdrawal_request_not_found' USING ERRCODE='P0002'; END IF;
 IF v_row.status<>'processing' THEN RAISE EXCEPTION 'withdrawal_request_not_processing' USING ERRCODE='40001'; END IF;
 IF p_processor_id IS DISTINCT FROM v_row.processing_by OR p_processor_id IN (v_row.user_id,v_row.approved_by) THEN
  RAISE EXCEPTION 'payout_separation_of_duties_violation' USING ERRCODE='42501';
 END IF;
 IF v_row.payout_reference IS NOT NULL AND v_row.payout_reference<>p_provider_reference THEN
  RAISE EXCEPTION 'payout_reference_conflict' USING ERRCODE='23505';
 END IF;
 UPDATE public.withdrawal_requests SET status='paid',payout_reference=btrim(p_provider_reference),
  payout_provider_key=btrim(p_provider_key),paid_at=coalesce(paid_at,now()),updated_at=now(),failure_reason=NULL
 WHERE id=p_request_id RETURNING * INTO v_row;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(p_processor_id,'withdrawal.paid','withdrawal_request',v_row.id,
  jsonb_build_object('provider_key',v_row.payout_provider_key,'provider_reference',v_row.payout_reference,
   'amount',v_row.amount,'currency',v_row.currency,'approved_by',v_row.approved_by));
 RETURN to_jsonb(v_row)-'account_number'-'account_secret_ref';
END $$;

CREATE OR REPLACE FUNCTION public.fail_withdrawal_payout(
 p_request_id uuid,p_processor_id uuid,p_failure_reason text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_row public.withdrawal_requests%rowtype;
BEGIN
 IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_processor_id IS NULL OR length(btrim(coalesce(p_failure_reason,''))) NOT BETWEEN 5 AND 1000 THEN
  RAISE EXCEPTION 'invalid_payout_failure' USING ERRCODE='22023';
 END IF;
 SELECT * INTO v_row FROM public.withdrawal_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'withdrawal_request_not_found' USING ERRCODE='P0002'; END IF;
 IF v_row.status<>'processing' OR p_processor_id IS DISTINCT FROM v_row.processing_by OR p_processor_id IN (v_row.user_id,v_row.approved_by) THEN
  RAISE EXCEPTION 'payout_separation_of_duties_violation' USING ERRCODE='42501';
 END IF;
 UPDATE public.withdrawal_requests SET status='failed',failure_reason=btrim(p_failure_reason),updated_at=now()
 WHERE id=p_request_id RETURNING * INTO v_row;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(p_processor_id,'withdrawal.failed','withdrawal_request',v_row.id,
  jsonb_build_object('failure_reason',v_row.failure_reason,'amount',v_row.amount,'currency',v_row.currency));
 RETURN to_jsonb(v_row)-'account_number'-'account_secret_ref';
END $$;
REVOKE ALL ON FUNCTION public.transition_withdrawal_request(uuid,text,uuid,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.complete_withdrawal_payout(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.fail_withdrawal_payout(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.transition_withdrawal_request(uuid,text,uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_withdrawal_payout(uuid,uuid,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.fail_withdrawal_payout(uuid,uuid,text) TO service_role;
COMMIT;