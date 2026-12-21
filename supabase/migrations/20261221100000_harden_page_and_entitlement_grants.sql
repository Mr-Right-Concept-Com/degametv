-- Least-privilege grants for canonical Pages, follows and viewer entitlements.
-- RLS remains the row-level authorization boundary; SQL grants are narrowed so
-- client roles cannot even attempt operations the product does not support.
-- This migration intentionally does not change data, policies, providers or funds.

BEGIN;

REVOKE ALL PRIVILEGES ON TABLE public.pages FROM anon, authenticated;
GRANT SELECT ON TABLE public.pages TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.pages TO authenticated;

REVOKE ALL PRIVILEGES ON TABLE public.page_members FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.page_members TO authenticated;

REVOKE ALL PRIVILEGES ON TABLE public.follows FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.follows TO authenticated;

-- The canonical entitlement projection is a security-invoker view over the
-- underlying ticket tables. View consumers are read-only; source table RLS
-- continues to evaluate with the caller's auth.uid().
REVOKE ALL PRIVILEGES ON TABLE public.user_ticket_entitlements FROM anon, authenticated;
GRANT SELECT ON TABLE public.user_ticket_entitlements TO authenticated;

COMMIT;
