BEGIN;
ALTER TABLE public.loyalty_points ADD COLUMN IF NOT EXISTS challenge_reward_reversal_id uuid REFERENCES public.challenge_rewards(id) ON DELETE RESTRICT;
CREATE UNIQUE INDEX IF NOT EXISTS loyalty_points_challenge_reward_reversal_uidx ON public.loyalty_points(challenge_reward_reversal_id) WHERE challenge_reward_reversal_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.reverse_challenge_loyalty_reward(p_reward_id uuid,p_reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE r public.challenge_rewards%rowtype;v_user uuid;v_reversal_id uuid;v_balance bigint;
BEGIN
 IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_reward_id IS NULL OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 10 AND 2000 THEN RAISE EXCEPTION 'invalid_reward_reversal' USING ERRCODE='22023'; END IF;
 SELECT * INTO r FROM public.challenge_rewards WHERE id=p_reward_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'challenge_reward_not_found' USING ERRCODE='P0002'; END IF;
 IF r.reward_type<>'loyalty_points' OR r.status NOT IN ('fulfilled','reversed') OR r.points IS NULL OR r.points<=0 THEN
  RAISE EXCEPTION 'challenge_loyalty_reward_not_reversible' USING ERRCODE='22023';
 END IF;
 SELECT entrant_user_id INTO v_user FROM public.challenge_entries WHERE id=r.entry_id AND challenge_id=r.challenge_id;
 IF v_user IS NULL THEN RAISE EXCEPTION 'challenge_reward_entrant_missing' USING ERRCODE='P0002'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(v_user::text||':loyalty_points',0));
 SELECT id INTO v_reversal_id FROM public.loyalty_points WHERE challenge_reward_reversal_id=r.id;
 IF v_reversal_id IS NOT NULL THEN
  UPDATE public.challenge_rewards SET status='reversed' WHERE id=r.id;
  RETURN jsonb_build_object('success',true,'already_reversed',true,'reward_id',r.id,'points_ledger_id',v_reversal_id);
 END IF;
 IF r.status<>'fulfilled' THEN RAISE EXCEPTION 'challenge_loyalty_reward_not_reversible' USING ERRCODE='22023'; END IF;
 SELECT coalesce(sum(points),0) INTO v_balance FROM public.loyalty_points WHERE user_id=v_user;
 IF v_balance<r.points THEN RAISE EXCEPTION 'insufficient_loyalty_points_for_reversal' USING ERRCODE='22023'; END IF;
 INSERT INTO public.loyalty_points(user_id,points,reason,challenge_reward_reversal_id)
 VALUES(v_user,-r.points,'Challenge reward reversal '||r.id::text||': '||btrim(p_reason),r.id)
 RETURNING id INTO v_reversal_id;
 UPDATE public.challenge_rewards SET status='reversed' WHERE id=r.id;
 INSERT INTO public.challenge_audit_events(challenge_id,actor_user_id,entity_type,entity_id,action,event_data)
 VALUES(r.challenge_id,auth.uid(),'reward',r.id,'reward.loyalty_points_reversed',jsonb_build_object('points_ledger_id',v_reversal_id,'reason',btrim(p_reason)));
 RETURN jsonb_build_object('success',true,'already_reversed',false,'reward_id',r.id,'points_ledger_id',v_reversal_id);
END $$;
REVOKE ALL ON FUNCTION public.reverse_challenge_loyalty_reward(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_challenge_loyalty_reward(uuid,text) TO service_role;
COMMIT;