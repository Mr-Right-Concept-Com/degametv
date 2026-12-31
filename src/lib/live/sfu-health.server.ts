import { z } from "zod/v4";
const Health = z.object({
  ok: z.literal(true), ready: z.literal(true), service: z.string().min(1), node_id: z.string().min(1),
  attestation: z.object({
    algorithm: z.literal("HMAC-SHA256"), endpoint_configured: z.literal(true),
    claim_contract: z.array(z.enum(["node_id", "room_id", "session_id", "iat", "exp", "nonce"]))
      .refine(keys => ["node_id", "room_id", "session_id", "iat", "exp", "nonce"].every(key => (keys as string[]).includes(key))),
    max_ttl_seconds: z.number().int().positive().max(60),
  }),
});
const MAX_HEALTH_RESPONSE_BYTES = 16 * 1024;

async function readBoundedJson(response: Response): Promise<unknown> {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && Number(declaredLength) > MAX_HEALTH_RESPONSE_BYTES) {
    throw new Error("SFU health response exceeds the size limit.");
  }
  if (!response.body) throw new Error("SFU health response body is missing.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_HEALTH_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("SFU health response exceeds the size limit.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function verifyConfiguredSfuHealth(fetcher: typeof fetch = fetch) {
  const endpoint = process.env["DEGAME_LIVE_SFU_HEALTH_URL"];
  const token = process.env["DEGAME_LIVE_SFU_HEALTH_TOKEN"];
  if (!endpoint || !token) return { verified: false as const, reason: "SFU health endpoint is not configured." };
  let url: URL;
  try { url = new URL(endpoint); } catch { return { verified: false as const, reason: "SFU health endpoint is invalid." }; }
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return { verified: false as const, reason: "SFU health endpoint must use HTTPS." };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetcher(new URL("/healthz", url.origin), { method: "GET", headers: { Authorization: "Bearer " + token }, redirect: "error", cache: "no-store", signal: controller.signal });
    if (!response.ok) return { verified: false as const, reason: "SFU health endpoint is not healthy." };
    const parsed = Health.safeParse(await readBoundedJson(response));
    if (!parsed.success) return { verified: false as const, reason: "SFU health response is not ready." };
    return { verified: true as const, health: parsed.data };
  } catch { return { verified: false as const, reason: "SFU health check could not be completed." }; }
  finally { clearTimeout(timeout); }
}
