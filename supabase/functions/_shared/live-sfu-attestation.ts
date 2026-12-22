export type SfuAttestationClaims = {
  node_id: string;
  room_id: string;
  session_id: string;
  iat: number;
  exp: number;
  nonce: string;
};

export type AttestationDependencies = {
  secret: string;
  loadSessionRoom: (sessionId: string) => Promise<string | null>;
  attest: (claims: SfuAttestationClaims) => Promise<unknown>;
  now?: () => number;
};

const encoder = new TextEncoder();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NODE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/;

function decodeBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Malformed signature");
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encodeBase64Url(value: Uint8Array): string {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function timingSafeEqual(left: Uint8Array, right: Uint8Array): boolean {
  const length = Math.max(left.length, right.length);
  let difference = left.length ^ right.length;
  for (let index = 0; index < length; index += 1) {
    difference |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return difference === 0;
}

export async function signSfuAttestation(
  claims: SfuAttestationClaims,
  secret: string,
): Promise<string> {
  if (secret.length < 32) throw new Error("DEGAME_SFU_ATTESTATION_SECRET must be at least 32 characters.");
  const payload = encodeBase64Url(encoder.encode(JSON.stringify(claims)));
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
  return encodeBase64Url(signature);
}

export async function verifySfuAttestation(
  claims: unknown,
  signature: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  expected?: { sessionId: string; roomId: string },
): Promise<SfuAttestationClaims> {
  if (secret.length < 32) throw new Error("Attestation verifier is not configured.");
  if (!claims || typeof claims !== "object" || Array.isArray(claims)) throw new Error("Malformed claims.");
  const value = claims as Record<string, unknown>;
  const keys = Object.keys(value).sort().join(",");
  if (keys !== "exp,iat,node_id,nonce,room_id,session_id") throw new Error("Malformed claims.");
  if (
    typeof value.node_id !== "string" || !NODE_ID.test(value.node_id) ||
    typeof value.room_id !== "string" || !UUID.test(value.room_id) ||
    typeof value.session_id !== "string" || !UUID.test(value.session_id) ||
    typeof value.nonce !== "string" || !UUID.test(value.nonce) ||
    !Number.isSafeInteger(value.iat) || !Number.isSafeInteger(value.exp)
  ) throw new Error("Malformed claims.");
  const iat = value.iat as number;
  const exp = value.exp as number;
  if (iat > nowSeconds + 10 || iat < nowSeconds - 60) throw new Error("Attestation issued outside allowed clock skew.");
  if (exp <= nowSeconds) throw new Error("Attestation expired.");
  if (exp <= iat || exp - iat > 60 || exp > nowSeconds + 60) throw new Error("Attestation TTL must be between 1 and 60 seconds.");
  if (expected && (value.session_id !== expected.sessionId || value.room_id !== expected.roomId)) {
    throw new Error("Attestation room/session binding mismatch.");
  }
  const expectedSignature = await signSfuAttestation(value as unknown as SfuAttestationClaims, secret);
  let supplied: Uint8Array;
  let calculated: Uint8Array;
  try {
    supplied = decodeBase64Url(signature);
    calculated = decodeBase64Url(expectedSignature);
  } catch {
    throw new Error("Invalid attestation signature.");
  }
  if (!timingSafeEqual(supplied, calculated)) throw new Error("Invalid attestation signature.");
  return value as unknown as SfuAttestationClaims;
}

/** The RPC's unique nonce insert is the atomic replay guard; it must run only after signature and binding checks. */
export function createSfuAttestationHandler(dependencies: AttestationDependencies) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    const signature = request.headers.get("x-degame-sfu-signature") ?? "";
    if (!signature) return Response.json({ error: "Attestation authentication required" }, { status: 401 });
    const claims = await request.json().catch(() => null);
    try {
      const sessionId = claims && typeof claims === "object" ? (claims as Record<string, unknown>).session_id : undefined;
      if (typeof sessionId !== "string" || !UUID.test(sessionId)) throw new Error("Malformed claims.");
      const now = (dependencies.now ?? (() => Date.now() / 1000))();
      const verified = await verifySfuAttestation(claims, signature, dependencies.secret, now);
      const roomId = await dependencies.loadSessionRoom(sessionId);
      if (!roomId) return Response.json({ error: "Session not found" }, { status: 404 });
      if (verified.session_id !== sessionId || verified.room_id !== roomId) {
        throw new Error("Attestation room/session binding mismatch.");
      }
      const result = await dependencies.attest(verified);
      return Response.json({ ok: true, result }, { status: 200 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Attestation rejected.";
      const status = /replay|duplicate|unique/i.test(message) ? 409 : 403;
      return Response.json({ error: status === 409 ? "Attestation replay rejected" : "Attestation rejected" }, { status });
    }
  };
}
