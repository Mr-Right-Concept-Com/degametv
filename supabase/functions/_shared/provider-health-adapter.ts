export type ProviderHealthConfig = {
  baseUrl: string;
  healthPath: string;
  credential: string;
  authHeader?: string;
  authPrefix?: string;
  timeoutMs?: number;
};

export type ProviderHealthResult = {
  healthy: boolean;
  status: number;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function safeProviderBaseUrl(value: string): URL {
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password || !host.includes(".")
    || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")
    || host.startsWith("[") || /^(127|10|0|224|240)\./.test(host) || /^192\.168\./.test(host)
    || /^169\.254\./.test(host) || /^172\.(1[6-9]|2[0-9]|3[01])\./.test(host)
    || /^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\./.test(host)) {
    throw new Error("Provider base URL must be a public HTTPS origin.");
  }
  return url;
}

export function isSafeProviderBaseUrl(value: string): boolean {
  try {
    safeProviderBaseUrl(value);
    return true;
  } catch {
    return false;
  }
}

/** The provider control plane uses this adapter for every external health probe. */
export async function probeProviderHealth(
  config: ProviderHealthConfig,
  fetcher: typeof fetch = fetch,
): Promise<ProviderHealthResult> {
  if (!config.credential) throw new Error("Provider health probe requires a configured credential.");
  if (!config.healthPath.startsWith("/") || config.healthPath.startsWith("//")) {
    throw new Error("Provider health endpoint must be a relative path.");
  }
  const base = safeProviderBaseUrl(config.baseUrl);
  const target = new URL(config.healthPath, base);
  if (target.origin !== base.origin) throw new Error("Provider health endpoint must remain on the configured host.");
  const response = await fetcher(target, {
    method: "GET",
    headers: {
      [config.authHeader ?? "Authorization"]: (config.authPrefix ?? "Bearer ") + config.credential,
      Accept: "application/json",
    },
    redirect: "manual",
    signal: AbortSignal.timeout(config.timeoutMs ?? 10000),
  });
  const body: unknown = await response.json().catch(() => null);
  const healthy = response.ok && isRecord(body) && (body.ok === true || body.status === true);
  return { healthy, status: response.status };
}
