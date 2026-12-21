-- Restrict challenge read grants to the surfaces each client role needs.
BEGIN;
REVOKE SELECT ON public.challenge_entries, public.challenge_submissions,
 public.challenge_judges, public.challenge_scores, public.challenge_disputes,
 public.challenge_rewards FROM anon;
GRANT SELECT ON public.challenges, public.challenge_results TO anon;
GRANT SELECT ON public.challenge_audit_events TO authenticated;
COMMIT;
