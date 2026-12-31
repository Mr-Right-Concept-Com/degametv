import {
  createPrivateKey,
  createPublicKey,
  randomUUID,
  sign,
  verify,
  type KeyObject,
} from "node:crypto";

export type NativeMediaRole = "publisher" | "subscriber" | "guest";

export interface NativeMediaGrantClaims {
  iss: "degame-control";
  aud: "degame-native-media";
  sub: string;
  role: NativeMediaRole;
  room_id: string;
  session_id: string;
  jti: string;
  iat: number;
  exp: number;
}

export interface NativeMediaGrantInput {
  subjectId: string;
  role: NativeMediaRole;
  roomId: string;
  sessionId: string;
  ttlSeconds: number;
}

const MAX_TTL_SECONDS = 120;
const MIN_TTL_SECONDS = 60;

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function decode<T>(value: string): T {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Malformed media token.");
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as T;
}

function asPrivateKey(value: string | Buffer | KeyObject): KeyObject {
  return typeof value === "string"
    ? createPrivateKey(value.replace(/\\n/g, "\n"))
    : Buffer.isBuffer(value)
      ? createPrivateKey(value)
      : value;
}

function asPublicKey(value: string | Buffer | KeyObject): KeyObject {
  return typeof value === "string"
    ? createPublicKey(value.replace(/\\n/g, "\n"))
    : Buffer.isBuffer(value)
      ? createPublicKey(value)
      : value;
}

function assertGrantInput(input: NativeMediaGrantInput): void {
  if (!input.subjectId || input.subjectId.length > 128) throw new Error("Invalid signaling subject.");
  if (!input.roomId || input.roomId.length > 128) throw new Error("Invalid signaling room.");
  if (!input.sessionId || input.sessionId.length > 128) throw new Error("Invalid signaling session.");
  if (!["publisher", "subscriber", "guest"].includes(input.role)) throw new Error("Invalid signaling role.");
  if (!Number.isInteger(input.ttlSeconds) || input.ttlSeconds < MIN_TTL_SECONDS || input.ttlSeconds > MAX_TTL_SECONDS) {
    throw new Error("Signaling token TTL must be between " + MIN_TTL_SECONDS + " and " + MAX_TTL_SECONDS + " seconds.");
  }
}

export function issueNativeMediaGrant(
  input: NativeMediaGrantInput,
  privateKey: string | Buffer | KeyObject,
  nowMs = Date.now(),
): { token: string; jti: string; expiresAt: string } {
  assertGrantInput(input);
  const now = Math.floor(nowMs / 1000);
  const claims: NativeMediaGrantClaims = {
    iss: "degame-control",
    aud: "degame-native-media",
    sub: input.subjectId,
    role: input.role,
    room_id: input.roomId,
    session_id: input.sessionId,
    jti: randomUUID(),
    iat: now,
    exp: now + input.ttlSeconds,
  };
  const header = encode({ alg: "EdDSA", typ: "JWT" });
  const payload = encode(claims);
  const signingInput = header + "." + payload;
  const signature = sign(null, Buffer.from(signingInput, "utf8"), asPrivateKey(privateKey)).toString("base64url");
  return {
    token: signingInput + "." + signature,
    jti: claims.jti,
    expiresAt: new Date(claims.exp * 1000).toISOString(),
  };
}

export function verifyNativeMediaGrant(
  token: string,
  publicKey: string | Buffer | KeyObject,
  nowMs = Date.now(),
): NativeMediaGrantClaims {
  if (typeof token !== "string" || token.length > 8192) throw new Error("Malformed media token.");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Malformed media token.");
  const [encodedHeader, encodedClaims, encodedSignature] = parts;
  const header = decode<{ alg?: string; typ?: string }>(encodedHeader);
  if (header.alg !== "EdDSA" || header.typ !== "JWT") throw new Error("Unsupported media token algorithm.");
  const signingInput = encodedHeader + "." + encodedClaims;
  const signature = Buffer.from(encodedSignature, "base64url");
  if (!verify(null, Buffer.from(signingInput, "utf8"), asPublicKey(publicKey), signature)) {
    throw new Error("Invalid media token signature.");
  }

  const claims = decode<NativeMediaGrantClaims>(encodedClaims);
  const now = Math.floor(nowMs / 1000);
  if (
    claims.iss !== "degame-control" ||
    claims.aud !== "degame-native-media" ||
    typeof claims.sub !== "string" ||
    !claims.sub.trim() ||
    claims.sub.length > 128 ||
    !["publisher", "subscriber", "guest"].includes(claims.role) ||
    typeof claims.room_id !== "string" ||
    !claims.room_id.trim() ||
    claims.room_id.length > 128 ||
    typeof claims.session_id !== "string" ||
    !claims.session_id.trim() ||
    claims.session_id.length > 128 ||
    typeof claims.jti !== "string" ||
    !claims.jti.trim() ||
    claims.jti.length > 128 ||
    !Number.isInteger(claims.iat) ||
    !Number.isInteger(claims.exp)
  ) {
    throw new Error("Invalid media token claims.");
  }
  if (claims.iat > now + 30) throw new Error("Media token issued in the future.");
  if (claims.exp <= now) throw new Error("Media token expired.");
  if (claims.exp <= claims.iat || claims.exp - claims.iat < MIN_TTL_SECONDS || claims.exp - claims.iat > MAX_TTL_SECONDS) {
    throw new Error("Media token TTL is invalid.");
  }
  return claims;
}
