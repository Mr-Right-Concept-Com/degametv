-- DeGame seat inventory read model and owner-authorized hold release.
-- Status: MIGRATION-COMMITTED / AWAITING-APPLY-APPROVAL
-- Reconciled read-only against PostgreSQL 17.6:
--   screening_seats(id, screening_id, section, row_label, seat_label,
--     position_x, position_y, price_tier, is_enabled, created_at)
--   screening_seat_reservations(id, screening_id, seat_id,
--     screening_ticket_id, ticket_id, guest_payment_order_id,
--     live_payment_order_id, user_id, status, hold_expires_at,
--     created_at, updated_at)
-- Existing reservation statuses: held, confirmed, released, expired, cancelled.
-- Existing reserve_screening_seat(...) requires exactly one ticket/order ref.
--
-- No production DDL/DML is authorized by this commit.
--
-- Rollback (review dependencies first):
--   DROP VIEW IF EXISTS public.public_screening_seats;
--   DROP TRIGGER IF EXISTS live_payment_order_seat_hold_guard ON public.live_payment_orders;
--   DROP FUNCTION IF EXISTS public.confirm_live_payment_seat_hold();
--   DROP FUNCTION IF EXISTS public.release_screening_seat_hold(uuid);
--   DROP FUNCTION IF EXISTS public.is_screening_seat_available(uuid,uuid);
--   DROP POLICY IF EXISTS screening_seats_read_public_inventory ON public.screening_seats;
--   CREATE POLICY screening_seats_read_authenticated
--     ON public.screening_seats FOR SELECT TO authenticated USING (true);
--   REVOKE SELECT ON public.screening_seats FROM anon;
--   (The previous authenticated read policy was USING (true); restore it only
--    if reverting this migration is explicitly approved.)
--   (Restore prior grants/view dependencies from the deployment snapshot.)

BEGIN;

ALTER TABLE public.screening_seats ENABLE ROW LEVEL SECURITY;

-- Replace the broad authenticated read predicate with public-event-scoped
-- inventory visibility. Seat rows contain layout metadata only; reservation
-- ownership and payment/order identifiers remain in the private reservation
-- table and are never projected by the public view.
DROP POLICY IF EXISTS screening_seats_read_authenticated ON public.screening_seats;
DROP POLICY IF EXISTS screening_seats_read_public_inventory ON public.screening_seats;
CREATE POLICY screening_seats_read_public_inventory
ON public.screening_seats
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.screenings s
    WHERE s.id = screening_seats.screening_id
      AND s.status = 'published'
      AND COALESCE(s.event_visibility, 'public') IN ('public','unlisted')
      AND COALESCE(s.invite_only, false) = false
  )
);

GRANT SELECT ON public.screening_seats TO anon, authenticated;

-- Narrow boolean-only privileged lookup lets a security-invoker view expose
-- availability without granting readers access to reservation identities.
CREATE OR REPLACE FUNCTION public.is_screening_seat_available(
  p_seat_id uuid,
  p_screening_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.screening_seats ss
    JOIN public.screenings s ON s.id = ss.screening_id
    WHERE ss.id = p_seat_id
      AND ss.screening_id = p_screening_id
      AND ss.is_enabled = true
      AND s.status = 'published'
      AND COALESCE(s.event_visibility, 'public') IN ('public','unlisted')
      AND COALESCE(s.invite_only, false) = false
  )
  AND NOT EXISTS (
    SELECT 1
    FROM public.screening_seat_reservations r
    WHERE r.seat_id = p_seat_id
      AND r.screening_id = p_screening_id
      AND r.status IN ('held','confirmed')
  );
$function$;
REVOKE ALL ON FUNCTION public.is_screening_seat_available(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_screening_seat_available(uuid,uuid) TO anon, authenticated;

CREATE OR REPLACE VIEW public.public_screening_seats
WITH (security_invoker = true, security_barrier = true)
AS
SELECT
  ss.id,
  ss.screening_id,
  ss.section,
  ss.row_label,
  ss.seat_label,
  ss.position_x,
  ss.position_y,
  ss.price_tier,
  ss.is_enabled,
  CASE
    WHEN availability.is_available THEN 'available'
    ELSE 'reserved'
  END AS availability_status,
  availability.is_available
FROM public.screening_seats ss
JOIN public.screenings s ON s.id = ss.screening_id
CROSS JOIN LATERAL (
  SELECT public.is_screening_seat_available(ss.id, ss.screening_id) AS is_available
) availability
WHERE ss.is_enabled = true
  AND s.status = 'published'
  AND COALESCE(s.event_visibility, 'public') IN ('public','unlisted')
  AND COALESCE(s.invite_only, false) = false;

GRANT SELECT ON public.public_screening_seats TO anon, authenticated;

-- A provider-confirmed payment must not silently fulfill a ticket after
-- its selected seat hold has expired or been released. Lock and confirm the
-- reservation in the same transaction that marks the order paid. Orders with
-- no seat reservation retain the existing checkout behavior.
CREATE OR REPLACE FUNCTION public.confirm_live_payment_seat_hold()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_reservation public.screening_seat_reservations%ROWTYPE;
BEGIN
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  IF OLD.status = 'pending' AND NEW.status = 'paid' THEN
    SELECT * INTO v_reservation
    FROM public.screening_seat_reservations
    WHERE live_payment_order_id = NEW.id
    FOR UPDATE;

    IF FOUND THEN
      IF v_reservation.status <> 'held'
         OR v_reservation.hold_expires_at IS NULL
         OR v_reservation.hold_expires_at <= now() THEN
        RAISE EXCEPTION 'seat_hold_expired_payment_fulfillment_blocked'
          USING ERRCODE = '23514';
      END IF;

      UPDATE public.screening_seat_reservations
      SET status = 'confirmed',
          hold_expires_at = NULL,
          updated_at = now()
      WHERE id = v_reservation.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.confirm_live_payment_seat_hold() FROM PUBLIC;

DROP TRIGGER IF EXISTS live_payment_order_seat_hold_guard ON public.live_payment_orders;
CREATE TRIGGER live_payment_order_seat_hold_guard
BEFORE UPDATE OF status ON public.live_payment_orders
FOR EACH ROW
EXECUTE FUNCTION public.confirm_live_payment_seat_hold();

-- Release only a reservation belonging to the current authenticated user.
-- Both an unexpired hold and a scheduler-marked expired hold are releasable.
-- Confirmed, cancelled, released, anonymous, or another user's reservations
-- cannot be changed through this function.
CREATE OR REPLACE FUNCTION public.release_screening_seat_hold(
  p_reservation_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_reservation public.screening_seat_reservations%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;

  UPDATE public.screening_seat_reservations
  SET status = 'released',
      updated_at = now()
  WHERE id = p_reservation_id
    AND user_id = v_user_id
    AND status IN ('held','expired')
  RETURNING * INTO v_reservation;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'reservation_not_owned_or_releasable' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'reservation_id', v_reservation.id,
    'status', v_reservation.status,
    'released_at', v_reservation.updated_at
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.release_screening_seat_hold(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.release_screening_seat_hold(uuid) TO authenticated;

COMMIT;
