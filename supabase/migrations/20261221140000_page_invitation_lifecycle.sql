BEGIN;
CREATE TABLE public.page_invitations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
 invitee_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 role text NOT NULL CHECK(role IN ('admin','editor','moderator','analyst','finance')),
 invited_by uuid NOT NULL REFERENCES auth.users(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','revoked','expired')),
 expires_at timestamptz NOT NULL DEFAULT (now()+interval '7 days'),
 accepted_at timestamptz,
 revoked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(page_id,invitee_user_id,status)
);
CREATE INDEX page_invitations_invitee_status_idx ON public.page_invitations(invitee_user_id,status,expires_at);
ALTER TABLE public.page_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.page_invitations FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.page_invitations TO service_role;

CREATE OR REPLACE FUNCTION public.create_page_invitation(p_page_id uuid,p_invitee_user_id uuid,p_role text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_page public.pages%rowtype;v_inv public.page_invitations%rowtype;
BEGIN
 IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 IF p_role NOT IN ('admin','editor','moderator','analyst','finance') OR p_invitee_user_id IS NULL THEN RAISE EXCEPTION 'invalid_page_invitation' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_page FROM public.pages WHERE id=p_page_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_not_found' USING ERRCODE='P0002'; END IF;
 IF v_page.owner_user_id<>v_actor AND NOT public.has_active_page_role(p_page_id,ARRAY['owner','admin']) THEN RAISE EXCEPTION 'page_admin_required' USING ERRCODE='42501'; END IF;
 IF p_invitee_user_id=v_page.owner_user_id THEN RAISE EXCEPTION 'owner_already_member' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM public.page_members WHERE page_id=p_page_id AND user_id=p_invitee_user_id AND revoked_at IS NULL) THEN RAISE EXCEPTION 'page_member_already_active' USING ERRCODE='23505'; END IF;
 UPDATE public.page_invitations SET status='expired' WHERE page_id=p_page_id AND invitee_user_id=p_invitee_user_id AND status='pending' AND expires_at<=now();
 SELECT * INTO v_inv FROM public.page_invitations WHERE page_id=p_page_id AND invitee_user_id=p_invitee_user_id AND status='pending' AND expires_at>now() FOR UPDATE;
 IF FOUND THEN
  UPDATE public.page_invitations SET role=p_role,invited_by=v_actor,expires_at=now()+interval '7 days' WHERE id=v_inv.id RETURNING * INTO v_inv;
 ELSE
  INSERT INTO public.page_invitations(page_id,invitee_user_id,role,invited_by) VALUES(p_page_id,p_invitee_user_id,p_role,v_actor) RETURNING * INTO v_inv;
 END IF;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(v_actor,'page.invitation_created','page_invitation',v_inv.id,jsonb_build_object('page_id',p_page_id,'invitee_user_id',p_invitee_user_id,'role',p_role));
 RETURN to_jsonb(v_inv);
END $$;

CREATE OR REPLACE FUNCTION public.accept_page_invitation(p_invitation_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_inv public.page_invitations%rowtype;v_page public.pages%rowtype;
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
 INSERT INTO public.page_members(page_id,user_id,role,granted_by)
 VALUES(v_inv.page_id,v_actor,v_inv.role,v_inv.invited_by)
 ON CONFLICT(page_id,user_id) DO UPDATE SET role=EXCLUDED.role,granted_at=now(),granted_by=EXCLUDED.granted_by,revoked_at=NULL;
 UPDATE public.page_invitations SET status='accepted',accepted_at=now() WHERE id=v_inv.id;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(v_actor,'page.invitation_accepted','page_invitation',v_inv.id,jsonb_build_object('page_id',v_inv.page_id,'role',v_inv.role));
 RETURN jsonb_build_object('success',true,'page_id',v_inv.page_id,'role',v_inv.role);
END $$;

CREATE OR REPLACE FUNCTION public.revoke_page_invitation(p_invitation_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_inv public.page_invitations%rowtype;
BEGIN
 IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_inv FROM public.page_invitations WHERE id=p_invitation_id FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF v_inv.invited_by<>v_actor AND NOT public.has_active_page_role(v_inv.page_id,ARRAY['owner','admin']) THEN RAISE EXCEPTION 'page_admin_required' USING ERRCODE='42501'; END IF;
 IF v_inv.status<>'pending' THEN RETURN false; END IF;
 UPDATE public.page_invitations SET status='revoked',revoked_at=now() WHERE id=v_inv.id;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
 VALUES(v_actor,'page.invitation_revoked','page_invitation',v_inv.id,jsonb_build_object('status','pending'),jsonb_build_object('status','revoked'));
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.create_page_invitation(uuid,uuid,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.accept_page_invitation(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.revoke_page_invitation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_page_invitation(uuid,uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_page_invitation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_page_invitation(uuid) TO authenticated;
COMMIT;