-- DeGame Hyperdrive PostgreSQL login role — REVIEW ONLY.
-- DO NOT APPLY to production without a separately approved DB change.
-- Target: existing Supabase PostgreSQL 17.6 (database "postgres").
--
-- Design:
--   * Dedicated LOGIN role; never postgres or service_role.
--   * NOINHERIT + explicit SET membership into anon/authenticated.
--   * RLS and existing grants are exercised by SET LOCAL ROLE inside each
--     request transaction; no direct table grants and no BYPASSRLS.
--   * Password is provisioned out-of-band into Cloudflare Hyperdrive. Never
--     put a password in this file, repository, Wrangler vars, or logs.
--
-- Prerequisites to verify immediately before approval:
--   1. Supabase exposes anon and authenticated roles (read-only verified).
--   2. The app's required public RPC/table grants are correct for those roles.
--   3. The application adapter always opens a transaction, installs JWT claims,
--      SET LOCAL ROLE anon/authenticated, and commits/rolls back before reuse.
--   4. Auth/RLS tests pass using real Supabase-issued JWT claims in an isolated DB.
--
-- This script intentionally does not grant access to auth/storage schemas,
-- service_role, secrets, Vault, or any privileged schema. Add narrowly scoped
-- grants only after an explicit access inventory and security review.

BEGIN;

DO $role$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'de_game_hyperdrive') THEN
    CREATE ROLE de_game_hyperdrive
      LOGIN
      NOINHERIT
      NOSUPERUSER
      NOCREATEDB
      NOCREATEROLE
      NOREPLICATION
      NOBYPASSRLS;
  END IF;
END
$role$;

-- Fail closed if a pre-existing role does not satisfy the intended posture.
ALTER ROLE de_game_hyperdrive
  NOINHERIT
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS;

-- Membership grants permission to SET ROLE, not implicit privilege inheritance.
-- The adapter must choose exactly one role per transaction based on verified
-- request identity and must install the matching JWT claims transaction-locally.
GRANT anon, authenticated TO de_game_hyperdrive
  WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;

-- Connection access only; business privileges remain those of the selected
-- Supabase role after SET LOCAL ROLE.
GRANT CONNECT ON DATABASE postgres TO de_game_hyperdrive;

-- Conservative session defaults. Per-request transaction-local settings and
-- SET LOCAL ROLE must be used; never rely on session-level identity state.
ALTER ROLE de_game_hyperdrive SET search_path = public, extensions;
ALTER ROLE de_game_hyperdrive SET statement_timeout = '15s';
ALTER ROLE de_game_hyperdrive SET idle_in_transaction_session_timeout = '10s';

COMMIT;

-- Required adapter transaction pattern (illustrative; do not run standalone):
--
-- BEGIN;
-- SET LOCAL ROLE authenticated; -- or anon for an explicitly anonymous request
-- SELECT set_config('request.jwt.claims', $1, true); -- verified JWT claims JSON
-- SELECT set_config('request.jwt.claim.sub', $2, true); -- verified subject or ''
-- SELECT set_config('request.jwt.claim.role', 'authenticated', true);
-- -- Execute parameterized application queries/RPCs only inside this transaction.
-- COMMIT;
--
-- On any error: ROLLBACK. The adapter must never return a connection with an
-- open transaction. Hyperdrive manages upstream pooling; the app must avoid
-- process-global mutable identity state and must use transaction-local SET.
--
-- Post-approval verification:
--   SELECT rolname, rolcanlogin, rolsuper, rolcreaterole, rolcreatedb,
--          rolreplication, rolbypassrls
--   FROM pg_roles WHERE rolname = 'de_game_hyperdrive';
--   SELECT pg_has_role('de_game_hyperdrive','anon','SET'),
--          pg_has_role('de_game_hyperdrive','authenticated','SET'),
--          pg_has_role('de_game_hyperdrive','service_role','SET');
-- Expected: true, true, false; rolbypassrls=false; all elevated flags=false.
