-- Canonical live interaction schema. Ownership: live_streams.creator_id; screenings -> content.creator_id.
BEGIN;

CREATE TABLE public.screening_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  screening_id uuid NOT NULL REFERENCES public.screenings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  is_pinned boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  moderated_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  moderated_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX screening_chat_messages_timeline_idx ON public.screening_chat_messages(screening_id, created_at DESC);
ALTER TABLE public.screening_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.screening_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  screening_id uuid NOT NULL REFERENCES public.screenings(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  question text NOT NULL CHECK (char_length(btrim(question)) BETWEEN 1 AND 500),
  is_active boolean NOT NULL DEFAULT true,
  closes_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX screening_polls_screening_idx ON public.screening_polls(screening_id, created_at DESC);
ALTER TABLE public.screening_polls ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.screening_poll_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.screening_polls(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 200),
  position integer NOT NULL CHECK (position >= 0),
  UNIQUE(poll_id, position),
  UNIQUE(poll_id, id)
);
ALTER TABLE public.screening_poll_options ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.screening_poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.screening_polls(id) ON DELETE CASCADE,
  option_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT screening_poll_votes_option_fk FOREIGN KEY (poll_id, option_id)
    REFERENCES public.screening_poll_options(poll_id, id) ON DELETE CASCADE,
  UNIQUE(poll_id, user_id)
);
ALTER TABLE public.screening_poll_votes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.screening_seats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  screening_id uuid NOT NULL REFERENCES public.screenings(id) ON DELETE CASCADE,
  section text NOT NULL DEFAULT 'General',
  row_label text NULL,
  seat_label text NOT NULL,
  position_x numeric NULL,
  position_y numeric NULL,
  price_tier text NULL,
  is_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(screening_id, seat_label)
);
ALTER TABLE public.screening_seats ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.screening_seat_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  screening_id uuid NOT NULL REFERENCES public.screenings(id) ON DELETE CASCADE,
  seat_id uuid NOT NULL REFERENCES public.screening_seats(id) ON DELETE CASCADE,
  screening_ticket_id uuid NULL REFERENCES public.screening_tickets(id) ON DELETE SET NULL,
  ticket_id uuid NULL REFERENCES public.tickets(id) ON DELETE SET NULL,
  guest_payment_order_id uuid NULL REFERENCES public.guest_payment_orders(id) ON DELETE SET NULL,
  live_payment_order_id uuid NULL REFERENCES public.live_payment_orders(id) ON DELETE SET NULL,
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'held' CHECK (status IN ('held','confirmed','released','expired','cancelled')),
  hold_expires_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(screening_ticket_id,ticket_id,guest_payment_order_id,live_payment_order_id) = 1)
);
CREATE UNIQUE INDEX screening_seat_reservations_active_unique
 ON public.screening_seat_reservations(screening_id, seat_id)
 WHERE status IN ('held','confirmed');
CREATE INDEX screening_seat_reservations_expiry_idx
 ON public.screening_seat_reservations(hold_expires_at) WHERE status='held';
ALTER TABLE public.screening_seat_reservations ENABLE ROW LEVEL SECURITY;

-- Host/moderator authority derives from the actual ownership columns:
-- live_streams.creator_id and screenings.content_id -> content.creator_id.
CREATE POLICY screening_chat_read_ticketed ON public.screening_chat_messages
 FOR SELECT TO authenticated USING (
   is_hidden = false OR EXISTS (
     SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
     WHERE s.id=screening_id AND c.creator_id=auth.uid()
   )
 );
CREATE POLICY screening_chat_insert_verified_holder ON public.screening_chat_messages
 FOR INSERT TO authenticated WITH CHECK (
   user_id=auth.uid() AND (
     EXISTS (SELECT 1 FROM public.screening_tickets st
       WHERE st.screening_id=screening_id AND st.user_id=auth.uid()
         AND st.payment_status='completed' AND st.refunded_at IS NULL AND st.expires_at>now())
     OR EXISTS (SELECT 1 FROM public.tickets t
       WHERE t.user_id=auth.uid() AND t.revoked_at IS NULL AND t.valid_from<=now() AND t.valid_until>now()
         AND t.metadata->>'screening_id'=screening_id::text)
   )
 );
CREATE POLICY screening_chat_host_update ON public.screening_chat_messages
 FOR UPDATE TO authenticated USING (
   EXISTS (SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
     WHERE s.id=screening_id AND c.creator_id=auth.uid())
 ) WITH CHECK (
   EXISTS (SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
     WHERE s.id=screening_id AND c.creator_id=auth.uid())
 );

