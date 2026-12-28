import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261222100000_degame_live_p2_sessions.sql", "utf8");
const tokenRoute = readFileSync("src/routes/api/live/sessions.$id.signal-token.ts", "utf8");
const tokenAdapter = readFileSync("src/server/live/native-media-adapters.ts", "utf8");
const sessionRoute = readFileSync("src/routes/api/live/sessions.ts", "utf8");
const transitionRoute = readFileSync("src/routes/api/live/sessions.$id.transition.ts", "utf8");
const healthRoute = readFileSync("src/routes/api/live/sessions.$id.health.ts", "utf8");
const studio = readFileSync("src/components/studio/LiveSessionWorkspace.tsx", "utf8");

test("database lifecycle guard defines legal edges and rejects illegal jumps", () => {
  assert.match(migration, /guard_live_broadcast_session_transition/);
  assert.match(migration, /Illegal DeGame Live transition/);
  assert.match(migration, /tg_op\s*=\s*'INSERT'/i);
  assert.match(migration, /Broadcast sessions must be created as unattested DRAFT records/);
  assert.match(migration, /old\.lifecycle_state='DRAFT' and new\.lifecycle_state in \('SCHEDULED','TESTING','CANCELLED'\)/);
  assert.match(migration, /old\.lifecycle_state='LIVE_OPEN' and new\.lifecycle_state in \('LIVE_GATED','ENDING'\)/);
  assert.doesNotMatch(migration, /old\.lifecycle_state='DRAFT' and new\.lifecycle_state in \([^)]*'LIVE_OPEN'/);
});

test("Studio draft access requires an accepted, non-revoked permitted member role", () => {
  assert.match(migration, /m\.accepted_at is not null and m\.revoked_at is null/);
  for (const role of ["producer", "director", "host", "lead_operator", "sound_engineer", "stage_director", "co_host"]) {
    assert.ok(migration.includes("'" + role + "'"), "missing permitted role " + role);
  }
  assert.match(migration, /'owner','admin','producer','director','host','lead_operator'/);
});

test("public transitions require canonical APPROVED verification, owner/lead operator, and SFU attestation", () => {
  assert.match(migration, /verification_status::text='APPROVED'/);
  assert.match(migration, /v_role in \('owner','lead_operator'\)/);
  assert.match(migration, /sfu_node_id is null or new\.sfu_ready_at is null/);
  assert.match(migration, /DeGame SFU is offline or has not attested readiness/);
  assert.match(migration, /Private test sessions cannot be published/);
  assert.match(migration, /Only ticketed or hybrid sessions can be gated/);
});

test("signaling JWT is short-lived, role-scoped, and bound to room and session", () => {
  assert.match(tokenRoute, /min\(60\)\.max\(120\)/);
  assert.match(tokenRoute, /p_participant_role:\s*input\.role/);
  assert.match(tokenRoute, /roomId/);
  assert.match(tokenRoute, /sessionId:\s*input\.id/);
  assert.match(tokenRoute, /NativeSignalingTokenAdapter/);
  assert.match(tokenRoute, /live_authorize_signaling/);
  assert.match(tokenRoute, /live_audit_signaling_token/);
  assert.match(tokenAdapter, /name: "Ed25519"/);
  assert.match(tokenAdapter, /iss: "degame-control"/);
  assert.match(tokenAdapter, /aud: "degame-native-media"/);
  assert.match(tokenAdapter, /role: input\.role/);
  assert.match(tokenAdapter, /room_id: input\.roomId/);
  assert.match(tokenAdapter, /session_id: input\.sessionId/);
  assert.match(tokenAdapter, /exp: now \+ input\.ttlSeconds/);
  assert.match(tokenAdapter, /live_audit_signaling_token/);
  assert.match(tokenAdapter, /jti/);
  assert.match(migration, /Room\/session binding mismatch/);
  assert.match(migration, /p_expires>now\(\)\+interval '2 minutes'/);
});

test("signaling authorization excludes private-room subscribers and requires paid entitlements behind gates", () => {
  assert.match(migration, /Private test room has no subscribers/);
  assert.match(migration, /Active paid entitlement required/);
  assert.match(migration, /v\.lifecycle_state='LIVE_GATED' or v\.session_mode='TICKETED_PPV'/);
  assert.match(migration, /e\.revoked_at is null/);
});

test("HYBRID_GATED opens without viewer entitlement until the gate is switched", () => {
  assert.match(migration, /gate_switched_at=case when v\.lifecycle_state='LIVE_OPEN' and p_next_state='LIVE_GATED' then now\(\)/);
  assert.match(migration, /v\.lifecycle_state='LIVE_GATED' or v\.session_mode='TICKETED_PPV'/);
});

test("API routes are authenticated through apiHandlers and validate lifecycle inputs", () => {
  for (const route of [sessionRoute, transitionRoute, tokenRoute, healthRoute]) assert.match(route, /apiHandlers\(apiPost/);
  assert.match(sessionRoute, /live_create_broadcast_session/);
  assert.match(transitionRoute, /live_transition_broadcast_session/);
  assert.match(healthRoute, /live_record_broadcast_health/);
  assert.match(healthRoute, /z\.literal\("studio"\)/);
});

test("Studio creates a persisted PRIVATE_TEST and never reports local preview as LIVE", () => {
  assert.match(studio, /\/api\/live\/sessions/);
  assert.match(studio, /sessionMode:\s*"PRIVATE_TEST"/);
  assert.match(studio, /\/signal-token/);
  assert.match(studio, /SFU Engine: Offline/);
  assert.match(studio, /does not start a broadcast/);
  assert.match(studio, /Public LIVE: NO-GO/);
});
