/**
 * Provider-neutral OAuth 2.0 authorization-code + PKCE primitives for live
 * distribution destinations. Provider-specific URLs, scopes and field maps
 * are administrator configuration; client secrets and tokens stay server-side.
 */
export type OAuthProviderConfig = {
  authorization_url: string;
  token_url: string;
  revoke_url?: string;
  client_id: string;
  redirect_uri: string;
  scopes: string[];
  token_auth_method: "client_secret_post" | "client_secret_basic" | "none";
  revoke_auth_method?: "client_secret_post" | "client_secret_basic" | "none";
};
export type OAuthTokenSet = {
  access_token: string;
  token_type: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string | string[];
  id_token?: string;
};
const safeHttpsUrl = (raw: string): URL => {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error("OAUTH_ENDPOINT_INVALID"); }
  if (url.protocol !== "https:" || url.username || url.password || url.hash) throw new Error("OAUTH_ENDPOINT_INVALID");
  return url;
};
const base64Url = (bytes: Uint8Array) => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
};
export function createOAuthVerifier(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(48));
  return base64Url(bytes);
}
export async function createOAuthChallenge(verifier: string): Promise<string> {
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) throw new Error("OAUTH_VERIFIER_INVALID");
  return base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}
export function createOAuthState(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}
export function buildOAuthAuthorizationUrl(config: OAuthProviderConfig, input: {
  state: string; codeChallenge: string; prompt?: string;
}): string {
  const url = safeHttpsUrl(config.authorization_url);
  const redirect = safeHttpsUrl(config.redirect_uri);
  safeHttpsUrl(config.token_url);
  if (!config.client_id.trim() || !Array.isArray(config.scopes) || config.scopes.some(scope => typeof scope !== "string" || !scope.trim())) throw new Error("OAUTH_CONFIG_INVALID");
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(input.state) || !/^[A-Za-z0-9_-]{43,128}$/.test(input.codeChallenge)) throw new Error("OAUTH_REQUEST_INVALID");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.client_id);
  url.searchParams.set("redirect_uri", redirect.toString());
  url.searchParams.set("scope", config.scopes.join(" "));
  url.searchParams.set("state", input.state);
  url.searchParams.set("code_challenge", input.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  if (input.prompt) url.searchParams.set("prompt", input.prompt);
  return url.toString();
}
function parseTokenSet(value: unknown): OAuthTokenSet {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("OAUTH_TOKEN_RESPONSE_INVALID");
  const row = value as Record<string, unknown>;
  if (typeof row.access_token !== "string" || !row.access_token.trim() || typeof row.token_type !== "string" || !row.token_type.trim()) throw new Error("OAUTH_TOKEN_RESPONSE_INVALID");
  if (row.expires_in !== undefined && (typeof row.expires_in !== "number" || !Number.isFinite(row.expires_in) || row.expires_in <= 0)) throw new Error("OAUTH_TOKEN_RESPONSE_INVALID");
  if (row.refresh_token !== undefined && typeof row.refresh_token !== "string") throw new Error("OAUTH_TOKEN_RESPONSE_INVALID");
  if (row.scope !== undefined && typeof row.scope !== "string" && !(Array.isArray(row.scope) && row.scope.every(item => typeof item === "string"))) throw new Error("OAUTH_TOKEN_RESPONSE_INVALID");
  if (row.id_token !== undefined && typeof row.id_token !== "string") throw new Error("OAUTH_TOKEN_RESPONSE_INVALID");
  return {
    access_token: row.access_token, token_type: row.token_type,
    ...(typeof row.expires_in === "number" ? { expires_in: row.expires_in } : {}),
    ...(typeof row.refresh_token === "string" ? { refresh_token: row.refresh_token } : {}),
    ...(typeof row.scope === "string" || Array.isArray(row.scope) ? { scope: row.scope as string | string[] } : {}),
    ...(typeof row.id_token === "string" ? { id_token: row.id_token } : {}),
  };
}
async function oauthPost(config: OAuthProviderConfig, body: URLSearchParams, clientSecret: string | undefined, fetcher: typeof fetch): Promise<OAuthTokenSet> {
  const endpoint = safeHttpsUrl(config.token_url);
  const headers: Record<string,string> = { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" };
  if (config.token_auth_method === "client_secret_basic") {
    if (!clientSecret?.trim()) throw new Error("OAUTH_CLIENT_SECRET_REQUIRED");
    // RFC 6749 §2.3.1: form-encode each credential before joining with a colon.
    const formEncode = (value: string) => new URLSearchParams([["credential", value]]).toString().slice("credential=".length);
    headers.Authorization = "Basic " + btoa(formEncode(config.client_id) + ":" + formEncode(clientSecret));
  } else {
    body.set("client_id", config.client_id);
    if (config.token_auth_method === "client_secret_post") {
      if (!clientSecret?.trim()) throw new Error("OAUTH_CLIENT_SECRET_REQUIRED");
      body.set("client_secret", clientSecret);
    }
  }
  const response = await fetcher(endpoint.toString(), { method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(12000) }).catch(() => null);
  if (!response) throw new Error("OAUTH_PROVIDER_UNAVAILABLE");
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error("OAUTH_TOKEN_EXCHANGE_FAILED");
  return parseTokenSet(payload);
}
export async function exchangeOAuthCode(config: OAuthProviderConfig, input: {
  code: string; verifier: string; clientSecret?: string;
}, fetcher: typeof fetch = fetch): Promise<OAuthTokenSet> {
  if (!input.code.trim() || (config.token_auth_method !== "none" && !input.clientSecret?.trim())) throw new Error("OAUTH_REQUEST_INVALID");
  await createOAuthChallenge(input.verifier);
  const body = new URLSearchParams({
    grant_type: "authorization_code", code: input.code, redirect_uri: safeHttpsUrl(config.redirect_uri).toString(),
    code_verifier: input.verifier,
  });
  return oauthPost(config, body, input.clientSecret, fetcher);
}
export async function refreshOAuthToken(config: OAuthProviderConfig, input: {
  refreshToken: string; clientSecret?: string;
}, fetcher: typeof fetch = fetch): Promise<OAuthTokenSet> {
  if (!input.refreshToken.trim() || (config.token_auth_method !== "none" && !input.clientSecret?.trim())) throw new Error("OAUTH_REQUEST_INVALID");
  return oauthPost(config, new URLSearchParams({ grant_type: "refresh_token", refresh_token: input.refreshToken }), input.clientSecret, fetcher);
}
export async function revokeOAuthToken(config: OAuthProviderConfig, input: {
  token: string; clientSecret?: string;
}, fetcher: typeof fetch = fetch): Promise<void> {
  if (!config.revoke_url) throw new Error("OAUTH_REVOCATION_NOT_CONFIGURED");
  const endpoint = safeHttpsUrl(config.revoke_url);
  const method = config.revoke_auth_method ?? config.token_auth_method;
  if (!input.token.trim() || (method !== "none" && !input.clientSecret?.trim())) throw new Error("OAUTH_REQUEST_INVALID");
  const body = new URLSearchParams({ token: input.token, client_id: config.client_id });
  const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" };
  if (method === "client_secret_post") body.set("client_secret", input.clientSecret!);
  if (method === "client_secret_basic") {
    const formEncode = (value: string) => new URLSearchParams([["credential", value]]).toString().slice("credential=".length);
    headers.Authorization = "Basic " + btoa(formEncode(config.client_id) + ":" + formEncode(input.clientSecret!));
  }
  const response = await fetcher(endpoint.toString(), {
    method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(12000),
  }).catch(() => null);
  if (!response || !response.ok) throw new Error("OAUTH_REVOCATION_FAILED");
}
