-- Per-device delivery ledger prevents successful devices being resent when
-- another device/provider fails and the outbox retries.
BEGIN;
CREATE TABLE IF NOT EXISTS public.push_delivery_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  outbox_id uuid NOT NULL REFERENCES public.push_delivery_outbox(id) ON DELETE CASCADE,
  device_id uuid NOT NULL REFERENCES public.user_push_devices(id) ON DELETE RESTRICT,
  idempotency_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','retry_wait','sent','failed')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts>=0),
  provider_key text,
  provider_message_id text,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT push_delivery_attempts_outbox_device_unique UNIQUE(outbox_id,device_id)
);
CREATE INDEX IF NOT EXISTS push_delivery_attempts_outbox_status_idx
  ON public.push_delivery_attempts(outbox_id,status);
ALTER TABLE public.push_delivery_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.push_delivery_attempts FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.push_delivery_attempts TO service_role;
COMMIT;
