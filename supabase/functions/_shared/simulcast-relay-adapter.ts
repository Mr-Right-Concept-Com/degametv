/** Provider-neutral control-plane adapter for a real media simulcast relay. */
export type RelayOperation = "start_relay" | "stop_relay" | "relay_status";
export type RelayProvider = {
  provider_key: string;
  capability: string;
  enabled: boolean;
  is_live: boolean;
  base_url: string;
  endpoints: Record<string, unknown>;
  settings: Record<string, unknown>;
  credential: string;
};
export type RelayResult = { ok: true; relayId: string; status: string; providerKey: string };

const readPath = (value: unknown, path: unknown): unknown => {
  if (typeof path !== "string" || !path.trim()) return undefined;
  return path.split(".").reduce<unknown>((current, key) =>
    current && typeof current === "object" ? (current as Record<string, unknown>)[key] : undefined, value);
};
const endpointFor = (provider: RelayProvider, operation: RelayOperation) => {
  const path = provider.endpoints[operation];
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) throw new Error("LIVE_RELAY_OPERATION_NOT_CONFIGURED");
  const base = new URL(provider.base_url);
  if (base.protocol !== "https:" || base.username || base.password) throw new Error("LIVE_RELAY_PROVIDER_URL_INVALID");
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new Error("LIVE_RELAY_PROVIDER_URL_INVALID");
  return url;
};
const objectResponse = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("LIVE_RELAY_RESPONSE_INVALID");
  return value as Record<string, unknown>;
};
const stringList = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

export async function executeSimulcastRelayOperation(
  provider: RelayProvider,
  input: {
    operation: RelayOperation;
    sessionId: string;
    relayId?: string;
    sourceUrl?: string;
    destination?: { targetId: string; providerKey: string; externalDestinationId: string; ingestUrl: string; streamKey: string };
    mode?: "FULL_MIRROR" | "TEASER_CUTOFF";
    idempotencyKey: string;
  },
  fetcher: typeof fetch = fetch,
): Promise<RelayResult> {
  if (provider.capability !== "live_relay" || !provider.enabled || !provider.is_live || !provider.credential.trim()) {
    throw new Error("LIVE_RELAY_PROVIDER_UNAVAILABLE");
  }
  if (!/^[A-Za-z0-9._:-]{16,160}$/.test(input.idempotencyKey) || !input.sessionId) throw new Error("LIVE_RELAY_REQUEST_INVALID");
  if (input.operation === "start_relay") {
    if (!input.sourceUrl || !input.destination || !input.destination.streamKey.trim()) throw new Error("LIVE_RELAY_START_INPUT_INVALID");
    const source = new URL(input.sourceUrl);
    if (source.protocol !== "https:" || source.username || source.password || source.hash) throw new Error("LIVE_RELAY_SOURCE_URL_INVALID");
    const ingest = new URL(input.destination.ingestUrl);
    if (!["rtmp:", "rtmps:", "https:"].includes(ingest.protocol) || ingest.username || ingest.password || ingest.hash) throw new Error("LIVE_RELAY_INGEST_URL_INVALID");
  } else if (!input.relayId?.trim()) throw new Error("LIVE_RELAY_ID_REQUIRED");

  const url = endpointFor(provider, input.operation);
  const configuredMethods = provider.settings.relay_operation_methods;
  const configuredMethod = configuredMethods && typeof configuredMethods === "object" && !Array.isArray(configuredMethods)
    ? (configuredMethods as Record<string, unknown>)[input.operation] : undefined;
  const method = configuredMethod === undefined
    ? input.operation === "relay_status" ? "GET" : input.operation === "stop_relay" ? "DELETE" : "POST"
    : typeof configuredMethod === "string" && /^(GET|POST|PUT|PATCH|DELETE)$/i.test(configuredMethod)
      ? configuredMethod.toUpperCase() : (() => { throw new Error("LIVE_RELAY_METHOD_INVALID"); })();
  const body = input.operation === "start_relay" ? JSON.stringify({
    session_id: input.sessionId,
    source: { type: "hls", url: input.sourceUrl },
    destination: {
      target_id: input.destination!.targetId,
      provider_key: input.destination!.providerKey,
      external_destination_id: input.destination!.externalDestinationId,
      ingest_url: input.destination!.ingestUrl,
      stream_key: input.destination!.streamKey,
    },
    mode: input.mode ?? "FULL_MIRROR",
  }) : input.operation === "stop_relay" ? JSON.stringify({ relay_id: input.relayId }) : undefined;
  if (method === "GET") url.searchParams.set("relay_id", input.relayId ?? "");
  const response = await fetcher(url.toString(), {
    method,
    headers: {
      Accept: "application/json",
      Authorization: "Bearer " + provider.credential,
      "Idempotency-Key": input.idempotencyKey,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(method === "GET" || !body ? {} : { body }),
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!response) throw new Error("LIVE_RELAY_PROVIDER_UNAVAILABLE");
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error("LIVE_RELAY_PROVIDER_REQUEST_FAILED");
  const data = objectResponse(payload);
  const mappedId = readPath(data, provider.settings.relay_id_path);
  const relayId = typeof mappedId === "string" ? mappedId : input.relayId;
  const mappedStatus = readPath(data, provider.settings.relay_status_path);
  const status = typeof mappedStatus === "string" ? mappedStatus : "";
  if (!relayId || !status) throw new Error("LIVE_RELAY_RESPONSE_INCOMPLETE");
  if (input.operation === "start_relay" && !stringList(provider.settings.relay_active_status_values).includes(status)) {
    throw new Error("LIVE_RELAY_START_NOT_CONFIRMED");
  }
  if (input.operation === "stop_relay" && !stringList(provider.settings.relay_stopped_status_values).includes(status)) throw new Error("LIVE_RELAY_STOP_NOT_CONFIRMED");
  return { ok: true, relayId, status, providerKey: provider.provider_key };
}
