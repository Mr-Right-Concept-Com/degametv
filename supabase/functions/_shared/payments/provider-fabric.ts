/** DeGame's canonical, provider-neutral payment contract.
 * Domain handlers own order/entitlement state; adapters only speak provider protocols.
 */
import { acceptsNewProviderOperations, type ProviderLifecycleState } from "../service-provider-fabric.ts";

export type PaymentMode = "test" | "live";
export type PaymentHealth = { ok: boolean; mode: "test" | "live" | "unconfigured"; message: string };
export type CanonicalPaymentOrder = {
  id: string;
  reference: string;
  amountMinor: number;
  currency: string;
  email: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
};
export type CheckoutInitialization = {
  redirectUrl: string | null;
  clientSecret: string | null;
  reference: string;
  providerMetadata: Record<string, unknown>;
};
export type NormalizedWebhook = {
  eventType: string;
  orderId: string | null;
  reference: string;
  amountMinor: number;
  currency: string;
  status: "paid" | "pending" | "failed" | "refunded" | "unknown";
  rawId: string | null;
};
export type CanonicalRefund = {
  idempotencyKey: string;
  reference: string;
  amountMinor: number;
  currency: string;
  reason: string;
  providerTransactionId?: string | null;
};
export type RefundResult = {
  accepted: boolean;
  providerRefundId: string | null;
  status: "pending" | "succeeded" | "failed";
};
export type RuntimeProviderConfig = {
  id: string;
  provider_key: string;
  enabled: boolean;
  /** Optional until the database lifecycle column is introduced. */
  lifecycle_state?: ProviderLifecycleState | null;
  is_live: boolean;
  priority: number;
  is_default: boolean;
  supported_currencies: string[];
  supported_regions: string[];
  health_status: string;
  base_url: string;
  endpoints: Record<string, unknown>;
  settings: Record<string, unknown>;
  credential: string;
  webhook_secret: string | null;
};

export interface PaymentProviderAdapter {
  readonly providerKey: string;
  initializeCheckout(order: CanonicalPaymentOrder, config: RuntimeProviderConfig): Promise<CheckoutInitialization>;
  verifyWebhook(headers: Headers, rawBody: string, config: RuntimeProviderConfig): Promise<NormalizedWebhook>;
  verifyTransaction(reference: string, config: RuntimeProviderConfig): Promise<NormalizedWebhook>;
  initiateRefund(refund: CanonicalRefund, config: RuntimeProviderConfig): Promise<RefundResult>;
  healthCheck(config: RuntimeProviderConfig | null): Promise<PaymentHealth>;
}

/** Routing is deterministic and fail-closed. Never routes to disabled, unhealthy,
 * unconfigured, wrong-mode, or currency/region-incompatible providers.
 */
export function routePaymentProvider(
  providers: RuntimeProviderConfig[],
  adapters: Map<string, PaymentProviderAdapter>,
  input: { currency: string; region: string; mode: PaymentMode },
): { provider: RuntimeProviderConfig; adapter: PaymentProviderAdapter } | null {
  const currency = input.currency.toUpperCase();
  const region = input.region.toUpperCase();
  const candidates = providers
    .filter((provider) => acceptsNewProviderOperations(provider.lifecycle_state, provider.enabled) && provider.health_status === "healthy")
    .filter((provider) => provider.is_live === (input.mode === "live"))
    .filter((provider) => provider.credential.length > 0 && Boolean(provider.base_url))
    .filter((provider) => provider.supported_currencies.includes(currency))
    .filter((provider) => provider.supported_regions.length === 0 || provider.supported_regions.includes(region))
    .map((provider) => ({ provider, adapter: adapters.get(provider.provider_key) }))
    .filter((candidate): candidate is { provider: RuntimeProviderConfig; adapter: PaymentProviderAdapter } => Boolean(candidate.adapter))
    .sort((a, b) => Number(b.provider.is_default) - Number(a.provider.is_default) || a.provider.priority - b.provider.priority || a.provider.provider_key.localeCompare(b.provider.provider_key));
  return candidates[0] ?? null;
}


/** DeGame-owned identifiers remain canonical; gateway references are metadata. */
export type ProviderTransactionMapping = {
  id: string;
  domainOrderId: string;
  paymentIntentId: string;
  providerKey: string;
  providerTransactionReference: string | null;
  providerCheckoutReference: string | null;
  rawStatus: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Historical lookup intentionally does not apply new-operation lifecycle,
 * health, currency, region or mode filters. It is for authenticated webhook,
 * refund and reconciliation paths only.
 */
export function resolveHistoricalPaymentProvider(
  providers: RuntimeProviderConfig[],
  adapters: Map<string, PaymentProviderAdapter>,
  providerKey: string,
): { provider: RuntimeProviderConfig; adapter: PaymentProviderAdapter } | null {
  const provider = providers.find(candidate => candidate.provider_key === providerKey);
  if (!provider) return null;
  const adapter = adapters.get(providerKey);
  return adapter ? { provider, adapter } : null;
}