CREATE POLICY screening_polls_read_ticketed ON public.screening_polls
 FOR SELECT TO authenticated USING (
   EXISTS (SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
     WHERE s.id=screening_id AND c.creator_id=auth.uid())
   OR EXISTS (SELECT 1 FROM public.screening_tickets st WHERE st.screening_id=screening_id
     AND st.user_id=auth.uid() AND st.payment_status='completed' AND st.refunded_at IS NULL AND st.expires_at>now())
   OR EXISTS (SELECT 1 FROM public.tickets t WHERE t.user_id=auth.uid() AND t.revoked_at IS NULL
     AND t.valid_from<=now() AND t.valid_until>now() AND t.metadata->>'screening_id'=screening_id::text)
 );
CREATE POLICY screening_polls_host_insert ON public.screening_polls
 FOR INSERT TO authenticated WITH CHECK (created_by=auth.uid() AND EXISTS (
   SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
   WHERE s.id=screening_id AND c.creator_id=auth.uid()
 ));
CREATE POLICY screening_polls_host_update ON public.screening_polls
 FOR UPDATE TO authenticated USING (EXISTS (
   SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
   WHERE s.id=screening_id AND c.creator_id=auth.uid()
 )) WITH CHECK (EXISTS (
   SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
   WHERE s.id=screening_id AND c.creator_id=auth.uid()
 ));
CREATE POLICY screening_poll_options_read ON public.screening_poll_options
 FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.screening_polls p WHERE p.id=poll_id));
CREATE POLICY screening_poll_options_host_manage ON public.screening_poll_options
 FOR ALL TO authenticated USING (EXISTS (
   SELECT 1 FROM public.screening_polls p JOIN public.screenings s ON s.id=p.screening_id
   JOIN public.content c ON c.id=s.content_id WHERE p.id=poll_id AND c.creator_id=auth.uid()
 )) WITH CHECK (EXISTS (
   SELECT 1 FROM public.screening_polls p JOIN public.screenings s ON s.id=p.screening_id
   JOIN public.content c ON c.id=s.content_id WHERE p.id=poll_id AND c.creator_id=auth.uid()
 ));
CREATE POLICY screening_poll_votes_read_self_or_host ON public.screening_poll_votes
 FOR SELECT TO authenticated USING (user_id=auth.uid() OR EXISTS (
   SELECT 1 FROM public.screening_polls p JOIN public.screenings s ON s.id=p.screening_id
   JOIN public.content c ON c.id=s.content_id WHERE p.id=poll_id AND c.creator_id=auth.uid()
 ));
CREATE POLICY screening_seats_read_authenticated ON public.screening_seats
 FOR SELECT TO authenticated USING (true);
CREATE POLICY screening_seats_host_manage ON public.screening_seats
 FOR ALL TO authenticated USING (EXISTS (
   SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
   WHERE s.id=screening_id AND c.creator_id=auth.uid()
 )) WITH CHECK (EXISTS (
   SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
   WHERE s.id=screening_id AND c.creator_id=auth.uid()
 ));
CREATE POLICY screening_seat_reservations_read_owner_or_host ON public.screening_seat_reservations
 FOR SELECT TO authenticated USING (user_id=auth.uid() OR EXISTS (
   SELECT 1 FROM public.screenings s JOIN public.content c ON c.id=s.content_id
   WHERE s.id=screening_id AND c.creator_id=auth.uid()
 ));

