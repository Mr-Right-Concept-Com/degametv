import type { LiveParticipantRole, SignalingTokenPort } from "./ports";

const encoder = new TextEncoder();
const base64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

/** Server-only HS256 adapter. Raw signing material is never returned or persisted. */
export function createHmacSignalingTokenPort(secret: string): SignalingTokenPort {
  if (secret.length < 32) throw new Error("DeGame Live signaling secret must contain at least 32 characters.");
  return {
    async issue(input) {
      if (!Number.isInteger(input.ttlSeconds) || input.ttlSeconds < 60 || input.ttlSeconds > 120) {
        throw new Error("Signaling token TTL must be between 60 and 120 seconds.");
      }
      const now = Math.floor(Date.now() / 1000);
      const jti = crypto.randomUUID();
      const expiresAt = new Date((now + input.ttlSeconds) * 1000).toISOString();
      const header = base64Url(encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
      const payload = base64Url(encoder.encode(JSON.stringify({
        iss: "degame-live-control",
        sub: input.subjectId,
        role: input.role satisfies LiveParticipantRole,
        room_id: input.roomId,
        session_id: input.sessionId,
        iat: now,
        exp: now + input.ttlSeconds,
        jti,
      })));
      const signingInput = header + "." + payload;
      const key = await crypto.subtle.importKey(
        "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
      );
      const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(signingInput)));
      return { token: signingInput + "." + base64Url(signature), jti, expiresAt };
    },
  };
}
