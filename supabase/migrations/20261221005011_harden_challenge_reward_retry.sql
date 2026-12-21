-- Tighten retry integrity for already-fulfilled challenge wallet rewards.
BEGIN;
CREATE OR REPLACE FUNCTION public.fulfill_challenge_wallet_reward(p_reward_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','pg_temp'
AS $function$
DECLARE r public.challenge_rewards%rowtype; entrant_id uuid; balance_after bigint; ledger_id uuid; ledger_row public.personal_wallet_ledger%rowtype;
BEGIN
 IF coalesce(auth.jwt()->>'role','') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
 IF p_reward_id IS NULL THEN RAISE EXCEPTION 'reward_id_required' USING errcode='22023'; END IF;
 SELECT * INTO r FROM public.challenge_rewards WHERE id=p_reward_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'challenge_reward_not_found' USING errcode='P0002'; END IF;
 IF r.reward_type <> 'wallet_credit' THEN RAISE EXCEPTION 'reward_is_not_wallet_credit' USING errcode='22023'; END IF;
 SELECT e.entrant_user_id INTO entrant_id FROM public.challenge_entries e
 JOIN public.challenges c ON c.id=e.challenge_id
 JOIN public.challenge_results cr ON cr.challenge_id=e.challenge_id AND cr.entry_id=e.id AND cr.published_at IS NOT NULL
 WHERE e.id=r.entry_id AND e.challenge_id=r.challenge_id AND c.status='published' LIMIT 1;
 IF entrant_id IS NULL THEN RAISE EXCEPTION 'published_result_required_for_reward' USING errcode='22023'; END IF;
 IF r.status='fulfilled' THEN
  SELECT id INTO ledger_id FROM public.personal_wallet_ledger WHERE user_id=entrant_id AND idempotency_key='challenge_reward:'||r.id::text;
  IF ledger_id IS NULL THEN RAISE EXCEPTION 'fulfilled_challenge_reward_ledger_entry_missing' USING errcode='P0002'; END IF;
  RETURN jsonb_build_object('success',true,'already_fulfilled',true,'reward_id',r.id,'ledger_id',ledger_id);
 END IF;
 IF r.status NOT IN ('pending','approved') THEN RAISE EXCEPTION 'challenge_reward_not_fulfillable' USING errcode='22023'; END IF;
 IF r.amount_minor IS NULL OR r.amount_minor<=0 OR r.currency !~ '^[A-Z]{3}$' THEN RAISE EXCEPTION 'invalid_challenge_wallet_reward' USING errcode='22023'; END IF;
 SELECT * INTO ledger_row FROM public.personal_wallet_ledger WHERE user_id=entrant_id AND idempotency_key='challenge_reward:'||r.id::text;
 IF FOUND THEN
  UPDATE public.challenge_rewards SET status='fulfilled',personal_wallet_ledger_id=ledger_row.id,fulfilled_at=coalesce(fulfilled_at,now()) WHERE id=r.id;
  RETURN jsonb_build_object('success',true,'already_fulfilled',true,'reward_id',r.id,'ledger_id',ledger_row.id);
 END IF;
 INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor) VALUES(entrant_id,r.currency,0) ON CONFLICT(user_id,currency) DO NOTHING;
 SELECT balance_minor INTO balance_after FROM public.personal_wallet_accounts WHERE user_id=entrant_id AND currency=r.currency FOR UPDATE;
 balance_after:=balance_after+r.amount_minor;
 UPDATE public.personal_wallet_accounts SET balance_minor=balance_after,updated_at=now() WHERE user_id=entrant_id AND currency=r.currency;
 INSERT INTO public.personal_wallet_ledger(user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata)
 VALUES(entrant_id,r.currency,'challenge_reward_credit',r.amount_minor,balance_after,'challenge_reward:'||r.id::text,'challenge_reward:'||r.id::text,
 jsonb_build_object('challenge_id',r.challenge_id,'entry_id',r.entry_id,'reward_id',r.id)) RETURNING id INTO ledger_id;
 UPDATE public.challenge_rewards SET status='fulfilled',personal_wallet_ledger_id=ledger_id,fulfilled_at=now() WHERE id=r.id;
 RETURN jsonb_build_object('success',true,'already_fulfilled',false,'reward_id',r.id,'ledger_id',ledger_id,'currency',r.currency,'balance_after_minor',balance_after);
END;
$function$;
COMMIT;