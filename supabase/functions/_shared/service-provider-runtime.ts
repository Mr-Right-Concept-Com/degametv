import type { TypedSupabaseClient } from "./supabase.ts";
import { resolveCentralVaultSecret, type CentralVaultSecretKind } from "./central-vault.ts";
import type { ServiceProviderCapability, ServiceProviderRuntimeConfig } from "./service-provider-fabric.ts";

type ProviderBindingRow = Record<string, unknown>;
type SecretResolver = (input: { capability: string; providerKey: string; secretKind: CentralVaultSecretKind }) => Promise<string | null>;

export type LoadProviderRuntimeOptions = {
  onlyEnabled?: boolean;
  onlyHealthy?: boolean;
  includeWebhookSecret?: boolean;
  providerKey?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function resolveFromRuntimeEnvironment(input: { capability: string; providerKey: string; secretKind: CentralVaultSecretKind }): Promise<string | null> {
  const runtime = globalThis as typeof globalThis & {
    Deno?: { env?: { get(name: string): string | undefined } };
  };
  return resolveCentralVaultSecret({
    apiUrl: runtime.Deno?.env?.get("DEGAME_API_URL"),
    // The old env name is a temporary HMAC-key alias only; raw service-token headers are rejected.
    assertionKey: runtime.Deno?.env?.get("DEGAME_VAULT_RESOLVE_HMAC_KEY") ?? runtime.Deno?.env?.get("DEGAME_VAULT_SERVICE_TOKEN"),
    ...input,
  });
}

/**
 * Loads provider routing metadata from the canonical binding table and resolves
 * runtime credentials exclusively from DeGame Central Vault. No Supabase Vault
 * or secret-returning RPC is used by this adapter.
 */
export async function loadCentralVaultProviderConfigs(
  db: TypedSupabaseClient,
  capability: string,
  options: LoadProviderRuntimeOptions = {},
  resolveSecret: SecretResolver = resolveFromRuntimeEnvironment,
): Promise<ServiceProviderRuntimeConfig[]> {
  const { data, error } = await db.from("service_provider_bindings")
    .select("id,capability,provider_key,enabled,is_live,priority,health_status,base_url,endpoints,settings,is_default,supported_regions,supported_currencies,removed_at")
    .eq("capability", capability)
    .is("removed_at", null);
  if (error || !Array.isArray(data)) throw new Error("SERVICE_PROVIDER_METADATA_UNAVAILABLE");

  const bindings = (data as unknown[]).filter((value): value is ProviderBindingRow => {
    if (!isRecord(value) || typeof value.provider_key !== "string" || typeof value.is_live !== "boolean") return false;
    if (options.providerKey && value.provider_key !== options.providerKey) return false;
    if (options.onlyEnabled && value.enabled !== true) return false;
    if (options.onlyHealthy && value.health_status !== "healthy") return false;
    return true;
  });

  return Promise.all(bindings.map(async (row): Promise<ServiceProviderRuntimeConfig> => {
    const providerKey = String(row.provider_key);
    const secretKind: CentralVaultSecretKind = row.is_live === true ? "live" : "test";
    const [credential, webhookSecret] = await Promise.all([
      resolveSecret({ capability, providerKey, secretKind }),
      options.includeWebhookSecret
        ? resolveSecret({ capability: `${capability}_webhook`, providerKey, secretKind })
        : Promise.resolve(null),
    ]);

    const settings = isRecord(row.settings) ? { ...row.settings } : {};
    if (Array.isArray(row.supported_regions) && row.supported_regions.length > 0) settings.supported_regions = row.supported_regions;
    if (Array.isArray(row.supported_currencies) && row.supported_currencies.length > 0) settings.supported_currencies = row.supported_currencies;
    if (row.is_default === true) settings.is_default = true;

    return {
      id: String(row.id),
      capability: capability as ServiceProviderCapability,
      provider_key: providerKey,
      enabled: row.enabled === true,
      lifecycle_state: typeof row.lifecycle_state === "string" ? row.lifecycle_state as ServiceProviderRuntimeConfig["lifecycle_state"] : null,
      is_live: row.is_live === true,
      priority: Number.isInteger(row.priority) ? Number(row.priority) : 10_000,
      health_status: typeof row.health_status === "string" ? row.health_status as ServiceProviderRuntimeConfig["health_status"] : "unknown",
      base_url: typeof row.base_url === "string" ? row.base_url : null,
      endpoints: isRecord(row.endpoints) ? row.endpoints : {},
      settings,
      credential: credential ?? "",
      webhook_secret: webhookSecret,
    };
  }));
}

export async function loadCentralVaultProviderConfig(
  db: TypedSupabaseClient,
  capability: string,
  providerKey: string,
  options: Omit<LoadProviderRuntimeOptions, "providerKey"> = {},
  resolveSecret: SecretResolver = resolveFromRuntimeEnvironment,
): Promise<ServiceProviderRuntimeConfig | null> {
  const providers = await loadCentralVaultProviderConfigs(db, capability, { ...options, providerKey }, resolveSecret);
  return providers[0] ?? null;
}
