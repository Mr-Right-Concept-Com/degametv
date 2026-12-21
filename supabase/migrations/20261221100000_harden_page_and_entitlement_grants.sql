-- Least-privilege grants for canonical Pages, follows and viewer entitlements.
-- RLS remains the row-level authorization boundary; SQL grants are narrowed so
-- client roles cannot even attempt operations the product does not support.
-- This migration intentionally does not change data, policies, providers or funds.

BEGIN;

REVOKE ALL PRIVILEGES ON TABLE public.pages FROM anon, authenticated;
GRANT SELECT ON TABLE public.pages TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.pages TO authenticated;

-- Anonymous visitors need public Page reads, not access to the membership helper.
-- Keep the SECURITY DEFINER membership predicate available only to signed-in
-- users, and split public versus authenticated Page read policies accordingly.
DROP POLICY IF EXISTS pages_public_or_member_read ON public.pages;
DROP POLICY IF EXISTS pages_public_read_anon ON public.pages;
CREATE POLICY pages_public_read_anon ON public.pages
  FOR SELECT TO anon
  USING (visibility IN ('public','unlisted') AND archived_at IS NULL);
DROP POLICY IF EXISTS pages_authenticated_read ON public.pages;
CREATE POLICY pages_authenticated_read ON public.pages
  FOR SELECT TO authenticated
  USING (
    (visibility IN ('public','unlisted') AND archived_at IS NULL)
    OR owner_user_id = (SELECT auth.uid())
    OR public.has_active_page_role(id, ARRAY['owner','admin','editor','member'])
  );
REVOKE EXECUTE ON FUNCTION public.has_active_page_role(uuid,text[]) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_active_page_role(uuid,text[]) TO authenticated;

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
