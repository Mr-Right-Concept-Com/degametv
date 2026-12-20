-- RLS policies on public-safe tables call this helper for anon users.
-- Its implementation returns false whenever auth.uid() is null and only
-- evaluates the current user's role when the supplied ID matches auth.uid().
BEGIN;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO anon, authenticated;
COMMIT;
