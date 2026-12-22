-- REVIEW ONLY — DO NOT APPLY.
-- DeGame Hyperdrive request role draft. Requires DBA review against the exact
-- live schema, grants, RLS policies, views, functions, sequences and migrations.
-- This file is intentionally outside supabase/migrations/ and must never be
-- applied by supabase db push or an automated migration runner.
--
-- IMPORTANT: The adapter sets LOCAL ROLE authenticated and transaction-local
-- request.jwt.claims. This draft creates a LOGIN transport role that may SET
-- ROLE authenticated, but it must not own objects or bypass RLS. Credentials
-- must be provisioned out-of-band and stored only in Cloudflare secrets.
--
-- The authenticated role must already exist as Supabase's intended RLS role.
-- Review membership implications with the DBA: membership is narrowly scoped
-- to SET ROLE and does not grant ownership, superuser or BYPASSRLS.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'degame_hyperdrive') THEN
    CREATE ROLE degame_hyperdrive
      LOGIN
      NOSUPERUSER
      NOCREATEDB
      NOCREATEROLE
      NOINHERIT
      NOREPLICATION
      NOBYPASSRLS;
  END IF;
END
$$;

ALTER ROLE degame_hyperdrive
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT
  NOREPLICATION NOBYPASSRLS;

-- Database CONNECT only. Replace the database identifier only after DBA review.
GRANT CONNECT ON DATABASE postgres TO degame_hyperdrive;

-- No schema USAGE, table, sequence or function privileges are granted directly
-- to the transport role. It must assume the existing authenticated role per
-- transaction; this membership is the only intended privilege bridge.
-- Confirm the authenticated role is not privileged and has no ownership.
GRANT authenticated TO degame_hyperdrive;

-- Explicitly deny dangerous capabilities as defense in depth.
REVOKE CREATE ON SCHEMA public FROM degame_hyperdrive;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM degame_hyperdrive;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM degame_hyperdrive;

COMMIT;

-- DBA approval checklist (manual; not executable):
-- [ ] Confirm authenticated is NOLOGIN/NOSUPERUSER/NOBYPASSRLS and owns no objects.
-- [ ] Confirm authenticated grants/policies cover only required application objects.
-- [ ] Confirm any required non-public schema usage is granted to authenticated,
--     not directly to degame_hyperdrive.
-- [ ] Confirm SECURITY DEFINER functions and search_path are reviewed.
-- [ ] Confirm the Hyperdrive connection uses TLS and a secret-managed password.
-- [ ] Confirm JWT verifier checks signature, issuer, audience, exp and role.
-- [ ] Confirm role membership semantics and SET ROLE are supported by the
--     selected Supabase plan/role configuration before applying.
-- [ ] Apply only through a separately approved DBA change, then verify RLS
--     behavior with anon, authenticated, cross-user and revoked-token tests.

-- This draft intentionally does not create/alter authenticated, grant table
-- privileges, change RLS policies, create schemas, or modify production data.
