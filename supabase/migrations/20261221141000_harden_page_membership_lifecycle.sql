BEGIN;
CREATE OR REPLACE FUNCTION public.accept_page_invitation(p_invitation_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_inv public.page_invitations%rowtype;v_page public.pages%rowtype;v_member_id uuid;
BEGIN
 IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_inv FROM public.page_invitations WHERE id=p_invitation_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_invitation_not_found' USING ERRCODE='P0002'; END IF;
 IF v_inv.invitee_user_id<>v_actor THEN RAISE EXCEPTION 'invitation_recipient_mismatch' USING ERRCODE='42501'; END IF;
 IF v_inv.status<>'pending' OR v_inv.expires_at<=now() THEN
  IF v_inv.status='pending' AND v_inv.expires_at<=now() THEN UPDATE public.page_invitations SET status='expired' WHERE id=v_inv.id; END IF;
  RAISE EXCEPTION 'page_invitation_not_active' USING ERRCODE='40001';
 END IF;
 SELECT * INTO v_page FROM public.pages WHERE id=v_inv.page_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_not_available' USING ERRCODE='P0002'; END IF;
 UPDATE public.page_members SET role=v_inv.role,granted_at=now(),granted_by=v_inv.invited_by,revoked_at=NULL
 WHERE page_id=v_inv.page_id AND user_id=v_actor AND revoked_at IS NOT NULL RETURNING id INTO v_member_id;
 IF v_member_id IS NULL THEN
  INSERT INTO public.page_members(page_id,user_id,role,granted_by)
  VALUES(v_inv.page_id,v_actor,v_inv.role,v_inv.invited_by) RETURNING id INTO v_member_id;
 END IF;
 UPDATE public.page_invitations SET status='accepted',accepted_at=now() WHERE id=v_inv.id;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(v_actor,'page.invitation_accepted','page_invitation',v_inv.id,jsonb_build_object('page_id',v_inv.page_id,'role',v_inv.role,'membership_id',v_member_id));
 RETURN jsonb_build_object('success',true,'page_id',v_inv.page_id,'membership_id',v_member_id,'role',v_inv.role);
END $$;

CREATE OR REPLACE FUNCTION public.manage_page_member(p_page_id uuid,p_member_user_id uuid,p_action text,p_role text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_page public.pages%rowtype;v_member public.page_members%rowtype;
BEGIN
 IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_page FROM public.pages WHERE id=p_page_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_not_found' USING ERRCODE='P0002'; END IF;
 IF v_page.owner_user_id<>v_actor AND NOT public.has_active_page_role(p_page_id,ARRAY['owner','admin']) THEN RAISE EXCEPTION 'page_admin_required' USING ERRCODE='42501'; END IF;
 IF p_member_user_id=v_page.owner_user_id THEN RAISE EXCEPTION 'page_owner_membership_protected' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_member FROM public.page_members WHERE page_id=p_page_id AND user_id=p_member_user_id AND revoked_at IS NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'active_page_member_not_found' USING ERRCODE='P0002'; END IF;
 IF p_action='revoke' THEN
  UPDATE public.page_members SET revoked_at=now() WHERE id=v_member.id;
 ELSIF p_action='change_role' THEN
  IF p_role NOT IN ('admin','editor','moderator','analyst','finance') THEN RAISE EXCEPTION 'invalid_page_role' USING ERRCODE='22023'; END IF;
  UPDATE public.page_members SET role=p_role WHERE id=v_member.id;
 ELSE RAISE EXCEPTION 'unsupported_page_member_action' USING ERRCODE='22023';
 END IF;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
 VALUES(v_actor,'page.member_'||p_action,'page_member',v_member.id,jsonb_build_object('user_id',p_member_user_id,'role',v_member.role),
  jsonb_build_object('user_id',p_member_user_id,'role',coalesce(p_role,v_member.role),'revoked',p_action='revoke'));
 RETURN jsonb_build_object('success',true,'page_id',p_page_id,'user_id',p_member_user_id,'action',p_action);
END $$;
REVOKE ALL ON FUNCTION public.manage_page_member(uuid,uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.manage_page_member(uuid,uuid,text,text) TO authenticated;
COMMIT;