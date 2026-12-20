export function allowsTestPaymentProviders(environment) {
  if (environment.runtimeEnvironment !== "test" || environment.allowTestProviders !== "true") return false;
  if (!environment.runtimeUrl || !environment.canonicalRuntimeUrl) return false;
  try {
    const runtime = new URL(environment.runtimeUrl);
    const canonical = new URL(environment.canonicalRuntimeUrl);
    if (canonical.protocol !== "https:" || canonical.username || canonical.password) return false;
    if (runtime.username || runtime.password) return false;
    const localRuntime = runtime.protocol === "http:" && ["localhost", "127.0.0.1", "::1", "kong"].includes(runtime.hostname);
    const isolatedRemoteRuntime = runtime.protocol === "https:" && runtime.origin !== canonical.origin;
    return localRuntime || isolatedRemoteRuntime;
  } catch { return false; }
}

export function providerMatchesRuntimeMode(isLive, allowTestProviders) {
  return typeof isLive === "boolean" && isLive === !allowTestProviders;
}
