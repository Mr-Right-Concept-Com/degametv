# DeGame Live P4 database reconciliation

**Inspection date:** 2026-12-22
**Project:** dxijsbbdtwtbwdaajiyn (degametv)
**Policy:** evidence-only production inspection; no production DDL, migration-history edits, customer-row changes, or financial-row changes were performed.

## Observed production state

The Supabase project is ACTIVE_HEALTHY on PostgreSQL 17.6.

Read-only inspection established:

- public.live_broadcast_sessions exists and has RLS enabled.
- public.live_signaling_tokens exists and has RLS enabled.
- public.live_authorize_signaling(uuid,text) exists.
- The deployed authorization function is the P2 version. Its private-session branch explicitly rejects subscribers with "Private test room has no subscribers" and SQLSTATE 42501.
- The migration ledger records degame_live_p2_sessions at version 20261222020057. The repository source migration is named 20261222100000_degame_live_p2_sessions.sql; the ledger version is therefore not a literal filename timestamp and must not be reconciled by filename equality alone.
- The ledger's latest observed migration version was 20261222020057.
- public.live_session_invitations did not exist at inspection time.
- public.studio_memberships contains studio_account_id, user_id, role, accepted_at, and revoked_at; the deployed live_studio_role(uuid,uuid) helper uses accepted, non-revoked memberships.

## Repository action

The forward-only migration 20261222120000_degame_live_private_invites.sql remains the repository's P4 schema change. It creates the invitation table, enables RLS, denies direct client table access, grants service-role access, and replaces live_authorize_signaling while retaining the public ticket-entitlement branch.

The new deterministic SQL behavior test is supabase/tests/degame_live_private_invites_behavior.sql. It uses disposable identities and fixtures in a transaction and rolls back. It must be run against an isolated database after applying repository migrations locally.

## Deployment gate

P4 migration is pending in production. No migration was applied to the production Supabase project in this work. The code and database are intentionally not represented as fully reconciled until the migration is applied through the approved migration process and the SQL behavior test passes against an isolated migrated database.

Public LIVE remains NO-GO. The WebSocket server endpoint /ws/signal is not present in the frozen Go SFU service, so the TypeScript signaling client is a typed client contract and must not be treated as a functioning production transport.

## P5.2 health adapter configuration

The authenticated GET /api/live/sessions/:id endpoint accepts includeSfuHealth=true and returns an sfu_health result. It calls the SFU /healthz from the server runtime and fails closed unless the real response is healthy and includes the HMAC-SHA256 attestation contract.

Configure server-only environment variables before enabling this check:

- DEGAME_LIVE_SFU_HEALTH_URL: HTTPS base URL for the SFU service.
- DEGAME_LIVE_SFU_HEALTH_TOKEN: the health bearer token. Never expose it to the browser.

The adapter has not been run against a deployed SFU in this work. Its unit tests use a deterministic mock response.
