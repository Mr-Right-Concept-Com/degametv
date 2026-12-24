/**
 * Resolve the public web origin used by Supabase email callbacks.
 *
 * The active application origin is the default, so a domain change does not
 * require a frontend rebuild. An explicit configured origin remains available
 * for deployments that intentionally send callbacks to a separate canonical
 * application host; Supabase Auth must still allow the chosen redirect origin.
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

  const candidate = configured || current.origin;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("The configured authentication callback origin must be a valid absolute URL.");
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
      "The configured authentication callback must contain only the public application origin.",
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
