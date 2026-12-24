export async function emailSuppressionHash(email: string, secret: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || secret.length < 32) {
    throw new Error("email_suppression_hash_input_invalid");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(normalized)));
  return Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
}
