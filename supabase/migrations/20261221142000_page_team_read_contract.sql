BEGIN;
CREATE OR REPLACE FUNCTION public.list_page_team(p_page_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_actor uuid:=auth.uid();v_page public.pages%rowtype;v_members jsonb;v_invitations jsonb;
BEGIN
 IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_page FROM public.pages WHERE id=p_page_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'page_not_found' USING ERRCODE='P0002'; END IF;
 IF v_page.owner_user_id<>v_actor AND NOT public.has_active_page_role(p_page_id,ARRAY['owner','admin']) THEN RAISE EXCEPTION 'page_admin_required' USING ERRCODE='42501'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('user_id',pm.user_id,'role',pm.role,'granted_at',pm.granted_at,'granted_by',pm.granted_by) ORDER BY pm.granted_at),'[]'::jsonb)
 INTO v_members FROM public.page_members pm WHERE pm.page_id=p_page_id AND pm.revoked_at IS NULL;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',pi.id,'invitee_user_id',pi.invitee_user_id,'role',pi.role,'status',pi.status,'expires_at',pi.expires_at,'invited_by',pi.invited_by) ORDER BY pi.created_at DESC),'[]'::jsonb)
 INTO v_invitations FROM public.page_invitations pi WHERE pi.page_id=p_page_id AND pi.status='pending' AND pi.expires_at>now();
 RETURN jsonb_build_object('members',v_members,'invitations',v_invitations);
END $$;
CREATE OR REPLACE FUNCTION public.list_my_page_invitations()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',i.id,'page_id',i.page_id,'role',i.role,'expires_at',i.expires_at,'page_name',p.display_name,'page_handle',p.handle) ORDER BY i.created_at DESC),'[]'::jsonb)
 FROM public.page_invitations i JOIN public.pages p ON p.id=i.page_id
 WHERE i.invitee_user_id=auth.uid() AND i.status='pending' AND i.expires_at>now();
$$;
REVOKE ALL ON FUNCTION public.list_page_team(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.list_my_page_invitations() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_page_team(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_page_invitations() TO authenticated;
COMMIT;