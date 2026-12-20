-- Native push device registry and durable push-delivery outbox.
-- Device tokens are backend-only. OS permission is obtained by the native client
-- before registration; the outbox is populated only from explicit push payloads.
BEGIN;

CREATE TABLE IF NOT EXISTS public.user_push_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id uuid NOT NULL,
  platform text NOT NULL CHECK (platform IN ('ios','android')),
  token text NOT NULL CHECK (length(token) BETWEEN 20 AND 4096),
  token_hash text NOT NULL CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  enabled boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  CONSTRAINT user_push_devices_user_device_unique UNIQUE(user_id,device_id),
  CONSTRAINT user_push_devices_token_hash_unique UNIQUE(token_hash)
);
CREATE INDEX IF NOT EXISTS user_push_devices_user_active_idx
  ON public.user_push_devices(user_id,last_seen_at DESC) WHERE enabled AND revoked_at IS NULL;
ALTER TABLE public.user_push_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_push_devices FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.user_push_devices TO service_role;

CREATE TABLE IF NOT EXISTS public.push_delivery_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  event_notification_id uuid NOT NULL REFERENCES public.event_notification_outbox(id) ON DELETE CASCADE,
  recipient_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idempotency_key text NOT NULL UNIQUE,
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload)='object'),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','retry_wait','sent','dead_letter','cancelled')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts>=0),
  available_at timestamptz NOT NULL DEFAULT now(),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS push_delivery_outbox_claim_idx
  ON public.push_delivery_outbox(status,available_at,created_at)
  WHERE status IN ('pending','retry_wait');
CREATE INDEX IF NOT EXISTS push_delivery_outbox_recipient_idx
  ON public.push_delivery_outbox(recipient_user_id,created_at DESC);
ALTER TABLE public.push_delivery_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.push_delivery_outbox FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.push_delivery_outbox TO service_role;

CREATE OR REPLACE FUNCTION public.enqueue_push_from_event_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=public,pg_temp
AS $function$
DECLARE
  v_push jsonb;
  v_title text;
  v_body text;
BEGIN
  IF NEW.status='cancelled' THEN
    UPDATE public.push_delivery_outbox
    SET status='cancelled',last_error='parent_notification_cancelled',updated_at=now()
    WHERE event_notification_id=NEW.id AND status IN ('pending','retry_wait');
    RETURN NEW;
  END IF;

  v_push := NEW.payload->'push';
  IF NEW.recipient_user_id IS NULL OR jsonb_typeof(v_push)<>'object' THEN
    RETURN NEW;
  END IF;
  v_title := nullif(btrim(v_push->>'title'),'');
  v_body := nullif(btrim(v_push->>'body'),'');
  IF v_title IS NULL OR v_body IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.push_delivery_outbox(
    tenant_id,event_notification_id,recipient_user_id,idempotency_key,payload,status,available_at
  ) VALUES (
    NEW.tenant_id,NEW.id,NEW.recipient_user_id,NEW.idempotency_key||':push',v_push,
    'pending',GREATEST(NEW.scheduled_for,now())
  )
  ON CONFLICT(idempotency_key) DO NOTHING;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.enqueue_push_from_event_notification() FROM PUBLIC,anon,authenticated,service_role;
DROP TRIGGER IF EXISTS event_notification_enqueue_push ON public.event_notification_outbox;
CREATE TRIGGER event_notification_enqueue_push
AFTER INSERT OR UPDATE OF payload,recipient_user_id,scheduled_for,status
ON public.event_notification_outbox
FOR EACH ROW EXECUTE FUNCTION public.enqueue_push_from_event_notification();

CREATE OR REPLACE FUNCTION public.claim_push_delivery_outbox(p_limit integer DEFAULT 50)
RETURNS SETOF public.push_delivery_outbox
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=public,pg_temp
AS $function$
BEGIN
  IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
  END IF;
  RETURN QUERY
  WITH claimed AS (
    SELECT id
    FROM public.push_delivery_outbox
    WHERE status IN ('pending','retry_wait') AND available_at<=now()
    ORDER BY available_at,created_at,id
    LIMIT LEAST(GREATEST(coalesce(p_limit,50),1),200)
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.push_delivery_outbox p
  SET status='processing',attempts=p.attempts+1,updated_at=now()
  FROM claimed c
  WHERE p.id=c.id
  RETURNING p.*;
END;
$function$;
REVOKE ALL ON FUNCTION public.claim_push_delivery_outbox(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_delivery_outbox(integer) TO service_role;

COMMIT;
