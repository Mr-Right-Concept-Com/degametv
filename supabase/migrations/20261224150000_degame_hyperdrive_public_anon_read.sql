-- Allow the dedicated Hyperdrive login to SET LOCAL ROLE anon for explicit public-read routes.
-- NOINHERIT on the login role prevents anon privileges from being inherited by default.
-- The anon role itself remains non-owner and NOSUPERUSER/NOBYPASSRLS; table RLS still applies.
GRANT anon TO degame_hyperdrive_app;
GRANT SELECT ON TABLE public.events TO anon;
