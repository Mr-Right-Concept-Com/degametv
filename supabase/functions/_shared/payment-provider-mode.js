export type PaymentProviderModeEnvironment = {
  runtimeEnvironment: string | undefined;
  allowTestProviders: string | undefined;
  runtimeUrl: string | undefined;
  canonicalRuntimeUrl: string | undefined;
};

export function allowsTestPaymentProviders(environment: PaymentProviderModeEnvironment): boolean {
  if (environment.runtimeEnvironment !== "test" || environment.allowTestProviders !== "true") return false;
  if (!environment.runtimeUrl || !environment.canonicalRuntimeUrl) return false;
  try {
    const runtime = new URL(environment.runtimeUrl);
    const canonical = new URL(environment.canonicalRuntimeUrl);
    if (canonical.protocol !== "https:" || canonical.username || canonical.password) return false;
    if (runtime.username || runtime.password) return false;
    const localRuntime = runtime.protocol === "http:" && ["localhost", "127.0.0.1", "::1"].includes(runtime.hostname);
    const isolatedRemoteRuntime = runtime.protocol === "https:" && runtime.origin !== canonical.origin;
    return localRuntime || isolatedRemoteRuntime;
  } catch { return false; }
}

export function providerMatchesRuntimeMode(isLive: unknown, allowTestProviders: boolean): boolean {
  return typeof isLive === "boolean" && isLive === !allowTestProviders;
}
