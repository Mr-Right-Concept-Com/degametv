/**
 * Resolve the public web origin used by Supabase email callbacks.
 *
 * Production/preview deployments must inject VITE_AUTH_CALLBACK_ORIGIN with
 * the externally reachable DeGame web origin. Never infer an email callback
 * from a deployment hostname: preview deployments may be access-protected.
 * Local development may use its own origin.
 */
export function resolveAuthCallbackOrigin(
  configuredOrigin: string | undefined,
  currentOrigin: string,
): string {
  const configured = configuredOrigin?.trim();
  const current = new URL(currentOrigin);

  const isLocalDevelopment =
    current.hostname === "localhost" ||
    current.hostname.endsWith(".localhost") ||
    current.hostname === "127.0.0.1" ||
    current.hostname === "[::1]";

  const candidate = configured || (isLocalDevelopment ? current.origin : "");

  if (!candidate) {
    throw new Error(
      "Email verification is not configured for this deployment. Set VITE_AUTH_CALLBACK_ORIGIN to the public DeGame web origin.",
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("VITE_AUTH_CALLBACK_ORIGIN must be a valid absolute URL.");
  }

  if (
    !["https:", "http:"].includes(parsed.protocol) ||
    parsed.username.length > 0 ||
    parsed.password.length > 0 ||
    parsed.pathname !== "/" ||
    parsed.search.length > 0 ||
    parsed.hash.length > 0
  ) {
    throw new Error(
      "VITE_AUTH_CALLBACK_ORIGIN must contain only the public application origin.",
    );
  }

  if (parsed.protocol !== "https:" && !isLocalDevelopment) {
    throw new Error("The public authentication callback origin must use HTTPS.");
  }

  return parsed.origin;
}

export function buildAuthCallbackUrl(
  path: "/auth" | "/reset-password",
  next: string,
  configuredOrigin: string | undefined,
  currentOrigin: string,
): string {
  const origin = resolveAuthCallbackOrigin(configuredOrigin, currentOrigin);
  const url = new URL(path, origin);
  url.searchParams.set("next", next);
  return url.toString();
}
