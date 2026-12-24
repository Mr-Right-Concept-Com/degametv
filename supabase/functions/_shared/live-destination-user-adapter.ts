/**
 * Per-creator OAuth destination API adapter.
 * Unlike the platform registry credential, this adapter uses the creator's
 * Vault-resolved OAuth token. Platform URLs, headers and response mappings
 * are administrator configuration, never frontend constants.
 */
export type DestinationUserOperation =
  | "create_destination" | "delete_destination" | "destination_health"
  | "start_destination" | "stop_destination" | "destination_status";
export type DestinationProviderDefinition = {
  provider_key: string;
  base_url: string;
  endpoints: Record<string, unknown>;
  settings: Record<string, unknown>;
};
export type DestinationUserRequest = {
  operation: DestinationUserOperation;
  accessToken: string;
  idempotencyKey: string;
  externalDestinationId?: string;
  externalAccountId?: string;
  streamId?: string;
  title?: string;
  description?: string;
  visibility?: "public" | "unlisted" | "private";
};
export type DestinationUserResult = {
  ok: true;
  providerKey: string;
  externalDestinationId?: string;
  status?: string;
  message?: string;
  /** Server-only fields. Callers must persist these in Vault and never return them to a browser. */
  ingestUrl?: string;
  streamKey?: string;
};

const headerName = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
const endpoint = (provider: DestinationProviderDefinition, operation: DestinationUserOperation): URL => {
  const path = provider.endpoints[operation];
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) throw new Error("DESTINATION_OPERATION_NOT_CONFIGURED");
  const base = new URL(provider.base_url);
  if (base.protocol !== "https:" || base.username || base.password) throw new Error("DESTINATION_PROVIDER_URL_INVALID");
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new Error("DESTINATION_PROVIDER_URL_INVALID");
  return url;
};
const responseObject = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("DESTINATION_RESPONSE_INVALID");
  return value as Record<string, unknown>;
};
const readPath = (value: unknown, path: unknown): unknown => {
  if (typeof path !== "string" || !path.trim()) return undefined;
  return path.split(".").reduce<unknown>((current, key) =>
    current && typeof current === "object" ? (current as Record<string, unknown>)[key] : undefined, value);
};
const methodFor = (provider: DestinationProviderDefinition, operation: DestinationUserOperation) => {
  const configured = provider.settings.destination_operation_methods;
  const method = configured && typeof configured === "object" && !Array.isArray(configured)
    ? (configured as Record<string, unknown>)[operation] : undefined;
  if (method === undefined) return operation === "destination_health" || operation === "destination_status" ? "GET"
    : operation === "delete_destination" || operation === "stop_destination" ? "DELETE" : "POST";
  if (typeof method !== "string" || !/^(GET|POST|PUT|PATCH|DELETE)$/i.test(method)) throw new Error("DESTINATION_METHOD_INVALID");
  return method.toUpperCase();
};

