BEGIN;
CREATE TABLE public.page_verification_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
 business_verification_id uuid NOT NULL REFERENCES public.business_verifications(id) ON DELETE RESTRICT,
 submitted_by uuid NOT NULL REFERENCES auth.users(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 reviewer_id uuid REFERENCES auth.users(id),
 reviewed_at timestamptz,
 review_note text,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(page_id,business_verification_id)
);
CREATE INDEX page_verification_requests_status_idx ON public.page_verification_requests(status,created_at);
CREATE TABLE public.page_storefronts (
 page_id uuid PRIMARY KEY REFERENCES public.pages(id) ON DELETE CASCADE,
 is_published boolean NOT NULL DEFAULT false,
 business_verification_id uuid REFERENCES public.business_verifications(id) ON DELETE RESTRICT,
 legal_seller_name text,
 contact_email text,
 return_policy text,
 terms_of_sale text,
 updated_by uuid REFERENCES auth.users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK((is_published=false) OR (business_verification_id IS NOT NULL AND legal_seller_name IS NOT NULL AND length(btrim(legal_seller_name))>=2))
);
ALTER TABLE public.page_verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_storefronts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.page_verification_requests FROM PUBLIC,anon,authenticated;
REVOKE ALL ON public.page_storefronts FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.page_storefronts TO anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.page_storefronts TO service_role;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.page_verification_requests TO service_role;
CREATE POLICY page_storefront_public_read ON public.page_storefronts FOR SELECT TO anon,authenticated
 USING(is_published AND EXISTS(SELECT 1 FROM public.pages p WHERE p.id=page_id AND p.visibility='public' AND p.archived_at IS NULL));
CREATE OR REPLACE FUNCTION public.submit_page_verification_request(p_page_id uuid,p_business_verification_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_page public.pages%rowtype;v_business public.business_verifications%rowtype;v_request public.page_verification_requests%rowtype;
BEGIN
 IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_page FROM public.pages WHERE id=p_page_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_not_found' USING ERRCODE='P0002'; END IF;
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
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(p_reviewer_id,'page.verification_'||p_decision,'page_verification_request',v_request.id,
  jsonb_build_object('page_id',v_request.page_id,'business_verification_id',v_request.business_verification_id,'note',v_request.review_note));
 RETURN jsonb_build_object('id',v_request.id,'page_id',v_request.page_id,'status',v_request.status);
END $$;
CREATE OR REPLACE FUNCTION public.upsert_page_storefront(
 p_page_id uuid,p_is_published boolean,p_business_verification_id uuid,p_contact_email text,p_return_policy text,p_terms_of_sale text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_page public.pages%rowtype;v_business public.business_verifications%rowtype;v_store public.page_storefronts%rowtype;
BEGIN
 IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_page FROM public.pages WHERE id=p_page_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_not_found' USING ERRCODE='P0002'; END IF;
 IF v_page.owner_user_id<>v_actor AND NOT public.has_active_page_role(p_page_id,ARRAY['owner','admin']) THEN RAISE EXCEPTION 'page_admin_required' USING ERRCODE='42501'; END IF;
 IF p_is_published THEN
  IF v_page.verification<>'verified' THEN RAISE EXCEPTION 'verified_page_required_for_storefront' USING ERRCODE='42501'; END IF;
  SELECT * INTO v_business FROM public.business_verifications WHERE id=p_business_verification_id AND user_id=v_page.owner_user_id AND status='verified';
  IF NOT FOUND THEN RAISE EXCEPTION 'verified_seller_identity_required' USING ERRCODE='22023'; END IF;
  IF length(btrim(coalesce(p_contact_email,'')))<3 OR length(btrim(coalesce(p_return_policy,'')))<10 OR length(btrim(coalesce(p_terms_of_sale,'')))<10 THEN
   RAISE EXCEPTION 'storefront_legal_policies_required' USING ERRCODE='22023';
  END IF;
 END IF;
 INSERT INTO public.page_storefronts(page_id,is_published,business_verification_id,legal_seller_name,contact_email,return_policy,terms_of_sale,updated_by)
 VALUES(p_page_id,p_is_published,p_business_verification_id,CASE WHEN p_is_published THEN v_business.legal_business_name ELSE NULL END,
  nullif(btrim(coalesce(p_contact_email,'')),''),nullif(btrim(coalesce(p_return_policy,'')),''),nullif(btrim(coalesce(p_terms_of_sale,'')),''),v_actor)
 ON CONFLICT(page_id) DO UPDATE SET is_published=EXCLUDED.is_published,business_verification_id=EXCLUDED.business_verification_id,
  legal_seller_name=EXCLUDED.legal_seller_name,contact_email=EXCLUDED.contact_email,return_policy=EXCLUDED.return_policy,
  terms_of_sale=EXCLUDED.terms_of_sale,updated_by=EXCLUDED.updated_by,updated_at=now()
 RETURNING * INTO v_store;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(v_actor,'page.storefront_updated','page_storefront',p_page_id,jsonb_build_object('is_published',v_store.is_published,'business_verification_id',v_store.business_verification_id));
 RETURN to_jsonb(v_store);
END $$;
REVOKE ALL ON FUNCTION public.submit_page_verification_request(uuid,uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.review_page_verification_request(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.upsert_page_storefront(uuid,boolean,uuid,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_page_verification_request(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_page_verification_request(uuid,uuid,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.upsert_page_storefront(uuid,boolean,uuid,text,text,text) TO authenticated;
COMMIT;