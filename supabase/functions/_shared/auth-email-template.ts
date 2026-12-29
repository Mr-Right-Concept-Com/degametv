export type AuthEmailActionType =
  | "signup" | "invite" | "magiclink" | "recovery"
  | "email_change" | "email" | "reauthentication";

const copy: Record<AuthEmailActionType, { subject: string; heading: string; message: string; action: string }> = {
  signup: { subject: "Confirm your email address", heading: "Welcome", message: "Confirm your email address to finish creating your account.", action: "Confirm email" },
  invite: { subject: "You have been invited", heading: "Your invitation is ready", message: "Accept this invitation to continue to your account.", action: "Accept invitation" },
  magiclink: { subject: "Your sign-in link", heading: "Sign in securely", message: "Use this one-time link to sign in to your account.", action: "Sign in" },
  recovery: { subject: "Reset your password", heading: "Password reset", message: "Use this secure link to choose a new password. If you did not request this, you can ignore this email.", action: "Reset password" },
  email_change: { subject: "Confirm your email change", heading: "Confirm email change", message: "Confirm this change to your account email address.", action: "Confirm email change" },
  email: { subject: "Confirm your email address", heading: "Confirm your email", message: "Use this secure link to confirm your email address.", action: "Confirm email" },
  reauthentication: { subject: "Confirm it's you", heading: "Security confirmation", message: "Use this one-time link to confirm it's you.", action: "Confirm" },
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character] ?? character));

export function buildAuthEmail(input: {
  token: string;
  tokenHash: string;
  action: AuthEmailActionType;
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
  const html = `<!doctype html><html><body style="margin:0;background:#080808;font-family:Poppins,Arial,sans-serif;color:#FFFFFF"><main style="max-width:560px;margin:40px auto;padding:32px;background:#171717;border-radius:16px"><p style="font-weight:700;letter-spacing:.04em">${brand}</p><h1>${heading}</h1><p>${message}</p><p style="margin:28px 0"><a href="${url}" style="display:inline-block;padding:14px 22px;background:#FFB400;color:#080808;text-decoration:none;border-radius:8px;font-weight:700">${action}</a></p>${token ? `<p>Or use this one-time code: <strong>${token}</strong></p>` : ""}<p style="font-size:12px;color:#A1A1AA">If you did not request this message, you can safely ignore it.</p></main></body></html>`;
  const text = `${content.heading}\n\n${content.message}\n\n${content.action}: ${target.toString()}${input.token ? `\n\nOne-time code: ${input.token}` : ""}\n\nIf you did not request this message, you can safely ignore it.`;
  return { subject: content.subject, html, text };
}

export async function stableAuthEmailIdempotencyKey(userId: string, action: string, tokenHash: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tokenHash));
  const digest = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
  return `auth-${userId}-${action}-${digest.slice(0, 32)}`;
}
