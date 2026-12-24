/**
 * Server-side provider-neutral live destination control adapter.
 * The registry supplies provider endpoints and credentials; no destination
 * credential or vendor hostname is shipped to the browser.
 */
import type { ServiceProviderRuntimeConfig } from "./service-provider-fabric.ts";

export type LiveDestinationOperation = "create_destination" | "delete_destination" | "destination_health";
export type LiveDestinationRequest = {
  operation: LiveDestinationOperation;
  externalAccountId?: string;
  streamId?: string;
  title?: string;
  description?: string;
  visibility?: "public" | "unlisted" | "private";
  idempotencyKey: string;
};
export type LiveDestinationResult = {
  ok: boolean;
  providerKey: string;
  externalDestinationId?: string;
  status?: string;
  message?: string;
};
type ProviderResponse = Record<string, unknown>;

const endpointFor = (provider: ServiceProviderRuntimeConfig, operation: LiveDestinationOperation): URL => {
  const path = provider.endpoints[operation];
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) throw new Error("LIVE_DESTINATION_OPERATION_NOT_CONFIGURED");
  if (!provider.base_url) throw new Error("LIVE_DESTINATION_PROVIDER_URL_MISSING");
  const base = new URL(provider.base_url);
  if (base.protocol !== "https:" || base.username || base.password) throw new Error("LIVE_DESTINATION_PROVIDER_URL_INVALID");
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new Error("LIVE_DESTINATION_PROVIDER_URL_INVALID");
  return url;
};
const objectResponse = (value: unknown): ProviderResponse => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("LIVE_DESTINATION_RESPONSE_INVALID");
  return value as ProviderResponse;
};
export async function executeLiveDestinationOperation(
  provider: ServiceProviderRuntimeConfig,
  request: LiveDestinationRequest,
  fetcher: typeof fetch = fetch,
): Promise<LiveDestinationResult> {
  if (provider.capability !== "live_destinations" || !provider.enabled || !provider.is_live) throw new Error("LIVE_DESTINATION_PROVIDER_UNAVAILABLE");
  if (!provider.credential.trim()) throw new Error("LIVE_DESTINATION_PROVIDER_CREDENTIAL_MISSING");
  if (!/^[A-Za-z0-9._:-]{16,160}$/.test(request.idempotencyKey)) throw new Error("LIVE_DESTINATION_IDEMPOTENCY_KEY_INVALID");
  if (request.operation === "create_destination" && (!request.streamId?.trim() || !request.title?.trim())) throw new Error("LIVE_DESTINATION_CREATE_INPUT_INVALID");
  if (request.operation === "delete_destination" && !request.externalAccountId?.trim()) throw new Error("LIVE_DESTINATION_DELETE_INPUT_INVALID");
  const url = endpointFor(provider, request.operation);
  const body = request.operation === "destination_health" ? undefined : JSON.stringify({
    ...(request.externalAccountId ? { external_account_id: request.externalAccountId } : {}),
    ...(request.streamId ? { stream_id: request.streamId } : {}),
    ...(request.title ? { title: request.title.slice(0, 180) } : {}),
    ...(request.description ? { description: request.description.slice(0, 2000) } : {}),
    ...(request.visibility ? { visibility: request.visibility } : {}),
  });
  const response = await fetcher(url.toString(), {
    method: request.operation === "destination_health" ? "GET" : request.operation === "delete_destination" ? "DELETE" : "POST",
    headers: {
      Accept: "application/json",
      Authorization: "Bearer " + provider.credential,
      "Idempotency-Key": request.idempotencyKey,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body } : {}),
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  }).catch(() => null);
  if (!response) throw new Error("LIVE_DESTINATION_PROVIDER_UNAVAILABLE");
  const payload: unknown = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("LIVE_DESTINATION_PROVIDER_REQUEST_FAILED");
  const data = objectResponse(payload);
  const externalDestinationId = typeof data.destination_id === "string" ? data.destination_id :
    typeof data.id === "string" ? data.id : undefined;
  if (request.operation === "create_destination" && !externalDestinationId) throw new Error("LIVE_DESTINATION_PROVIDER_RESPONSE_INCOMPLETE");
  return {
    ok: true,
    providerKey: provider.provider_key,
    ...(externalDestinationId ? { externalDestinationId } : {}),
    ...(typeof data.status === "string" ? { status: data.status } : {}),
    ...(typeof data.message === "string" ? { message: data.message.slice(0, 500) } : {}),
  };
}
