export type RuntimeApiBaseResult =
  | { ok: true; url: string; source: "environment" | "platform_setting" }
  | { ok: false; reason: "missing" | "invalid" };

/** Resolve an HTTPS API origin from server environment or private platform settings. */
export function resolveRuntimeApiBase(environmentValue: unknown, settingValue: unknown): RuntimeApiBaseResult {
  const environmentCandidate = typeof environmentValue === "string" ? environmentValue.trim() : "";
  const settingCandidate = typeof settingValue === "string"
    ? settingValue.trim()
    : settingValue !== null && typeof settingValue === "object" && "url" in settingValue
      && typeof settingValue.url === "string"
      ? settingValue.url.trim()
      : "";
  const candidate = environmentCandidate || settingCandidate;
  if (!candidate) return { ok: false, reason: "missing" };

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password
        || parsed.pathname !== "/" || parsed.search || parsed.hash) {
      return { ok: false, reason: "invalid" };
    }
    return {
      ok: true,
      url: parsed.origin,
      source: environmentCandidate ? "environment" : "platform_setting",
    };
  } catch {
    return { ok: false, reason: "invalid" };
  }
}
