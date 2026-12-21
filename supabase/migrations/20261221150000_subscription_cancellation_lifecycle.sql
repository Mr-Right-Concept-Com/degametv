BEGIN;
CREATE OR REPLACE FUNCTION public.cancel_my_subscription(p_subscription_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_user uuid:=auth.uid();v_row public.subscriptions%rowtype;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_row FROM public.subscriptions WHERE id=p_subscription_id AND user_id=v_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'subscription_not_found' USING ERRCODE='P0002'; END IF;
 IF v_row.status::text NOT IN ('active','trial') THEN
  IF v_row.cancelled_at IS NOT NULL THEN RETURN jsonb_build_object('success',true,'already_cancelled',true,'subscription_id',v_row.id,'cancel_at',v_row.cancel_at); END IF;
  RAISE EXCEPTION 'subscription_not_cancellable' USING ERRCODE='22023';
 END IF;
 UPDATE public.subscriptions SET cancel_at=current_period_end,cancelled_at=coalesce(cancelled_at,now()),updated_at=now()
 WHERE id=v_row.id RETURNING * INTO v_row;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
 VALUES(v_user,'subscription.cancel_scheduled','subscription',v_row.id,
  jsonb_build_object('status',v_row.status,'current_period_end',v_row.current_period_end),
  jsonb_build_object('cancel_at',v_row.cancel_at,'cancelled_at',v_row.cancelled_at));
 RETURN jsonb_build_object('success',true,'already_cancelled',false,'subscription_id',v_row.id,
  'status',v_row.status,'access_until',v_row.current_period_end,'cancel_at',v_row.cancel_at);
END $$;
REVOKE ALL ON FUNCTION public.cancel_my_subscription(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.cancel_my_subscription(uuid) TO authenticated;
COMMIT;