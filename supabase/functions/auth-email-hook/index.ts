import { Webhook } from "npm:standardwebhooks@1.0.0";
import { z } from "npm:zod@3";
import { buildAuthEmail, stableAuthEmailIdempotencyKey } from "../_shared/auth-email-template.ts";

const Payload = z.object({
  user: z.object({ id: z.string().uuid(), email: z.string().trim().email().max(254) }).passthrough(),
  email_data: z.object({
    token: z.string().max(256).optional(),
    token_hash: z.string().min(1).max(512),
    redirect_to: z.string().url().optional().or(z.literal("")),
    site_url: z.string().url().optional(),
    email_action_type: z.enum(["signup", "invite", "magiclink", "recovery", "email_change", "email", "reauthentication"]),
    token_hash_new: z.string().max(512).optional(),
  }).passthrough(),
}).passthrough();

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async request => {
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  const hookSecret = Deno.env.get("DEGAME_AUTH_EMAIL_HOOK_SECRET") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!hookSecret || !supabaseUrl || !serviceRoleKey) {
    return json(503, { error: "Authentication email delivery is not configured." });
  }

  const raw = await request.text();
  let verified: unknown;
  try {
    const secret = hookSecret.replace(/^v1,whsec_/, "");
    const verifier = new Webhook(secret);
    verified = verifier.verify(raw, Object.fromEntries(request.headers.entries()));
  } catch {
    return json(401, { error: "Invalid authentication email hook signature." });
  }

  const parsed = Payload.safeParse(verified);
  if (!parsed.success) return json(400, { error: "Authentication email event is invalid." });

  const { user, email_data: data } = parsed.data;
  const redirectTo = data.redirect_to || data.site_url || Deno.env.get("DEGAME_PUBLIC_SITE_URL") || "";
  if (!redirectTo) return json(400, { error: "Authentication email redirect destination is unavailable." });

  let email: ReturnType<typeof buildAuthEmail>;
  try {
    email = buildAuthEmail({
      token: data.token ?? "",
      tokenHash: data.token_hash,
      action: data.email_action_type,
      redirectTo,
      brand: Deno.env.get("DEGAME_BRAND_NAME")?.trim() || "degame",
    });
  } catch {
    return json(400, { error: "Authentication email redirect destination is invalid." });
  }

  const dispatchUrl = new URL("/functions/v1/dispatch-email", supabaseUrl);
  const dispatchResponse = await fetch(dispatchUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages: [{
        to: user.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        idempotencyKey: await stableAuthEmailIdempotencyKey(user.id, data.email_action_type, data.token_hash),
      }],
    }),
    redirect: "manual",
    signal: AbortSignal.timeout(20_000),
  }).catch(() => null);

  if (!dispatchResponse?.ok) return json(503, { error: "Authentication email provider did not accept the message." });
  const result = await dispatchResponse.json().catch(() => null);
  if (!result || result.success !== true || result.sent !== 1) {
    return json(503, { error: "Authentication email provider did not accept the message." });
  }
  return json(200, {});
});
