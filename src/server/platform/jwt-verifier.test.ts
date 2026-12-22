import test from "node:test";
import assert from "node:assert/strict";
import { SupabaseWebCryptoJwtVerifier } from "./jwt-verifier";

const issuer = "https://dxijsbbdtwtbwdaajiyn.supabase.co/auth/v1";
const secret = "phase1-test-secret-that-is-not-production";
const now = 1_800_000_000_000;

function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function token(claims: Record<string, unknown>, overrides: Record<string, unknown> = {}) {
  const header = base64url(new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT", ...overrides })));
  const payload = base64url(new TextEncoder().encode(JSON.stringify(claims)));
  const input = new TextEncoder().encode(header + "." + payload);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, input));
  return header + "." + payload + "." + base64url(signature);
}
const validClaims = () => ({ iss: issuer, aud: "authenticated", sub: "user-123", role: "authenticated", iat: now / 1000, exp: now / 1000 + 300 });

function verifier() {
  return new SupabaseWebCryptoJwtVerifier({ issuer, audience: "authenticated", algorithm: "HS256", secret, now: () => now });
}

test("accepts a valid Supabase HS256 token and returns verified identity", async () => {
  const identity = await verifier().verifyBearerToken(await token(validClaims()));
  assert.equal(identity.subject, "user-123");
  assert.equal(identity.role, "authenticated");
  assert.equal(identity.claims.iss, issuer);
});

test("rejects an expired token", async () => {
  await assert.rejects(verifier().verifyBearerToken(await token({ ...validClaims(), exp: now / 1000 - 1 })), /expired/);
});

test("rejects a wrong issuer", async () => {
  await assert.rejects(verifier().verifyBearerToken(await token({ ...validClaims(), iss: "https://wrong.example" })), /issuer mismatch/);
});

test("rejects a wrong audience", async () => {
  await assert.rejects(verifier().verifyBearerToken(await token({ ...validClaims(), aud: "public" })), /audience mismatch/);
});

test("rejects a tampered signature", async () => {
  const signed = await token(validClaims());
  const parts = signed.split(".");
  parts[1] = base64url(new TextEncoder().encode(JSON.stringify({ ...validClaims(), sub: "attacker" })));
  await assert.rejects(verifier().verifyBearerToken(parts.join(".")), /signature/);
});

test("rejects a missing subject", async () => {
  const claims = validClaims(); delete (claims as Record<string, unknown>).sub;
  await assert.rejects(verifier().verifyBearerToken(await token(claims)), /subject/);
});

test("rejects a missing role", async () => {
  const claims = validClaims(); delete (claims as Record<string, unknown>).role;
  await assert.rejects(verifier().verifyBearerToken(await token(claims)), /role/);
});
