-- Trigger entrypoints are not public RPCs. Keep execution restricted to the privileged backend role.
REVOKE ALL ON FUNCTION public.assert_balanced_ledger_entry() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.reject_ledger_mutation() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.assert_balanced_ledger_entry() TO service_role;
GRANT EXECUTE ON FUNCTION public.reject_ledger_mutation() TO service_role;
