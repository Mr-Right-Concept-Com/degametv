import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export interface SfuAttestationClaims {
  node_id: string;
  room_id: string;
  session_id: string;
  iat: number;
  exp: number;
  nonce: string;
}

export interface SignedSfuAttestation {
  claims: SfuAttestationClaims;
  signature: string;
}

const NODE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function signSfuNodeAttestation(input: {
  nodeId: string;
  roomId: string;
  sessionId: string;
  secret: string;
  nowSeconds?: number;
  nonce?: string;
}): SignedSfuAttestation {
  if (!NODE_ID.test(input.nodeId)) throw new Error("Invalid SFU node ID.");
  if (!UUID.test(input.roomId) || !UUID.test(input.sessionId)) throw new Error("Invalid SFU room/session ID.");
  if (input.secret.length < 32) throw new Error("DEGAME_SFU_ATTESTATION_SECRET must be at least 32 characters.");
  const iat = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  const claims: SfuAttestationClaims = {
    node_id: input.nodeId,
    room_id: input.roomId,
    session_id: input.sessionId,
    iat,
    exp: iat + 45,
    nonce: input.nonce ?? randomUUID(),
  };
  if (!UUID.test(claims.nonce)) throw new Error("Invalid SFU attestation nonce.");
  // Compatible with the existing shared Edge Function verifier:
  // base64url(JSON claims), then HMAC-SHA256 over that encoded payload.
  const payload = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const signature = createHmac("sha256", input.secret).update(payload).digest("base64url");
  return { claims, signature };
}

export function verifySfuNodeAttestation(
  value: SignedSfuAttestation,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (secret.length < 32) return false;
  const { claims } = value;
  if (
    !NODE_ID.test(claims.node_id) ||
    !UUID.test(claims.room_id) ||
    !UUID.test(claims.session_id) ||
    !UUID.test(claims.nonce) ||
    !Number.isInteger(claims.iat) ||
    !Number.isInteger(claims.exp) ||
    claims.exp <= nowSeconds ||
    claims.iat > nowSeconds + 30 ||
    claims.exp - claims.iat > 60
  ) return false;
  const payload = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const expected = createHmac("sha256", secret).update(payload).digest();
  let supplied: Buffer;
  try {
    supplied = Buffer.from(value.signature, "base64url");
  } catch {
    return false;
  }
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
