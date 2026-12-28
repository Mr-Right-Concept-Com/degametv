import assert from "node:assert/strict";
import test from "node:test";
import type {
  LiveRoomId,
  LiveSessionDescriptor,
  LiveSessionId,
} from "../../src/lib/live/ports.js";
import {
  executeEmergencyTakedown,
  provisionNativePrivateSession,
} from "../../src/server/live/native-live-orchestration.js";

const sessionId = "55555555-5555-4555-8555-555555555555" as LiveSessionId;
const roomId = "44444444-4444-4444-8444-444444444444" as LiveRoomId;
const session: LiveSessionDescriptor = {
  sessionId,
  roomId,
  creatorId: "creator-private-fixture",
  title: "Private native E2E",
  lifecycle: "WAITING_FOR_SFU",
  privateTest: true,
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
};

test("private provisioning orders session, native room, attestation and readiness", async () => {
  const calls: string[] = [];
  const result = await provisionNativePrivateSession({
    createSession: async () => {
      calls.push("create_session");
      return session;
    },
    createRoom: async ({ privateRoom }) => {
      assert.equal(privateRoom, true);
      calls.push("allocate_native_room");
      return { roomId };
    },
    attestRoom: async () => {
      calls.push("native_attestation");
      return {
        claims: { session_id: sessionId, room_id: roomId },
        signature: "signed-fixture",
      };
    },
    submitAttestation: async () => {
      calls.push("live_sfu_attestation");
    },
    markReady: async () => {
      calls.push("mark_ready");
    },
    closeRoom: async () => {
      calls.push("cleanup_room");
    },
  });
  assert.equal(result.roomId, roomId);
  assert.deepEqual(calls, [
    "create_session",
    "allocate_native_room",
    "native_attestation",
    "live_sfu_attestation",
    "mark_ready",
  ]);
});

test("private provisioning rejects public sessions and closes a room after attestation failure", async () => {
  let roomAllocated = false;
  await assert.rejects(
    () =>
      provisionNativePrivateSession({
        createSession: async () => ({ ...session, privateTest: false }),
        createRoom: async () => {
          roomAllocated = true;
          return { roomId };
        },
        attestRoom: async () => ({ claims: {}, signature: "" }),
        submitAttestation: async () => undefined,
        markReady: async () => undefined,
        closeRoom: async () => undefined,
      }),
    /refuses a public session/,
  );
  assert.equal(roomAllocated, false);

  const calls: string[] = [];
  await assert.rejects(
    () =>
      provisionNativePrivateSession({
        createSession: async () => session,
        createRoom: async () => {
          calls.push("allocate");
          return { roomId };
        },
        attestRoom: async () => {
          calls.push("attest");
          throw new Error("attestation unavailable");
        },
        submitAttestation: async () => undefined,
        markReady: async () => undefined,
        closeRoom: async () => {
          calls.push("close");
        },
      }),
    /attestation unavailable/,
  );
  assert.deepEqual(calls, ["allocate", "attest", "close"]);
});

test("emergency takedown runs every containment action in order and audits the outcome", async () => {
  const calls: string[] = [];
  const result = await executeEmergencyTakedown(
    { sessionId, roomId, reason: "moderation", eventId: "takedown-event-1" },
    {
      sfu: {
        closeRoom: async () => {
          calls.push("close_room");
        },
      },
      revokeIngest: async () => {
        calls.push("revoke_ingest");
      },
      stopRelays: async () => {
        calls.push("stop_relays");
      },
      revokePlayback: async () => {
        calls.push("revoke_playback");
      },
      broadcast: async () => {
        calls.push("realtime_broadcast");
      },
      audit: async ({ completed, failures }) => {
        calls.push("audit_log");
        assert.equal(completed.length, 5);
        assert.equal(failures.length, 0);
      },
    },
  );
  assert.deepEqual(result, {
    completed: [
      "close_room",
      "revoke_ingest",
      "stop_relays",
      "revoke_playback",
      "realtime_broadcast",
      "audit_log",
    ],
    failures: [],
  });
  assert.deepEqual(calls, [
    "close_room",
    "revoke_ingest",
    "stop_relays",
    "revoke_playback",
    "realtime_broadcast",
    "audit_log",
  ]);
});

test("emergency takedown continues after failures and records failed steps", async () => {
  const calls: string[] = [];
  const result = await executeEmergencyTakedown(
    {
      sessionId,
      roomId,
      reason: "entitlement_revoked",
      eventId: "takedown-event-2",
    },
    {
      sfu: {
        closeRoom: async () => {
          calls.push("close_room");
          throw new Error("node unreachable");
        },
      },
      revokeIngest: async () => {
        calls.push("revoke_ingest");
      },
      stopRelays: async () => {
        calls.push("stop_relays");
        throw new Error("relay timeout");
      },
      revokePlayback: async () => {
        calls.push("revoke_playback");
      },
      broadcast: async () => {
        calls.push("realtime_broadcast");
      },
      audit: async ({ failures }) => {
        calls.push("audit_log");
        assert.deepEqual(
          failures.map((failure) => failure.step),
          ["close_room", "stop_relays"],
        );
      },
    },
  );
  assert.deepEqual(calls, [
    "close_room",
    "revoke_ingest",
    "stop_relays",
    "revoke_playback",
    "realtime_broadcast",
    "audit_log",
  ]);
  assert.deepEqual(
    result.failures.map((failure) => failure.step),
    ["close_room", "stop_relays"],
  );
});
