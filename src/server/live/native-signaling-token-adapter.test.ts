import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NativeSignalingTokenAdapter } from "./native-media-adapters";

const key = "-----BEGIN PRIVATE KEY-----\\ninvalid-for-signing\\n-----END PRIVATE KEY-----";
const grant = { subjectId: "user-1", role: "publisher" as const, roomId: "room-1", sessionId: "session-1", ttlSeconds: 90 };

describe("NativeSignalingTokenAdapter grant preflight", () => {
  it("rejects blank or oversized identity before authorization", async () => {
    let authorized = false;
    const adapter = new NativeSignalingTokenAdapter(key, async () => { authorized = true; return true; }, async () => undefined);
    await assert.rejects(adapter.issue({ ...grant, subjectId: "  " }), /identity is invalid/);
    await assert.rejects(adapter.issue({ ...grant, roomId: "r".repeat(257) }), /identity is invalid/);
    assert.equal(authorized, false);
  });

  it("rejects invalid TTL before authorization", async () => {
    let authorized = false;
    const adapter = new NativeSignalingTokenAdapter(key, async () => { authorized = true; return true; }, async () => undefined);
    await assert.rejects(adapter.issue({ ...grant, ttlSeconds: 121 }), /TTL must be between 60 and 120/);
    assert.equal(authorized, false);
  });

  it("rejects an unsupported runtime role before authorization", async () => {
    let authorized = false;
    const adapter = new NativeSignalingTokenAdapter(key, async () => { authorized = true; return true; }, async () => undefined);
    await assert.rejects(adapter.issue({ ...grant, role: "owner" as typeof grant.role }), /role is invalid/);
    assert.equal(authorized, false);
  });

  it("does not sign or audit when authoritative authorization denies", async () => {
    let audited = false;
    const adapter = new NativeSignalingTokenAdapter(key, async () => false, async () => { audited = true; });
    await assert.rejects(adapter.issue(grant), /authorization denied/);
    assert.equal(audited, false);
  });
});
