BEGIN;
CREATE OR REPLACE FUNCTION public.submit_page_verification_request(p_page_id uuid,p_business_verification_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_page public.pages%rowtype;v_business public.business_verifications%rowtype;v_request public.page_verification_requests%rowtype;
BEGIN
 IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_page FROM public.pages WHERE id=p_page_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_not_found' USING ERRCODE='P0002'; END IF;
 IF v_page.verification='verified' THEN RAISE EXCEPTION 'page_already_verified' USING ERRCODE='40001'; END IF;
 IF v_page.owner_user_id<>v_actor AND NOT public.has_active_page_role(p_page_id,ARRAY['owner','admin']) THEN RAISE EXCEPTION 'page_admin_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_business FROM public.business_verifications WHERE id=p_business_verification_id AND user_id=v_page.owner_user_id;
 IF NOT FOUND OR v_business.status<>'verified' THEN RAISE EXCEPTION 'verified_seller_identity_required' USING ERRCODE='22023'; END IF;
 INSERT INTO public.page_verification_requests(page_id,business_verification_id,submitted_by)
 VALUES(p_page_id,p_business_verification_id,v_actor)
 ON CONFLICT(page_id,business_verification_id) DO UPDATE SET submitted_by=EXCLUDED.submitted_by,status='pending',reviewer_id=NULL,reviewed_at=NULL,review_note=NULL
 RETURNING * INTO v_request;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(v_actor,'page.verification_submitted','page_verification_request',v_request.id,jsonb_build_object('page_id',p_page_id,'business_verification_id',p_business_verification_id));
 RETURN jsonb_build_object('id',v_request.id,'page_id',v_request.page_id,'status',v_request.status);
END $$;
CREATE OR REPLACE FUNCTION public.review_page_verification_request(p_request_id uuid,p_reviewer_id uuid,p_decision text,p_note text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_request public.page_verification_requests%rowtype;v_business public.business_verifications%rowtype;
BEGIN
 IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_reviewer_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_reviewer_id AND role='super_admin') THEN RAISE EXCEPTION 'super_admin_required' USING ERRCODE='42501'; END IF;
 IF p_decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'invalid_verification_decision' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_request FROM public.page_verification_requests WHERE id=p_request_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_verification_request_not_found' USING ERRCODE='P0002'; END IF;
 IF v_request.status<>'pending' THEN RAISE EXCEPTION 'page_verification_already_reviewed' USING ERRCODE='40001'; END IF;
 SELECT * INTO v_business FROM public.business_verifications WHERE id=v_request.business_verification_id;
 IF NOT FOUND OR v_business.status<>'verified' THEN RAISE EXCEPTION 'seller_identity_not_verified' USING ERRCODE='22023'; END IF;
 UPDATE public.page_verification_requests SET status=p_decision,reviewer_id=p_reviewer_id,reviewed_at=now(),review_note=nullif(btrim(coalesce(p_note,'')),'')
 WHERE id=p_request_id RETURNING * INTO v_request;
 UPDATE public.pages SET verification=CASE WHEN p_decision='approved' THEN 'verified' ELSE 'rejected' END,updated_at=now() WHERE id=v_request.page_id;
 IF p_decision='rejected' THEN UPDATE public.page_storefronts SET is_published=false,updated_at=now() WHERE page_id=v_request.page_id; END IF;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(p_reviewer_id,'page.verification_'||p_decision,'page_verification_request',v_request.id,
  jsonb_build_object('page_id',v_request.page_id,'business_verification_id',v_request.business_verification_id,'note',v_request.review_note));
 RETURN jsonb_build_object('id',v_request.id,'page_id',v_request.page_id,'status',v_request.status);
END $$;
COMMIT;