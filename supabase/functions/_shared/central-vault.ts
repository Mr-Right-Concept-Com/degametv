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
