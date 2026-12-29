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

  // A stale build-time HTTP override must never block sign-up on a secure
  // public deployment. Prefer the active HTTPS origin in that case; it is the
  // origin users are already visiting and can be allow-listed in Supabase.
  let candidate = configured || current.origin;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("The configured authentication callback origin must be a valid absolute URL.");
  }

  if (parsed.protocol === "http:" && !isLocalDevelopment && current.protocol === "https:") {
    candidate = current.origin;
    parsed = current;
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


export type AuthEmailOtpType =
  | "signup"
  | "invite"
  | "magiclink"
  | "recovery"
  | "email_change"
  | "email"
  | "reauthentication";

/**
 * Read Supabase's token-hash confirmation callback without accepting
 * arbitrary OTP types or an empty token. The token is passed only to
 * supabase.auth.verifyOtp and is never persisted or logged.
 */
export function parseAuthEmailOtpCallback(
  search: string,
): { token_hash: string; type: AuthEmailOtpType } | null {
  const params = new URLSearchParams(search);
  const tokenHash = params.get("token_hash")?.trim();
  const type = params.get("type");
  const allowedTypes: readonly AuthEmailOtpType[] = [
    "signup",
    "invite",
    "magiclink",
    "recovery",
    "email_change",
    "email",
    "reauthentication",
  ];

  if (!tokenHash || tokenHash.length > 2048 || !type || !allowedTypes.includes(type as AuthEmailOtpType)) {
    return null;
  }

  return { token_hash: tokenHash, type: type as AuthEmailOtpType };
}
