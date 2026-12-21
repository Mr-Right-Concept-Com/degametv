# Operator checklist

## GitHub Actions and Supabase deployment

- [ ] Confirm `.github/workflows/verify-all.yml` has its `push` trigger for `main` and `workflow_dispatch`. It currently runs full `verify:all` on every push to main; this is intentionally not path-filtered.
- [ ] Add repository Actions secret `SUPABASE_ACCESS_TOKEN` with a Supabase personal access token. Without it, the Edge Function deployment workflow reports a warning and skips deployment.
- [ ] Add repository Actions secret `SUPABASE_PROJECT_REF` containing the target Supabase project reference. Without it, deployment is skipped with a warning.
- [ ] Review GitHub Actions usage after enabling automatic full verification. Every push to main starts verification; keep commits scoped and avoid bot-generated commit loops. Supabase CLI is pinned to stable `3.5.0` to avoid unauthenticated GitHub latest-release API rate limits; cleanup is guarded when CLI setup fails.
- [ ] Confirm deployment logs list only changed Edge Functions. Changes under `supabase/functions/_shared/` intentionally redeploy all functions because shared runtime code affects every function.
- [ ] Keep production database migrations separately reviewed/applied; the Edge Function deployment workflow does not apply database migrations.

## Staging acceptance credentials

- [ ] Provide isolated staging identities and role tokens for organizer, participant, second participant, judge, finance approver and payout processor where required.
- [ ] Provide an isolated funded staging wallet and real provider sandbox transaction references for checkout, refund, payout and reconciliation acceptance.
- [ ] Never place production secrets, payment credentials, or personal data in test fixtures or repository files.
