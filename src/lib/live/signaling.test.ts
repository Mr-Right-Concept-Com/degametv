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

it("rejects oversized identifiers", () => {
  assert.throws(() => parseLiveSignal({ ...valid, peerId: "p".repeat(257) }), /Invalid signaling envelope/);
});

it("rejects payloads above 64 KiB", () => {
  assert.throws(() => parseLiveSignal({ ...valid, payload: { data: "x".repeat(64 * 1024) } }), /size limit/);
});

it("rejects non-JSON payloads", () => {
  const payload: Record<string, unknown> = {};
  payload.self = payload;
  assert.throws(() => parseLiveSignal({ ...valid, payload }), /Invalid signaling payload/);
});

import { LiveSignalClient, type LiveSignalClientOptions } from "./signaling";

function createSendHarness(overrides: Partial<LiveSignalClientOptions> = {}) {
  const sent: string[] = [];
  const socket = {
    readyState: 1,
    onopen: null as ((event: unknown) => void) | null,
    onmessage: null as ((event: { data: unknown }) => void) | null,
    onerror: null as ((event: unknown) => void) | null,
    onclose: null as ((event: unknown) => void) | null,
    send: (data: string) => sent.push(data),
    close: () => undefined,
  };
  const client = new LiveSignalClient({
    url: "wss://signal.invalid", token: "short-lived-token", sessionId: "session-1", roomId: "room-1", peerId: "peer-1",
    peerConnection: {} as LiveSignalClientOptions["peerConnection"],
    createSocket: () => socket,
    ...overrides,
  });
  client.connect();
  return { client, socket, sent };
}

describe("LiveSignalClient outbound validation", () => {
  it("rejects oversized payloads before writing to the socket", () => {
    const { client, sent } = createSendHarness();
    assert.throws(() => client.send("offer", { data: "x".repeat(64 * 1024) }), /size limit/);
    assert.equal(sent.length, 0);
  });

  it("rejects invalid local identifiers before writing to the socket", () => {
    const { client, sent } = createSendHarness({ peerId: "  " });
    assert.throws(() => client.send("offer", { sdp: "offer" }), /Invalid signaling envelope/);
    assert.equal(sent.length, 0);
  });

  it("sends a valid bounded envelope", () => {
    const { client, sent } = createSendHarness();
    client.send("offer", { sdp: "offer" });
    assert.equal(sent.length, 1);
    assert.deepEqual(parseLiveSignal(JSON.parse(sent[0])), { ...valid, sentAt: JSON.parse(sent[0]).sentAt });
  });
});
