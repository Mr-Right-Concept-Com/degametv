export type CentralVaultSecretKind = "test" | "live";
export type CentralVaultResolveInput = {
  apiUrl: string | null | undefined;
  serviceToken: string | null | undefined;
  capability: string;
  providerKey: string;
  secretKind: CentralVaultSecretKind;
  fetcher?: (input: URL, init: RequestInit) => Promise<Response>;
};

export class CentralVaultResolveError extends Error {
  constructor(readonly code: string, readonly status?: number) {
    super(code);
    this.name = "CentralVaultResolveError";
  }
}

/** Resolves one runtime credential from DeGame Central Vault; never falls back to database secrets. */
export async function resolveCentralVaultSecret(input: CentralVaultResolveInput): Promise<string | null> {
  const apiUrl = input.apiUrl?.trim();
  const serviceToken = input.serviceToken?.trim();
  if (!apiUrl) throw new CentralVaultResolveError("MISSING_DEGAME_API_URL");
  if (!serviceToken) throw new CentralVaultResolveError("MISSING_DEGAME_VAULT_SERVICE_TOKEN");
  if (!/^[a-z][a-z0-9_]{1,63}$/.test(input.capability)) {
    throw new CentralVaultResolveError("INVALID_VAULT_CAPABILITY");
  }
  if (!/^[a-z][a-z0-9_-]{1,63}$/.test(input.providerKey)) {
    throw new CentralVaultResolveError("INVALID_VAULT_PROVIDER_KEY");
  }

  let endpoint: URL;
  try {
    endpoint = new URL("/api/admin/providers/vault", apiUrl);
  } catch {
    throw new CentralVaultResolveError("INVALID_DEGAME_API_URL");
  }
  const localHost = endpoint.hostname === "localhost" || endpoint.hostname === "127.0.0.1";
  if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && localHost)) {
    throw new CentralVaultResolveError("INSECURE_DEGAME_API_URL");
  }

  const fetcher = input.fetcher ?? fetch;
  let response: Response;
  try {
    response = await fetcher(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-degame-vault-service-token": serviceToken,
      },
      body: JSON.stringify({
        action: "resolve",
        capability: input.capability,
        providerKey: input.providerKey,
        secretKind: input.secretKind,
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new CentralVaultResolveError("CENTRAL_VAULT_UNREACHABLE");
  }

  if (!response.ok) throw new CentralVaultResolveError("CENTRAL_VAULT_RESOLVE_FAILED", response.status);
  const payload = await response.json().catch(() => null) as { secret?: unknown } | null;
  if (!payload || typeof payload !== "object") throw new CentralVaultResolveError("CENTRAL_VAULT_INVALID_RESPONSE");
  return typeof payload.secret === "string" && payload.secret.trim() ? payload.secret : null;
}

 
export type CentralVaultMutationInput = {
  apiUrl: string | null | undefined;
  serviceToken: string | null | undefined;
  actorId: string;
  capability: "live_destination_oauth" | "live_destination_relay" | "live_destination_session";
  providerKey: string;
  secret?: string;
  fetcher?: (input: URL, init: RequestInit) => Promise<Response>;
};

async function mutateCentralVaultSecret(input: CentralVaultMutationInput, action: "service_save" | "service_delete"): Promise<{ version?: number; revoked?: boolean }> {
  const apiUrl = input.apiUrl?.trim();
  const serviceToken = input.serviceToken?.trim();
  if (!apiUrl) throw new CentralVaultResolveError("MISSING_DEGAME_API_URL");
  if (!serviceToken) throw new CentralVaultResolveError("MISSING_DEGAME_VAULT_SERVICE_TOKEN");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.actorId)) throw new CentralVaultResolveError("INVALID_VAULT_ACTOR");
  const scopedKey = (input.capability === "live_destination_oauth" && /^(state|connection)_[a-z0-9_-]{8,58}$/.test(input.providerKey))
    || (input.capability === "live_destination_relay" && /^relay_[a-z0-9_-]{8,58}$/.test(input.providerKey))
    || (input.capability === "live_destination_session" && /^target_[a-z0-9_-]{8,58}$/.test(input.providerKey));
  if (!scopedKey) throw new CentralVaultResolveError("INVALID_VAULT_PROVIDER_KEY");
  if (action === "service_save" && (typeof input.secret !== "string" || !input.secret.length || input.secret.length > 65536)) throw new CentralVaultResolveError("INVALID_VAULT_SECRET");
  let endpoint: URL;
  try { endpoint = new URL("/api/admin/providers/vault", apiUrl); }
  catch { throw new CentralVaultResolveError("INVALID_DEGAME_API_URL"); }
  const localHost = endpoint.hostname === "localhost" || endpoint.hostname === "127.0.0.1";
  if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && localHost)) throw new CentralVaultResolveError("INSECURE_DEGAME_API_URL");
  let response: Response;
  try {
    response = await (input.fetcher ?? fetch)(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-degame-vault-service-token": serviceToken },
      body: JSON.stringify({ action, capability: input.capability, providerKey: input.providerKey, secretKind: "live", actorId: input.actorId, ...(input.secret ? { secret: input.secret } : {}) }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch { throw new CentralVaultResolveError("CENTRAL_VAULT_UNREACHABLE"); }
  if (!response.ok) throw new CentralVaultResolveError("CENTRAL_VAULT_MUTATION_FAILED", response.status);
  const result = await response.json().catch(() => null) as { version?: unknown; revoked?: unknown } | null;
  if (!result || typeof result !== "object") throw new CentralVaultResolveError("CENTRAL_VAULT_INVALID_RESPONSE");
  return { ...(typeof result.version === "number" ? { version: result.version } : {}), ...(typeof result.revoked === "boolean" ? { revoked: result.revoked } : {}) };
}

/** Stores a user-scoped live-destination secret in DeGame Central Vault; never in PostgreSQL. */
export function saveCentralVaultSecret(input: CentralVaultMutationInput) {
  return mutateCentralVaultSecret(input, "service_save");
}

/** Revokes a user-scoped live-destination secret in DeGame Central Vault. */
export function revokeCentralVaultSecret(input: Omit<CentralVaultMutationInput, "secret">) {
  return mutateCentralVaultSecret(input, "service_delete");
}
