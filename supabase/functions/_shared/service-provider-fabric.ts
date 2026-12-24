/** DeGame-wide provider control/runtime contract.
 *
 * Domain capabilities keep their own typed wire adapters and business rules.
 * This shared layer owns provider eligibility, deterministic fallback ordering,
 * mode/region/currency routing, and the adapter registration contract.
 * Credentials are runtime-only server values and must never enter public DTOs.
 */
export const SERVICE_PROVIDER_CAPABILITIES = [
  "payments","identity","bank_verification","video_delivery","email","live_streaming","live_destinations","live_relay",
  "fx_rates","storage","cdn","drm","sms","push","geolocation","analytics",
  "ai_text","ai_moderation","ai_embeddings","dns_resolution","domain_ssl","media_storage","media_scanner","media_transcoder",
] as const;

export type ServiceProviderCapability = typeof SERVICE_PROVIDER_CAPABILITIES[number];
export type ServiceProviderMode = "test" | "live";
export type ServiceProviderHealth = "unknown" | "healthy" | "unhealthy";
export type ProviderLifecycleState = "ENABLED" | "DRAINING" | "DISABLED";

/** Legacy rows without lifecycle_state retain the meaning of enabled. */
export function effectiveProviderState(
  lifecycleState: ProviderLifecycleState | null | undefined,
  legacyEnabled: boolean,
): ProviderLifecycleState {
  if (lifecycleState === null || lifecycleState === undefined) {
    return legacyEnabled ? "ENABLED" : "DISABLED";
  }
  if (lifecycleState === "ENABLED") {
    // The legacy enabled flag remains a fail-closed veto during lifecycle
    // column rollout; inconsistent rows must never receive new operations.
    return legacyEnabled ? "ENABLED" : "DISABLED";
  }
  if (lifecycleState === "DRAINING" || lifecycleState === "DISABLED") {
    return lifecycleState;
  }
  return "DISABLED";
}

/** Only ENABLED providers may receive newly-created work. */
export function acceptsNewProviderOperations(
  lifecycleState: ProviderLifecycleState | null | undefined,
  legacyEnabled: boolean,
): boolean {
  return effectiveProviderState(lifecycleState, legacyEnabled) === "ENABLED";
}

export type ServiceProviderRuntimeConfig = {
  id: string;
  capability: ServiceProviderCapability;
  provider_key: string;
  enabled: boolean;
  /** Optional until the database lifecycle column is introduced. */
  lifecycle_state?: ProviderLifecycleState | null;
  is_live: boolean;
  priority: number;
  health_status: ServiceProviderHealth;
  base_url: string | null;
  endpoints: Record<string, unknown>;
  settings: Record<string, unknown>;
  credential: string;
  webhook_secret?: string | null;
};

export type ServiceProviderRouteInput = {
  capability: ServiceProviderCapability;
  mode: ServiceProviderMode;
  region?: string | null;
  currency?: string | null;
  requireHealth?: boolean;
};

export interface ServiceCapabilityAdapter<Request, Response> {
  readonly capability: ServiceProviderCapability;
  readonly providerKey: string;
  healthCheck(config: ServiceProviderRuntimeConfig): Promise<{ok:boolean;mode:ServiceProviderMode;message:string}>;
  execute(request: Request, config: ServiceProviderRuntimeConfig): Promise<Response>;
}

export type RoutedServiceProvider<Adapter> = {
  provider: ServiceProviderRuntimeConfig;
  adapter: Adapter;
};

const stringList = (value: unknown): string[] => Array.isArray(value)
  ? value.filter((item): item is string => typeof item === "string").map(item => item.toUpperCase())
  : [];

function supportsOptionalDimension(settings: Record<string, unknown>, key: string, requested: string | null | undefined): boolean {
  if (!requested) return true;
  const values = stringList(settings[key]);
  return values.length === 0 || values.includes(requested.toUpperCase());
}

/** Stable, fail-closed candidate ordering shared by all DeGame capabilities. */
export function resolveServiceProviderCandidates(
  providers: ServiceProviderRuntimeConfig[],
  input: ServiceProviderRouteInput,
): ServiceProviderRuntimeConfig[] {
  return providers
    .filter(provider => provider.capability === input.capability)
    .filter(provider => acceptsNewProviderOperations(provider.lifecycle_state, provider.enabled) && provider.is_live === (input.mode === "live"))
    .filter(provider => provider.credential.trim().length > 0 && Boolean(provider.base_url))
    .filter(provider => input.requireHealth === false || provider.health_status === "healthy")
    .filter(provider => supportsOptionalDimension(provider.settings, "supported_regions", input.region))
    .filter(provider => supportsOptionalDimension(provider.settings, "supported_currencies", input.currency))
    .sort((a,b) =>
      Number(b.settings.is_default === true) - Number(a.settings.is_default === true)
      || a.priority - b.priority
      || a.provider_key.localeCompare(b.provider_key));
}

/** Resolve an existing binding for historical webhooks/refunds/reconciliation.
 * Deliberately ignores lifecycle state, health, mode and new-operation eligibility.
 * Callers must still authenticate the event and enforce domain-level ownership.
 */
export function findHistoricalServiceProvider(
  providers: ServiceProviderRuntimeConfig[],
  capability: ServiceProviderCapability,
  providerKey: string,
): ServiceProviderRuntimeConfig | null {
  return providers.find(provider =>
    provider.capability === capability && provider.provider_key === providerKey
  ) ?? null;
}

/** Resolve the first compatible provider with a registered capability adapter. */
export function routeServiceProvider<Request, Response>(
  providers: ServiceProviderRuntimeConfig[],
  adapters: Map<string, ServiceCapabilityAdapter<Request, Response>>,
  input: ServiceProviderRouteInput,
): RoutedServiceProvider<ServiceCapabilityAdapter<Request, Response>> | null {
  for (const provider of resolveServiceProviderCandidates(providers, input)) {
    const adapter = adapters.get(input.capability + ":" + provider.provider_key);
    if (adapter && adapter.capability === input.capability && adapter.providerKey === provider.provider_key) {
      return {provider,adapter};
    }
  }
  return null;
}

/** Public provider metadata deliberately excludes credentials, secret refs,
 * webhook secrets, private endpoint maps and internal settings.
 */
export type PublicServiceProvider = {
  capability: ServiceProviderCapability;
  provider_key: string;
  display_name: string;
  enabled: boolean;
  priority: number;
  health_status: ServiceProviderHealth;
};

export function toPublicServiceProvider(provider: ServiceProviderRuntimeConfig & {display_name?:string}): PublicServiceProvider {
  return {
    capability: provider.capability,
    provider_key: provider.provider_key,
    display_name: typeof provider.display_name === "string" ? provider.display_name : provider.provider_key,
    enabled: provider.enabled,
    priority: provider.priority,
    health_status: provider.health_status,
  };
}
