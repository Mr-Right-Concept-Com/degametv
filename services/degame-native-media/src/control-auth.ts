import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export interface ControlSignature {
  timestamp: string;
  nonce: string;
  signature: string;
}

export function signControlRequest(
  body: string,
  secret: string,
  timestamp = Math.floor(Date.now() / 1000).toString(),
  nonce = randomUUID(),
  method = "POST",
  path = "/",
): ControlSignature {
  if (secret.length < 32) throw new Error("DEGAME_MEDIA_CONTROL_SECRET must be at least 32 characters.");
  const signature = createHmac("sha256", secret)
    .update(timestamp + "." + nonce + "." + method.toUpperCase() + "." + path + "." + body)
    .digest("base64url");
  return { timestamp, nonce, signature };
}

export class ControlRequestVerifier {
  private readonly seen = new Map<string, number>();

  constructor(
    private readonly secret: string,
    private readonly nowSeconds: () => number = () => Math.floor(Date.now() / 1000),
  ) {
    if (secret.length < 32) throw new Error("DEGAME_MEDIA_CONTROL_SECRET must be at least 32 characters.");
  }

  verify(
    body: string,
    headers: Record<string, string | undefined>,
    method = "POST",
    path = "/",
  ): boolean {
    const timestamp = headers["x-degame-timestamp"];
    const nonce = headers["x-degame-nonce"];
    const signature = headers["x-degame-signature"];
    if (!timestamp || !nonce || !signature || !/^\d{10}$/.test(timestamp) || !/^[A-Za-z0-9-]{16,128}$/.test(nonce)) {
      return false;
    }
    const now = this.nowSeconds();
    const issuedAt = Number(timestamp);
    if (!Number.isSafeInteger(issuedAt) || Math.abs(now - issuedAt) > 30) return false;
    for (const [key, expiresAt] of this.seen) if (expiresAt <= now) this.seen.delete(key);
    if (this.seen.has(nonce) || this.seen.size >= 50_000) return false;

    const expected = createHmac("sha256", this.secret)
      .update(timestamp + "." + nonce + "." + method.toUpperCase() + "." + path + "." + body)
      .digest();
    let supplied: Buffer;
    try {
      supplied = Buffer.from(signature, "base64url");
    } catch {
      return false;
    }
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return false;
    this.seen.set(nonce, now + 60);
    return true;
  }
}
