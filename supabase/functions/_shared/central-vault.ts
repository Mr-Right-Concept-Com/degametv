export type CentralVaultSecretKind = "test" | "live";
type VaultAction = "resolve" | "save" | "revoke";
type VaultCapability = "live_destination_oauth" | "live_destination_relay" | "live_destination_session";
type VaultRequest = {
  apiUrl: string | null | undefined;
  assertionKey: string | null | undefined;
  capability: string;
  providerKey: string;
  secretKind?: CentralVaultSecretKind;
  actorId?: string;
  secret?: string;
  fetcher?: (input: URL, init: RequestInit) => Promise<Response>;
};

export class CentralVaultResolveError extends Error {
  constructor(readonly code: string, readonly status?: number) {
    super(code);
    this.name = "CentralVaultResolveError";
  }
}

const encode64Url = (value: Uint8Array) =>
  btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

async function signAssertion(assertionKey: string, scope: Record<string, unknown>) {
  const encoded = encode64Url(new TextEncoder().encode(JSON.stringify(scope)));
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(assertionKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(encoded));
  return encoded + "." + encode64Url(new Uint8Array(signature));
}

function vaultEndpoint(apiUrl: string) {
  let endpoint: URL;
  try { endpoint = new URL("/api/admin/providers/vault", apiUrl); }
  catch { throw new CentralVaultResolveError("INVALID_DEGAME_API_URL"); }
  const localHost = endpoint.hostname === "localhost" || endpoint.hostname === "127.0.0.1";
  if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && localHost)) {
    throw new CentralVaultResolveError("INSECURE_DEGAME_API_URL");
  }
  return endpoint;
}

async function postVault(input: VaultRequest, action: VaultAction, body: Record<string, unknown>) {
  const apiUrl = input.apiUrl?.trim();
  const assertionKey = input.assertionKey?.trim();
  if (!apiUrl) throw new CentralVaultResolveError("MISSING_DEGAME_API_URL");
  if (!assertionKey) throw new CentralVaultResolveError("MISSING_DEGAME_VAULT_ASSERTION_KEY");
  if (!/^[a-z][a-z0-9_-]{1,63}$/.test(input.capability)) throw new CentralVaultResolveError("INVALID_VAULT_CAPABILITY");
  if (!/^[a-z][a-z0-9_-]{1,63}$/.test(input.providerKey)) throw new CentralVaultResolveError("INVALID_VAULT_PROVIDER_KEY");
  const scoped = (input.capability === "live_destination_oauth" && /^(state|connection)_[a-z0-9_-]{8,58}$/.test(input.providerKey))
    || (input.capability === "live_destination_relay" && /^relay_[a-z0-9_-]{8,58}$/.test(input.providerKey))
    || (input.capability === "live_destination_session" && /^target_[a-z0-9_-]{8,58}$/.test(input.providerKey));
  const actorValid = typeof input.actorId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.actorId);
  if (action === "resolve") {
    if (input.secretKind !== "live" && input.secretKind !== "test") throw new CentralVaultResolveError("INVALID_VAULT_SECRET_KIND");
    if (scoped && (!actorValid || input.secretKind !== "live")) throw new CentralVaultResolveError("INVALID_VAULT_ACTOR");
    if (!scoped && input.actorId !== undefined) throw new CentralVaultResolveError("INVALID_VAULT_ACTOR");
  } else {
    if (!scoped) throw new CentralVaultResolveError("INVALID_VAULT_PROVIDER_KEY");
    if (!actorValid) throw new CentralVaultResolveError("INVALID_VAULT_ACTOR");
    if (action === "save" && (typeof input.secret !== "string" || !input.secret.length || input.secret.length > 65536)) {
      throw new CentralVaultResolveError("INVALID_VAULT_SECRET");
    }
  }

  const rawBody = JSON.stringify(body);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawBody));
  const iat = Math.floor(Date.now() / 1000);
  const scope = {
    aud: "degame-vault-resolve", action, capability: input.capability, providerKey: input.providerKey,
    secretKind: action === "resolve" ? input.secretKind : "live", ...(input.actorId ? { actorId: input.actorId } : {}),
    requestHash: encode64Url(new Uint8Array(digest)), iat, exp: iat + 30,
  };
  const assertion = await signAssertion(assertionKey, scope);
  const endpoint = vaultEndpoint(apiUrl);
  const fetcher = input.fetcher ?? fetch;
  let response: Response;
  try {
    response = await fetcher(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-degame-vault-assertion": assertion },
      body: rawBody,
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new CentralVaultResolveError("CENTRAL_VAULT_UNREACHABLE");
  }
  if (!response.ok) throw new CentralVaultResolveError("CENTRAL_VAULT_" + action.toUpperCase() + "_FAILED", response.status);
  const result = await response.json().catch(() => null);
  if (!result || typeof result !== "object") throw new CentralVaultResolveError("CENTRAL_VAULT_INVALID_RESPONSE");
  return result as Record<string, unknown>;
}

export type CentralVaultResolveInput = Omit<VaultRequest, "secret" | "secretKind"> & { secretKind: CentralVaultSecretKind };

/** Resolves a credential through DeGame Central Vault using a short-lived, body-bound HMAC assertion. */
export async function resolveCentralVaultSecret(input: CentralVaultResolveInput): Promise<string | null> {
  const result = await postVault(input, "resolve", {
    action: "resolve", capability: input.capability, providerKey: input.providerKey, secretKind: input.secretKind,
  });
  return typeof result.secret === "string" && result.secret.trim() ? result.secret : null;
}

export type CentralVaultMutationInput = {
  apiUrl: string | null | undefined;
  assertionKey: string | null | undefined;
  actorId: string;
  capability: VaultCapability;
  providerKey: string;
  secret?: string;
  fetcher?: (input: URL, init: RequestInit) => Promise<Response>;
};

/** Stores a user-scoped live-destination secret in DeGame Central Vault; never in PostgreSQL. */
export async function saveCentralVaultSecret(input: CentralVaultMutationInput) {
  const result = await postVault(input, "save", {
    action: "save", capability: input.capability, providerKey: input.providerKey, secretKind: "live", secret: input.secret,
  });
  if (typeof result.version !== "number") throw new CentralVaultResolveError("CENTRAL_VAULT_INVALID_RESPONSE");
  return { version: result.version };
}

/** Revokes a user-scoped live-destination secret in DeGame Central Vault. */
export async function revokeCentralVaultSecret(input: Omit<CentralVaultMutationInput, "secret">) {
  const result = await postVault(input, "revoke", {
    action: "revoke", capability: input.capability, providerKey: input.providerKey, secretKind: "live",
  });
  if (result.revoked !== true) throw new CentralVaultResolveError("CENTRAL_VAULT_INVALID_RESPONSE");
  return { revoked: true as const };
}
