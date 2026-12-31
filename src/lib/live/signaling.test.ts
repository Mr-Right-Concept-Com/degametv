import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseLiveSignal, type LiveSignalEnvelope } from "./signaling";

const valid: LiveSignalEnvelope = {
  version: 1,
  type: "offer",
  sessionId: "session-1",
  roomId: "room-1",
  peerId: "peer-1",
  sentAt: "2026-12-31T12:00:00.000Z",
  payload: { sdp: "offer" },
};

describe("parseLiveSignal", () => {
  it("accepts a well-formed versioned envelope", () => {
    assert.deepEqual(parseLiveSignal(valid), valid);
  });

  for (const key of ["sessionId", "roomId", "peerId"] as const) {
    it(`rejects an empty ${key}`, () => {
      assert.throws(() => parseLiveSignal({ ...valid, [key]: "  " }), /Invalid signaling envelope/);
    });
  }

  it("rejects an invalid timestamp", () => {
    assert.throws(() => parseLiveSignal({ ...valid, sentAt: "not-a-date" }), /Invalid signaling envelope/);
  });

  it("rejects a missing payload while preserving explicit null payloads", () => {
    const { payload: _payload, ...withoutPayload } = valid;
    assert.throws(() => parseLiveSignal(withoutPayload), /Invalid signaling envelope/);
    assert.equal(parseLiveSignal({ ...valid, payload: null }).payload, null);
  });
});
