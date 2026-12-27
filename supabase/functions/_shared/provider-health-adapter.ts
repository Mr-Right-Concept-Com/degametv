export type ProviderHealthConfig = {
  baseUrl: string;
  healthPath: string;
  credential?: string;
  authHeader?: string;
  authPrefix?: string;
  timeoutMs?: number;
  successPath?: string;
  successValue?: string | number | boolean;
  successType?: "boolean" | "string" | "number" | "array" | "object";
};

export type ProviderHealthResult = {
  healthy: boolean;
  status: number;
  diagnostic?: string;
  diagnosticCode?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function readPath(value: unknown, path: string): unknown {
  if (!/^[A-Za-z0-9_-]+(?:\\.[A-Za-z0-9_-]+)*$/.test(path)) return undefined;
  return path.split(".").reduce<unknown>((current, key) =>
    current !== null && typeof current === "object" ? (current as Record<string, unknown>)[key] : undefined, value);
}

function matchesHealthContract(body: unknown, config: ProviderHealthConfig): boolean {
  if (config.successPath) {
    const value = readPath(body, config.successPath);
    if (config.successValue !== undefined) return value === config.successValue;
    if (!config.successType) return false;
    if (config.successType === "array") return Array.isArray(value);
    if (config.successType === "object") return isRecord(value);
    if (config.successType === "boolean") return typeof value === "boolean";
    if (config.successType === "number") return typeof value === "number" && Number.isFinite(value);
    return typeof value === "string" && value.length > 0;
  }
  return isRecord(body) && (body.ok === true || body.status === true);
}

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
  if (!config.healthPath.startsWith("/") || config.healthPath.startsWith("//")) {
    throw new Error("Provider health endpoint must be a relative path.");
  }
  const base = safeProviderBaseUrl(config.baseUrl);
  const target = new URL(config.healthPath, base);
  if (target.origin !== base.origin) throw new Error("Provider health endpoint must remain on the configured host.");
  const response = await fetcher(target, {
    method: "GET",
    headers: {
      ...(config.credential ? { [config.authHeader ?? "Authorization"]: (config.authPrefix ?? "Bearer ") + config.credential } : {}),
      Accept: "application/json",
    },
    redirect: "manual",
    signal: AbortSignal.timeout(config.timeoutMs ?? 10000),
  });
  const responseText = await response.text().catch(() => "");
  let body: unknown = null;
  try { body = responseText ? JSON.parse(responseText) : null; } catch { body = null; }
  const resendDomainsManagementProbe = base.hostname === "api.resend.com" && target.pathname.replace(/\/$/, "") === "/domains";
  const restrictedResendKey = resendDomainsManagementProbe && [400, 401, 403].includes(response.status);
  const healthy = response.ok && matchesHealthContract(body, config);
  let diagnostic: string | undefined;
  let diagnosticCode: string | undefined;
  if (restrictedResendKey) {
    diagnosticCode = "restricted_sending_key";
    diagnostic = "This Resend credential may be sending-only; GET /domains requires management access. Use the controlled POST /emails test-send health check instead.";
  }
  if (!healthy && !restrictedResendKey) {
    const record = isRecord(body) ? body : {};
    const codeCandidate = [record.name, record.code, record.type].find(value => typeof value === "string" && /^[A-Za-z0-9_.-]{2,80}$/.test(value));
    if (typeof codeCandidate === "string") diagnosticCode = codeCandidate.toLowerCase();
    const candidate = [record.message, record.error_description, record.error, record.name, record.code]
      .find(value => typeof value === "string" && value.trim());
    const rawDiagnostic = typeof candidate === "string" ? candidate : (!body && responseText ? responseText : "");
    if (rawDiagnostic) {
      const secrets = [config.credential ?? "", ...Array.from(rawDiagnostic.matchAll(/(?:Bearer|Basic)\s+[A-Za-z0-9._~+\/-]+=*/gi), match => match[0])]
        .filter(value => value.length > 0);
      let safe = rawDiagnostic;
      for (const secret of secrets) safe = safe.replaceAll(secret, "[redacted]");
      safe = safe
        .replace(/(?:authorization|proxy-authorization)\s*[:=]\s*(?:(?:Bearer|Basic)\s+)?[^\s,;]+/gi, "[redacted-header]")
        .replace(/(api[-_ ]?key|token|secret)(\s*[:=]\s*)[^\s,;]+/gi, "$1$2[redacted]")
        .replace(/\b(re_[A-Za-z0-9_-]{12,}|whsec_[A-Za-z0-9_-]{12,})\b/g, "[redacted]")
        .replace(/[\r\n\t]+/g, " ").trim().slice(0, 240);
      if (safe && !/[A-Za-z0-9_-]{32,}/.test(safe)) diagnostic = safe;
    }
  }
  return { healthy, status: response.status, ...(diagnostic ? { diagnostic } : {}), ...(diagnosticCode ? { diagnosticCode } : {}) };
}
