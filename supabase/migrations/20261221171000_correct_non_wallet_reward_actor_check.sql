-- Resolve the acting organizer against canonical Page membership; the role helper uses auth.uid().
CREATE OR REPLACE FUNCTION public.reverse_challenge_non_wallet_reward(
 p_reward_id uuid,p_actor_id uuid,p_disposition text,p_reference text,p_reason text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE r public.challenge_rewards%rowtype;v_challenge public.challenges%rowtype;
BEGIN
 IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_reward_id IS NULL OR p_actor_id IS NULL OR p_disposition IS NULL
   OR p_disposition NOT IN ('return_confirmed','delivery_cancelled','digital_access_revoked')
   OR length(btrim(coalesce(p_reference,''))) NOT BETWEEN 3 AND 240
   OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 10 AND 2000 THEN
  RAISE EXCEPTION 'invalid_non_wallet_reward_reversal' USING ERRCODE='22023';
 END IF;
 SELECT * INTO r FROM public.challenge_rewards WHERE id=p_reward_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'challenge_reward_not_found' USING ERRCODE='P0002'; END IF;
 SELECT * INTO v_challenge FROM public.challenges WHERE id=r.challenge_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'challenge_not_found' USING ERRCODE='P0002'; END IF;
 IF p_actor_id<>v_challenge.organizer_user_id AND NOT EXISTS(
   SELECT 1 FROM public.page_members pm
   WHERE pm.page_id=v_challenge.page_id AND pm.user_id=p_actor_id
     AND pm.revoked_at IS NULL AND pm.role IN ('owner','admin')
 ) THEN RAISE EXCEPTION 'challenge_organizer_required' USING ERRCODE='42501'; END IF;
 IF r.reward_type NOT IN ('physical','digital') THEN RAISE EXCEPTION 'non_wallet_reward_type_required' USING ERRCODE='22023'; END IF;
 IF r.reward_type='physical' AND p_disposition='digital_access_revoked' THEN RAISE EXCEPTION 'invalid_physical_reward_disposition' USING ERRCODE='22023'; END IF;
 IF r.reward_type='digital' AND p_disposition='return_confirmed' THEN RAISE EXCEPTION 'invalid_digital_reward_disposition' USING ERRCODE='22023'; END IF;
 IF r.status='reversed' THEN RETURN jsonb_build_object('success',true,'already_reversed',true,'reward_id',r.id,'status',r.status); END IF;
 IF r.status<>'fulfilled' THEN RAISE EXCEPTION 'fulfilled_reward_required_for_reversal' USING ERRCODE='22023'; END IF;
 UPDATE public.challenge_rewards SET status='reversed',
  fulfillment_note=concat_ws(E'\n',nullif(fulfillment_note,''),'Reversal: '||btrim(p_reason)),
  updated_at=now() WHERE id=r.id RETURNING * INTO r;
 INSERT INTO public.challenge_audit_events(challenge_id,actor_user_id,entity_type,entity_id,action,event_data)
 VALUES(r.challenge_id,p_actor_id,'reward',r.id,'reward.non_wallet_reversed',
  jsonb_build_object('reward_type',r.reward_type,'disposition',p_disposition,'reference',btrim(p_reference),'reason',btrim(p_reason)));
 RETURN jsonb_build_object('success',true,'already_reversed',false,'reward_id',r.id,'status',r.status,'disposition',p_disposition);
END $$;