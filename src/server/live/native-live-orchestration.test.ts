import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { LiveRoomId, LiveSessionDescriptor, LiveSessionId } from "../../lib/live/ports.js";
import { provisionNativePrivateSession, type NativeLiveProvisioningDependencies } from "./native-live-orchestration.js";

const session: LiveSessionDescriptor = {
  sessionId: "session-1" as LiveSessionId,
  roomId: "room-1" as LiveRoomId,
  creatorId: "creator-1",
  title: "Private test",
  lifecycle: "TESTING",
  privateTest: true,
  expiresAt: "2026-12-31T23:00:00.000Z",
};

function dependencies(overrides: Partial<NativeLiveProvisioningDependencies> = {}) {
  const calls: string[] = [];
  const deps: NativeLiveProvisioningDependencies = {
    createSession: async () => { calls.push("createSession"); return session; },
    createRoom: async ({ privateRoom, maxPublishers }) => {
      calls.push(`createRoom:${privateRoom}:${maxPublishers}`);
      return { roomId: session.roomId };
    },
    attestRoom: async () => { calls.push("attestRoom"); return { claims: { session_id: session.sessionId }, signature: "signed" }; },
    submitAttestation: async () => { calls.push("submitAttestation"); },
    markReady: async () => { calls.push("markReady"); },
    closeRoom: async () => { calls.push("closeRoom"); },
    ...overrides,
  };
  return { deps, calls };
}

describe("provisionNativePrivateSession", () => {
  it("provisions only a private room and marks it ready after attestation", async () => {
    const { deps, calls } = dependencies();
    const result = await provisionNativePrivateSession(deps, 4);
    assert.deepEqual(result, { session, roomId: session.roomId });
    assert.deepEqual(calls, ["createSession", "createRoom:true:4", "attestRoom", "submitAttestation", "markReady"]);
  });

  it("rejects invalid publisher capacity before creating a session", async () => {
    const { deps, calls } = dependencies();
    await assert.rejects(() => provisionNativePrivateSession(deps, 33), /capacity/);
    assert.deepEqual(calls, []);
  });

  it("refuses a public session before allocating a room", async () => {
    const { deps, calls } = dependencies({ createSession: async () => { calls.push("createSession"); return { ...session, privateTest: false }; } });
    await assert.rejects(() => provisionNativePrivateSession(deps), /refuses a public session/);
    assert.deepEqual(calls, ["createSession"]);
  });

  it("closes an allocated room when its identity is not canonical", async () => {
    const { deps, calls } = dependencies({ createRoom: async () => ({ roomId: "wrong-room" as LiveRoomId }) });
    await assert.rejects(() => provisionNativePrivateSession(deps), /identity does not match/);
    assert.deepEqual(calls, ["createSession", "closeRoom"]);
  });

  it("compensates when attestation submission fails", async () => {
    const { deps, calls } = dependencies({ submitAttestation: async () => { calls.push("submitAttestation"); throw new Error("attestation rejected"); } });
    await assert.rejects(() => provisionNativePrivateSession(deps), /attestation rejected/);
    assert.deepEqual(calls, ["createSession", "createRoom:true:1", "attestRoom", "submitAttestation", "closeRoom"]);
  });

  it("preserves both provisioning and cleanup failures", async () => {
    const { deps, calls } = dependencies({
      markReady: async () => { calls.push("markReady"); throw new Error("ready write failed"); },
      closeRoom: async () => { calls.push("closeRoom"); throw new Error("cleanup failed"); },
    });
    await assert.rejects(() => provisionNativePrivateSession(deps), (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.errors.length, 2);
      assert.match(String(error.errors[0]), /ready write failed/);
      assert.match(String(error.errors[1]), /cleanup failed/);
      return true;
    });
    assert.deepEqual(calls, ["createSession", "createRoom:true:1", "attestRoom", "submitAttestation", "markReady", "closeRoom"]);
  });
});
