import { Webhook } from "npm:standardwebhooks@1.0.0";
import { z } from "npm:zod@3";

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

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character] ?? character));

const copy: Record<string, { subject: string; heading: string; message: string; action: string }> = {
  signup: { subject: "Confirm your email address", heading: "Welcome", message: "Confirm your email address to finish creating your account.", action: "Confirm email" },
  invite: { subject: "You have been invited", heading: "Your invitation is ready", message: "Accept this invitation to continue to your account.", action: "Accept invitation" },
  magiclink: { subject: "Your sign-in link", heading: "Sign in securely", message: "Use this one-time link to sign in to your account.", action: "Sign in" },
  recovery: { subject: "Reset your password", heading: "Password reset", message: "Use this secure link to choose a new password. If you did not request this, you can ignore this email.", action: "Reset password" },
  email_change: { subject: "Confirm your email change", heading: "Confirm email change", message: "Confirm this change to your account email address.", action: "Confirm email change" },
  email: { subject: "Confirm your email address", heading: "Confirm your email", message: "Use this secure link to confirm your email address.", action: "Confirm email" },
  reauthentication: { subject: "Confirm it's you", heading: "Security confirmation", message: "Use this one-time link to confirm it's you.", action: "Confirm" },
};

function buildAuthEmail(input: {
  email: string;
  token: string;
  tokenHash: string;
  action: keyof typeof copy;
  redirectTo: string;
  brand: string;
}) {
  const target = new URL(input.redirectTo);
  if (target.protocol !== "https:" && target.hostname !== "localhost" && target.hostname !== "127.0.0.1") {
    throw new Error("auth_email_redirect_must_use_https");
  }
  if (target.username || target.password) throw new Error("auth_email_redirect_invalid");
  target.searchParams.set("token_hash", input.tokenHash);
  target.searchParams.set("type", input.action);
  const content = copy[input.action];
  const brand = escapeHtml(input.brand);
  const url = escapeHtml(target.toString());
  const heading = escapeHtml(content.heading);
  const message = escapeHtml(content.message);
  const action = escapeHtml(content.action);
  const token = escapeHtml(input.token);
  const html = `<!doctype html><html><body style="margin:0;background:#f5f6f8;font-family:Arial,sans-serif;color:#171923"><main style="max-width:560px;margin:40px auto;padding:32px;background:#fff;border-radius:16px"><p style="font-weight:700;letter-spacing:.04em">${brand}</p><h1>${heading}</h1><p>${message}</p><p style="margin:28px 0"><a href="${url}" style="display:inline-block;padding:14px 22px;background:#171923;color:#fff;text-decoration:none;border-radius:8px">${action}</a></p>${token ? `<p>Or use this one-time code: <strong>${token}</strong></p>` : ""}<p style="font-size:12px;color:#626777">If you did not request this message, you can safely ignore it.</p></main></body></html>`;
  const text = `${content.heading}\n\n${content.message}\n\n${content.action}: ${target.toString()}${input.token ? `\n\nOne-time code: ${input.token}` : ""}\n\nIf you did not request this message, you can safely ignore it.`;
  return { subject: content.subject, html, text };
}

async function stableIdempotencyKey(userId: string, action: string, tokenHash: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tokenHash));
  const digest = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
  return `auth-${userId}-${action}-${digest.slice(0, 32)}`;
}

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
      email: user.email,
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
        idempotencyKey: await stableIdempotencyKey(user.id, data.email_action_type, data.token_hash),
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
