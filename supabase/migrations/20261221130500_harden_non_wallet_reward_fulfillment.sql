BEGIN;
ALTER TABLE public.loyalty_points ADD COLUMN IF NOT EXISTS challenge_reward_id uuid REFERENCES public.challenge_rewards(id) ON DELETE RESTRICT;
CREATE UNIQUE INDEX IF NOT EXISTS loyalty_points_challenge_reward_uidx ON public.loyalty_points(challenge_reward_id) WHERE challenge_reward_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.fulfill_challenge_non_wallet_reward(
 p_reward_id uuid,p_fulfilled_by uuid,p_fulfillment_reference text DEFAULT NULL,p_fulfillment_note text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE r public.challenge_rewards%rowtype;entrant_id uuid;v_points_id uuid;
BEGIN
 IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
 IF p_reward_id IS NULL OR p_fulfilled_by IS NULL THEN RAISE EXCEPTION 'invalid_reward_fulfillment' USING ERRCODE='22023'; END IF;
 SELECT * INTO r FROM public.challenge_rewards WHERE id=p_reward_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'challenge_reward_not_found' USING ERRCODE='P0002'; END IF;
 IF r.reward_type='wallet_credit' THEN RAISE EXCEPTION 'wallet_reward_requires_ledger_fulfillment' USING ERRCODE='22023'; END IF;
 SELECT e.entrant_user_id INTO entrant_id FROM public.challenge_entries e
 JOIN public.challenges c ON c.id=e.challenge_id
 JOIN public.challenge_results cr ON cr.challenge_id=e.challenge_id AND cr.entry_id=e.id AND cr.published_at IS NOT NULL
 WHERE e.id=r.entry_id AND e.challenge_id=r.challenge_id AND c.status='published';
 IF entrant_id IS NULL THEN RAISE EXCEPTION 'published_result_required_for_reward' USING ERRCODE='22023'; END IF;
 IF r.reward_type='loyalty_points' THEN
  IF r.points IS NULL OR r.points<=0 THEN RAISE EXCEPTION 'invalid_loyalty_points_reward' USING ERRCODE='22023'; END IF;
  INSERT INTO public.loyalty_points(user_id,points,reason,challenge_reward_id)
  VALUES(entrant_id,r.points,'Challenge reward '||r.id::text,r.id)
  ON CONFLICT(challenge_reward_id) WHERE challenge_reward_id IS NOT NULL DO NOTHING;
  SELECT id INTO v_points_id FROM public.loyalty_points WHERE challenge_reward_id=r.id;
 END IF;
 IF r.reward_type IN ('physical','digital') AND length(btrim(coalesce(p_fulfillment_reference,'')))<3 THEN
  RAISE EXCEPTION 'fulfillment_reference_required' USING ERRCODE='22023';
 END IF;
 IF r.status='fulfilled' THEN
  RETURN jsonb_build_object('success',true,'already_fulfilled',true,'reward_id',r.id,'fulfilled_at',r.fulfilled_at,'points_ledger_id',v_points_id);
 END IF;
 IF r.status NOT IN ('pending','approved') THEN RAISE EXCEPTION 'challenge_reward_not_fulfillable' USING ERRCODE='22023'; END IF;
 UPDATE public.challenge_rewards SET status='fulfilled',fulfilled_at=now(),fulfilled_by=p_fulfilled_by,
  fulfillment_reference=nullif(btrim(coalesce(p_fulfillment_reference,'')),''),
  fulfillment_note=nullif(btrim(coalesce(p_fulfillment_note,'')),'')
 WHERE id=r.id RETURNING * INTO r;
 INSERT INTO public.challenge_audit_events(challenge_id,actor_user_id,entity_type,entity_id,action,event_data)
 VALUES(r.challenge_id,p_fulfilled_by,'reward',r.id,'reward.non_wallet_fulfilled',
  jsonb_build_object('reward_type',r.reward_type,'reference',r.fulfillment_reference,'note',r.fulfillment_note,'points_ledger_id',v_points_id));
 RETURN jsonb_build_object('success',true,'already_fulfilled',false,'reward_id',r.id,'fulfilled_at',r.fulfilled_at,'points_ledger_id',v_points_id);
END $$;
COMMIT;