CREATE OR REPLACE FUNCTION public.cast_screening_poll_vote(p_poll_id uuid, p_option_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $fn$
DECLARE v_poll public.screening_polls%rowtype; v_user uuid := auth.uid();
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_poll FROM public.screening_polls WHERE id=p_poll_id FOR UPDATE;
 IF NOT FOUND OR NOT v_poll.is_active OR (v_poll.closes_at IS NOT NULL AND v_poll.closes_at<=now()) THEN
   RAISE EXCEPTION 'poll_closed_or_unavailable';
 END IF;
 IF NOT (
   EXISTS (SELECT 1 FROM public.screening_tickets st WHERE st.screening_id=v_poll.screening_id
     AND st.user_id=v_user AND st.payment_status='completed' AND st.refunded_at IS NULL AND st.expires_at>now())
   OR EXISTS (SELECT 1 FROM public.tickets t WHERE t.user_id=v_user AND t.revoked_at IS NULL
     AND t.valid_from<=now() AND t.valid_until>now() AND t.metadata->>'screening_id'=v_poll.screening_id::text)
 ) THEN RAISE EXCEPTION 'verified_ticket_required' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.screening_poll_options WHERE id=p_option_id AND poll_id=p_poll_id) THEN
   RAISE EXCEPTION 'invalid_poll_option';
 END IF;
 INSERT INTO public.screening_poll_votes(poll_id,option_id,user_id)
 VALUES(p_poll_id,p_option_id,v_user)
 ON CONFLICT(poll_id,user_id) DO UPDATE SET option_id=EXCLUDED.option_id,created_at=now();
 RETURN jsonb_build_object('success',true,'poll_id',p_poll_id,'option_id',p_option_id);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.reserve_screening_seat(
 p_screening_id uuid,p_seat_id uuid,p_screening_ticket_id uuid DEFAULT NULL,p_ticket_id uuid DEFAULT NULL,
 p_guest_payment_order_id uuid DEFAULT NULL,p_live_payment_order_id uuid DEFAULT NULL,p_hold_minutes integer DEFAULT 10
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $fn$
DECLARE v_user uuid:=auth.uid(); v_res public.screening_seat_reservations%rowtype;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 IF num_nonnulls(p_screening_ticket_id,p_ticket_id,p_guest_payment_order_id,p_live_payment_order_id)<>1
   OR p_hold_minutes NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'invalid_reservation_request'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.screening_seats WHERE id=p_seat_id AND screening_id=p_screening_id AND is_enabled) THEN
   RAISE EXCEPTION 'seat_unavailable';
 END IF;
 IF p_screening_ticket_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.screening_tickets
   WHERE id=p_screening_ticket_id AND screening_id=p_screening_id AND user_id=v_user
   AND payment_status='completed' AND refunded_at IS NULL AND expires_at>now()) THEN RAISE EXCEPTION 'verified_ticket_required'; END IF;
 IF p_ticket_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.tickets
   WHERE id=p_ticket_id AND user_id=v_user AND revoked_at IS NULL AND valid_from<=now() AND valid_until>now()
   AND metadata->>'screening_id'=p_screening_id::text) THEN RAISE EXCEPTION 'verified_ticket_required'; END IF;
 IF p_guest_payment_order_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.guest_payment_orders o
   JOIN public.screening_tickets st ON st.id=o.ticket_id WHERE o.id=p_guest_payment_order_id
   AND st.screening_id=p_screening_id AND st.user_id=v_user AND o.status='pending') THEN RAISE EXCEPTION 'valid_pending_order_required'; END IF;
 IF p_live_payment_order_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.live_payment_orders o
   WHERE o.id=p_live_payment_order_id AND o.screening_id=p_screening_id AND o.user_id=v_user AND o.status='pending') THEN RAISE EXCEPTION 'valid_pending_order_required'; END IF;
 INSERT INTO public.screening_seat_reservations(screening_id,seat_id,screening_ticket_id,ticket_id,
   guest_payment_order_id,live_payment_order_id,user_id,status,hold_expires_at)
 VALUES(p_screening_id,p_seat_id,p_screening_ticket_id,p_ticket_id,p_guest_payment_order_id,p_live_payment_order_id,
   v_user,CASE WHEN p_screening_ticket_id IS NOT NULL OR p_ticket_id IS NOT NULL THEN 'confirmed' ELSE 'held' END,
   CASE WHEN p_screening_ticket_id IS NOT NULL OR p_ticket_id IS NOT NULL THEN NULL ELSE now()+make_interval(mins=>p_hold_minutes) END)
 RETURNING * INTO v_res;
 RETURN jsonb_build_object('success',true,'reservation_id',v_res.id,'status',v_res.status,'hold_expires_at',v_res.hold_expires_at);
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'seat_already_reserved' USING ERRCODE='23505';
END;
$fn$;

CREATE OR REPLACE FUNCTION public.release_expired_seat_holds()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $fn$
DECLARE v_count integer;
BEGIN
 UPDATE public.screening_seat_reservations SET status='expired',updated_at=now()
 WHERE status='held' AND hold_expires_at<=now();
 GET DIAGNOSTICS v_count=ROW_COUNT;
 RETURN v_count;
END;
$fn$;

-- Explicit least-privilege grants. No client structural privileges.
REVOKE ALL ON public.screening_chat_messages,public.screening_polls,public.screening_poll_options,
 public.screening_poll_votes,public.screening_seats,public.screening_seat_reservations FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.screening_chat_messages TO authenticated;
GRANT SELECT,INSERT,UPDATE ON public.screening_polls TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.screening_poll_options TO authenticated;
GRANT SELECT ON public.screening_poll_votes TO authenticated;
GRANT SELECT,INSERT,UPDATE ON public.screening_seats TO authenticated;
GRANT SELECT ON public.screening_seat_reservations TO authenticated;
GRANT ALL ON public.screening_chat_messages,public.screening_polls,public.screening_poll_options,
 public.screening_poll_votes,public.screening_seats,public.screening_seat_reservations TO service_role;
REVOKE ALL ON FUNCTION public.cast_screening_poll_vote(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.reserve_screening_seat(uuid,uuid,uuid,uuid,uuid,uuid,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.release_expired_seat_holds() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.cast_screening_poll_vote(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_screening_seat(uuid,uuid,uuid,uuid,uuid,uuid,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.release_expired_seat_holds() TO service_role;

COMMIT;