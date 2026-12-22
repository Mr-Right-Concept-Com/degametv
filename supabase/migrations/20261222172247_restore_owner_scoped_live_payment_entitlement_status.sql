-- Restore the least-privilege source-column access required by the
-- security-invoker user_ticket_entitlements view.
-- The browser may read only payment status/reference for its own ticket rows.
-- Financial details, provider checkout data and guest orders remain private.

BEGIN;

DROP POLICY IF EXISTS live_payment_orders_owner_entitlement_status_read
  ON public.live_payment_orders;

CREATE POLICY live_payment_orders_owner_entitlement_status_read
  ON public.live_payment_orders
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

GRANT SELECT (provider_reference, status)
  ON TABLE public.live_payment_orders
  TO authenticated;

COMMIT;
