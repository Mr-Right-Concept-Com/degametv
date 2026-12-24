/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE
 * Vendor-neutral operation executor for the DeGame provider fabric.
 * Operation settings are administrator-supplied runtime configuration; no
 * vendor URL, auth convention, response schema, or success default is assumed.
 */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";

export type ProviderOperation = {
  path: string;
  method: string;
  auth_header: string;
  auth_scheme?: string;
  content_type?: string;
};
export type ProviderCall = {
  operation: string;
  payload: Record<string, unknown>;
  idempotencyKey?: string;
};
export type ProviderResponse = Record<string, unknown>;
export class ProviderAdapterError extends Error {
  constructor(readonly status: 503 | 502, readonly code: "PROVIDER_DISABLED" | "PROVIDER_NOT_CONFIGURED" | "PROVIDER_UNAVAILABLE" | "PROVIDER_RESPONSE_INVALID") {
    super(code);
    this.name = "ProviderAdapterError";
  }
}
export function requireOperation(config: ServiceProviderRuntimeConfig, operation: string): { url: URL; method: string; headers: Record<string,string> } {
  if (!config.enabled) throw new ProviderAdapterError(503,"PROVIDER_DISABLED");
  if (!config.credential?.trim() || !config.base_url?.trim()) throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
  const raw = config.endpoints[operation];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
  const op = raw as Record<string,unknown>;
  if (typeof op.path !== "string" || !op.path.startsWith("/") || op.path.startsWith("//") ||
      typeof op.method !== "string" || !/^(GET|POST|PUT|PATCH|DELETE)$/.test(op.method.toUpperCase()) ||
      typeof op.auth_header !== "string" || !/^[A-Za-z0-9-]+$/.test(op.auth_header)) {
    throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
  }
  let origin: URL;
  try { origin = new URL(config.base_url); } catch { throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED"); }
  if (origin.protocol !== "https:" || origin.username || origin.password) throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
  const url = new URL(op.path, origin);
  if (url.origin !== origin.origin) throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
  const scheme = typeof op.auth_scheme === "string" ? op.auth_scheme : "";
  const contentType = typeof op.content_type === "string" ? op.content_type : "application/json";
  // Registry settings are administrator-controlled, but still cross an HTTP
  // boundary. Never let malformed metadata or a bad Vault value become a
  // request header, and fail before any provider network call is attempted.
  const headerToken = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
  if ((scheme && !headerToken.test(scheme)) || /[\r\n]/.test(config.credential)
    || !contentType.trim() || contentType.length > 128 || /[\r\n]/.test(contentType)) {
    throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
  }
  const headers: Record<string,string> = {
    [op.auth_header]: scheme ? scheme + " " + config.credential : config.credential,
    "Accept":"application/json",
    "Content-Type":contentType,
  };
  return {url,method:op.method.toUpperCase(),headers};
}
export async function invokeProvider(config: ServiceProviderRuntimeConfig, call: ProviderCall): Promise<ProviderResponse> {
  const operation = requireOperation(config,call.operation);
  if (call.idempotencyKey) {
    const header = config.settings.idempotency_header;
    if (typeof header !== "string" || !/^[A-Za-z0-9-]+$/.test(header)
      || call.idempotencyKey.length > 128 || /[\r\n]/.test(call.idempotencyKey)) {
      throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
    }
    operation.headers[header] = call.idempotencyKey;
  }
  const response = await fetch(operation.url,{
    method:operation.method,headers:operation.headers,redirect:"error",
    ...(operation.method === "GET" ? {} : {body:JSON.stringify(call.payload)}),
    signal:AbortSignal.timeout(15000),
  }).catch(()=>null);
  if (!response) throw new ProviderAdapterError(502,"PROVIDER_UNAVAILABLE");
  const body: unknown = await response.json().catch(()=>null);
  if (!response.ok || !body || typeof body !== "object" || Array.isArray(body)) throw new ProviderAdapterError(502,"PROVIDER_RESPONSE_INVALID");
  return body as ProviderResponse;
}
export function configuredString(config: ServiceProviderRuntimeConfig, key: string): string {
  const path = config.settings[key];
  if (typeof path !== "string" || !path.trim()) throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
  return path;
}
export function readPath(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((current,key) => current && typeof current === "object" ? (current as Record<string,unknown>)[key] : undefined,value);
}
export function requiredString(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new ProviderAdapterError(502,"PROVIDER_RESPONSE_INVALID");
  return value;
}
