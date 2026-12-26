import { buildAuthEmail, stableAuthEmailIdempotencyKey } from "./auth-email-template.ts";

Deno.test("Auth email preserves the allowlisted return destination and adds OTP data", () => {
  const result = buildAuthEmail({
    token: "123456",
    tokenHash: "opaque-hash",
    action: "signup",
    redirectTo: "https://degame.tv/auth?next=%2Fstart",
    brand: "degame",
  });
  const encodedHref = result.html.match(/href="([^"]+)"/)?.[1];
  if (!encodedHref) throw new Error("verification link missing");
  const target = new URL(encodedHref.replace(/&amp;/g, "&"));
  if (target.origin !== "https://degame.tv" || target.pathname !== "/auth") throw new Error("unexpected callback destination");
  if (target.searchParams.get("next") !== "/start") throw new Error("return destination was not preserved");
  if (target.searchParams.get("token_hash") !== "opaque-hash" || target.searchParams.get("type") !== "signup") throw new Error("OTP callback parameters missing");
  if (!result.text.includes("123456")) throw new Error("one-time code missing from text alternative");
});

Deno.test("Auth email escapes untrusted brand and one-time code in HTML", () => {
  const result = buildAuthEmail({
    token: "<script>alert(1)</script>",
    tokenHash: "opaque",
    action: "recovery",
    redirectTo: "https://degame.tv/reset-password",
    brand: "<img src=x onerror=alert(1)>",
  });
  if (result.html.includes("<script>") || result.html.includes("<img src=x")) throw new Error("untrusted values were not escaped");
  if (!result.html.includes("&lt;script&gt;") || !result.html.includes("&lt;img")) throw new Error("escaped values are missing");
});

Deno.test("Auth email rejects insecure external redirect destinations", () => {
  let rejected = false;
  try {
    buildAuthEmail({
      token: "",
      tokenHash: "opaque",
      action: "signup",
      redirectTo: "http://example.com/auth",
      brand: "degame",
    });
  } catch { rejected = true; }
  if (!rejected) throw new Error("insecure redirect should be rejected");
});

Deno.test("Auth email idempotency key is stable and token-specific", async () => {
  const first = await stableAuthEmailIdempotencyKey("00000000-0000-4000-8000-000000000000", "signup", "hash-a");
  const again = await stableAuthEmailIdempotencyKey("00000000-0000-4000-8000-000000000000", "signup", "hash-a");
  const different = await stableAuthEmailIdempotencyKey("00000000-0000-4000-8000-000000000000", "signup", "hash-b");
  if (first !== again || first === different) throw new Error("idempotency key contract failed");
});