export async function executeCreatorDestinationOperation(
  provider: DestinationProviderDefinition,
  request: DestinationUserRequest,
  fetcher: typeof fetch = fetch,
): Promise<DestinationUserResult> {
  if (!provider.provider_key || !request.accessToken.trim() || !/^[A-Za-z0-9._:-]{16,160}$/.test(request.idempotencyKey)) {
    throw new Error("DESTINATION_REQUEST_INVALID");
  }
  if (request.operation === "create_destination" && (!request.streamId?.trim() || !request.title?.trim())) throw new Error("DESTINATION_CREATE_INPUT_INVALID");
  if (["delete_destination", "start_destination", "stop_destination", "destination_status"].includes(request.operation)
    && !request.externalDestinationId?.trim()) throw new Error("DESTINATION_ID_REQUIRED");
  const url = endpoint(provider, request.operation);
  const method = methodFor(provider, request.operation);
  const scheme = provider.settings.oauth_resource_auth_scheme ?? "Bearer";
  if (typeof scheme !== "string" || !/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(scheme)) throw new Error("DESTINATION_AUTH_SCHEME_INVALID");
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: scheme + " " + request.accessToken,
    "Idempotency-Key": request.idempotencyKey,
  };
  const configuredHeaders = provider.settings.destination_headers;
  const clientId = typeof provider.settings.oauth_client_id === "string" ? provider.settings.oauth_client_id : "";
  if (configuredHeaders && typeof configuredHeaders === "object" && !Array.isArray(configuredHeaders)) {
    for (const [key, value] of Object.entries(configuredHeaders as Record<string, unknown>)) {
      if (!headerName.test(key) || /^(authorization|cookie|host|content-length)$/i.test(key)
        || typeof value !== "string" || /[\r\n]/.test(value)) throw new Error("DESTINATION_HEADERS_INVALID");
      headers[key] = value.replaceAll("{{oauth_client_id}}", clientId);
    }
  }
  const canonicalPayload: Record<string, string> = {
    ...(request.externalDestinationId ? { externalDestinationId: request.externalDestinationId } : {}),
    ...(request.externalAccountId ? { externalAccountId: request.externalAccountId } : {}),
    ...(request.streamId ? { streamId: request.streamId } : {}),
    ...(request.title ? { title: request.title.slice(0, 180) } : {}),
    ...(request.description ? { description: request.description.slice(0, 2000) } : {}),
    ...(request.visibility ? { visibility: request.visibility } : {}),
  };
  const defaultFields: Record<string, string> = {
    externalDestinationId: "external_destination_id", externalAccountId: "external_account_id",
    streamId: "stream_id", title: "title", description: "description", visibility: "visibility",
  };
  const configuredMapping = provider.settings.destination_request_mapping;
  const payload: Record<string, string> = {};
  for (const [key, value] of Object.entries(canonicalPayload)) {
    const configuredField = configuredMapping && typeof configuredMapping === "object" && !Array.isArray(configuredMapping)
      ? (configuredMapping as Record<string, unknown>)[key] : undefined;
    const field = configuredField === undefined ? defaultFields[key] : configuredField;
    if (typeof field !== "string" || !/^[A-Za-z0-9_.-]{1,64}$/.test(field)) throw new Error("DESTINATION_REQUEST_MAPPING_INVALID");
    payload[field] = value;
  }
  if (method === "GET") {
    const configuredMappings = provider.settings.destination_query_mapping;
    const operationMapping = configuredMappings && typeof configuredMappings === "object" && !Array.isArray(configuredMappings)
      ? (configuredMappings as Record<string, unknown>)[request.operation] : undefined;
    const mapping = operationMapping && typeof operationMapping === "object" && !Array.isArray(operationMapping)
      ? operationMapping : configuredMappings;
    if (mapping && typeof mapping === "object" && !Array.isArray(mapping)) {
      for (const [source, parameter] of Object.entries(mapping as Record<string, unknown>)) {
        const value = canonicalPayload[source];
        if (typeof parameter !== "string" || !/^[A-Za-z0-9_.-]{1,64}$/.test(parameter)) throw new Error("DESTINATION_QUERY_MAPPING_INVALID");
        if (typeof value === "string" && value) url.searchParams.set(parameter, value);
      }
    }
  } else headers["Content-Type"] = "application/json";
  const response = await fetcher(url.toString(), {
    method, headers, redirect: "error",
    ...(method === "GET" ? {} : { body: JSON.stringify(payload) }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!response) throw new Error("DESTINATION_PROVIDER_UNAVAILABLE");
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error("DESTINATION_PROVIDER_REQUEST_FAILED");
  const data = responseObject(body);
  const mappedId = readPath(data, provider.settings.destination_id_path);
  const id = typeof mappedId === "string" || typeof mappedId === "number" ? mappedId
    : provider.settings.destination_id_source === "external_account" ? request.externalAccountId : undefined;
  const status = readPath(data, provider.settings.destination_status_path);
  const message = readPath(data, provider.settings.destination_message_path);
  const rawIngestUrl = readPath(data, provider.settings.destination_ingest_url_path) ?? provider.settings.destination_ingest_url;
  const rawStreamKey = readPath(data, provider.settings.destination_stream_key_path);
  let ingestUrl: string | undefined;
  if (typeof rawIngestUrl === "string") {
    let parsed: URL;
    try { parsed = new URL(rawIngestUrl); } catch { throw new Error("DESTINATION_INGEST_URL_INVALID"); }
    if (!["rtmp:", "rtmps:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.hash) throw new Error("DESTINATION_INGEST_URL_INVALID");
    ingestUrl = rawIngestUrl;
  }
  if (typeof rawStreamKey === "string" && (rawStreamKey.length > 4096 || /[\\r\\n]/.test(rawStreamKey))) throw new Error("DESTINATION_STREAM_KEY_INVALID");
  if (request.operation === "create_destination" && ((typeof id !== "string" && typeof id !== "number") || !ingestUrl || typeof rawStreamKey !== "string" || !rawStreamKey.trim())) {
    throw new Error("DESTINATION_PROVIDER_RESPONSE_INCOMPLETE");
  }
  return {
    ok: true,
    providerKey: provider.provider_key,
    ...(typeof id === "string" || typeof id === "number" ? { externalDestinationId: String(id) } : {}),
    ...(typeof status === "string" || typeof status === "boolean" || typeof status === "number" ? { status: String(status).slice(0, 80) } : {}),
    ...(typeof message === "string" ? { message: message.slice(0, 500) } : {}),
    ...(ingestUrl ? { ingestUrl } : {}),
    ...(typeof rawStreamKey === "string" && rawStreamKey ? { streamKey: rawStreamKey } : {}),
  };
}
