import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const migration = readFileSync("supabase/migrations/20261222120000_degame_live_private_invites.sql", "utf8");
const structural = readFileSync("supabase/tests/degame_live_private_invites_contract.sql", "utf8");
const behavioral = readFileSync("supabase/tests/degame_live_private_invites_behavior.sql", "utf8");
test("private invitation migration is RLS-protected and grants no direct client access", () => {
  assert.ok(migration.includes("enable row level security"));
  assert.ok(migration.includes("revoke all on public.live_session_invitations from public, anon, authenticated"));
  assert.ok(migration.includes("grant select, insert, update, delete on public.live_session_invitations to service_role"));
});
test("private subscribers require a permitted Studio role or accepted unexpired invitation", () => {
  assert.ok(migration.includes("status='ACCEPTED'"));
  assert.ok(migration.includes("expires_at>now()"));
  assert.ok(migration.includes("invitee_user_id=v_actor"));
  assert.ok(migration.includes("invitee_email=v_email"));
  assert.ok(migration.includes("errcode='42501'"));
});
test("public ticket entitlement gate is retained", () => {
  assert.ok(migration.includes("user_ticket_entitlements"));
  assert.ok(migration.includes("e.is_active=true"));
  assert.ok(migration.includes("e.revoked_at is null"));
  assert.ok(migration.includes("Active paid entitlement required"));
});
test("structural SQL contract and deterministic behavior fixtures cover authorization cases", () => {
  assert.ok(structural.includes("live_session_invitations"));
  for (const phrase of ["owner_private_subscriber_contract_failed","accepted, permitted Studio member","revoked_invitation_was_accepted","expired_invitation_was_accepted","unauthorized_subscriber_was_accepted","ticketed_subscriber_without_entitlement_was_accepted"]) {
    assert.ok(behavioral.includes(phrase), "missing behavioral case " + phrase);
  }
  assert.ok(behavioral.includes("returned_sqlstate"));
  assert.ok(behavioral.includes("rollback;"));
});
