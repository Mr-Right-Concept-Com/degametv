import assert from "node:assert/strict";
import test from "node:test";
import {
  createSfuAttestationHandler,
  signSfuAttestation,
  verifySfuAttestation,
  type SfuAttestationClaims,
} from "./live-sfu-attestation.ts";

const secret = "test-only-secret-with-at-least-thirty-two-characters";
const sessionId = "11111111-1111-4111-8111-111111111111";
const roomId = "22222222-2222-4222-8222-222222222222";
const nonce = "33333333-3333-4333-8333-333333333333";
const now = 1_800_000_000;
const claims = (overrides: Partial<SfuAttestationClaims> = {}): SfuAttestationClaims => ({
  node_id: "sfu-test-node-01",
  room_id: roomId,
  session_id: sessionId,
  iat: now,
  exp: now + 45,
  nonce,
  ...overrides,
});

test("rejects expired attestations", async () => {
  const value = claims({ iat: now - 90, exp: now - 1 });
  await assert.rejects(async () => verifySfuAttestation(value, await awaitSignature(value), secret, now), /expired|clock skew/i);
});

async function awaitSignature(value: SfuAttestationClaims) {
  return signSfuAttestation(value, secret);
}

test("rejects attestations with TTL greater than 60 seconds", async () => {
  const value = claims({ exp: now + 61 });
  await assert.rejects(async () => verifySfuAttestation(value, await signSfuAttestation(value, secret), secret, now), /TTL/i);
});

test("rejects replayed nonces through the atomic persistence contract", async () => {
  const seen = new Set<string>();
  const value = claims();
  const signature = await signSfuAttestation(value, secret);
  const handler = createSfuAttestationHandler({
    secret,
    now: () => now,
    loadSessionRoom: async () => roomId,
    attest: async (input) => {
      if (seen.has(input.nonce)) throw new Error("duplicate key value violates unique constraint");
      seen.add(input.nonce);
      return { session_id: input.session_id };
    },
  });
  const request = () => new Request("https://control.invalid/attest", {
    method: "POST",
    headers: { "content-type": "application/json", "x-degame-sfu-signature": signature },
    body: JSON.stringify(value),
  });
  assert.equal((await handler(request())).status, 200);
  assert.equal((await handler(request())).status, 409);
});

test("rejects a signed claim bound to the wrong room", async () => {
  const value = claims({ room_id: "44444444-4444-4444-8444-444444444444" });
  await assert.rejects(async () => verifySfuAttestation(value, await signSfuAttestation(value, secret), secret, now, { sessionId, roomId }), /binding mismatch/i);
});

test("rejects a signed claim bound to the wrong session", async () => {
  const value = claims({ session_id: "55555555-5555-4555-8555-555555555555" });
  await assert.rejects(async () => verifySfuAttestation(value, await signSfuAttestation(value, secret), secret, now, { sessionId, roomId }), /binding mismatch/i);
});

test("rejects invalid HMAC signatures", async () => {
  const value = claims();
  const signature = await signSfuAttestation(value, secret);
  await assert.rejects(() => verifySfuAttestation(value, (signature[0] === "A" ? "B" : "A") + signature.slice(1), secret, now), /signature/i);
});

test("rejects malformed claims and out-of-bounds future clock skew", async () => {
  const value = claims({ iat: now + 11 });
  await assert.rejects(async () => verifySfuAttestation(value, await signSfuAttestation(value, secret), secret, now), /clock skew/i);
  const futureExpiry = claims({ iat: now + 10, exp: now + 70 });
  await assert.rejects(async () => verifySfuAttestation(futureExpiry, await signSfuAttestation(futureExpiry, secret), secret, now), /TTL/i);
  await assert.rejects(async () => verifySfuAttestation({ ...claims(), unexpected: true }, await signSfuAttestation(claims(), secret), secret, now), /Malformed/i);
});

test("HTTP contract denies browser/service-role-less requests with 401 or 403", async () => {
  let rpcCalls = 0;
  const handler = createSfuAttestationHandler({
    secret,
    now: () => now,
    loadSessionRoom: async () => roomId,
    attest: async () => { rpcCalls += 1; return { ok: true }; },
  });
  const noSignature = await handler(new Request("https://control.invalid/attest", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(claims()),
  }));
  assert.equal(noSignature.status, 401);
  const invalidSignature = await handler(new Request("https://control.invalid/attest", {
    method: "POST",
    headers: { "content-type": "application/json", "x-degame-sfu-signature": "invalid" },
    body: JSON.stringify(claims()),
  }));
  assert.equal(invalidSignature.status, 403);
  assert.equal(rpcCalls, 0);
});
