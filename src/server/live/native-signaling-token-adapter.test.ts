import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateKeyPairSync, verify as verifySignature } from "node:crypto";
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


  it("issues a verifiable EdDSA grant with bounded claims after authorization", async () => {
    const pair = generateKeyPairSync("ed25519");
    const privateKeyPem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const publicKey = pair.publicKey;
    const calls: string[] = [];
    const adapter = new NativeSignalingTokenAdapter(
      privateKeyPem,
      async () => { calls.push("authorize"); return true; },
      async () => { calls.push("audit"); },
    );

    const issued = await adapter.issue(grant);
    const [headerPart, payloadPart, signaturePart] = issued.token.split(".");
    assert.ok(headerPart && payloadPart && signaturePart);
    const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
    const claims = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    const valid = verifySignature(
      null,
      Buffer.from(`${headerPart}.${payloadPart}`),
      publicKey,
      Buffer.from(signaturePart, "base64url"),
    );

    assert.equal(valid, true);
    assert.deepEqual(header, { alg: "EdDSA", typ: "JWT" });
    assert.equal(claims.iss, "degame-control");
    assert.equal(claims.aud, "degame-native-media");
    assert.equal(claims.sub, grant.subjectId);
    assert.equal(claims.role, grant.role);
    assert.equal(claims.room_id, grant.roomId);
    assert.equal(claims.session_id, grant.sessionId);
    assert.equal(claims.jti, issued.jti);
    assert.equal(claims.exp - claims.iat, grant.ttlSeconds);
    assert.equal(Date.parse(issued.expiresAt), claims.exp * 1000);
    assert.deepEqual(calls, ["authorize", "audit"]);
  });

  it("does not sign or audit when authoritative authorization denies", async () => {
    let audited = false;
    const adapter = new NativeSignalingTokenAdapter(key, async () => false, async () => { audited = true; });
    await assert.rejects(adapter.issue(grant), /authorization denied/);
    assert.equal(audited, false);
  });
});
