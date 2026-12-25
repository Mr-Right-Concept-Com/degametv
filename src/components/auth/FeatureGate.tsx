import type { ReactNode } from "react";
import { Link } from "@/lib/routing/router-compat";
import { useRuntimeConfig } from "@/contexts/RuntimeConfigContext";

export function FeatureGate({ featureKey, children, fallback }: { featureKey: string; children: ReactNode; fallback?: ReactNode }) {
  const { config, loading, error, refresh } = useRuntimeConfig();
  const unavailable = (
    <main className="mx-auto flex min-h-[28vh] max-w-xl flex-col items-center justify-center px-6 py-12 text-center" aria-labelledby="feature-unavailable-heading">
      <h1 id="feature-unavailable-heading" className="text-xl font-semibold">Feature temporarily unavailable</h1>
      <p className="mt-2 text-sm text-muted-foreground">This DeGame feature is not currently enabled. Please check back shortly.</p>
      <Link to="/" className="mt-5 inline-flex text-sm font-semibold text-primary underline-offset-4 hover:underline">Return to DeGame</Link>
    </main>
  );

  if (loading && !config) {
    return fallback ?? (
      <main aria-busy="true" className="mx-auto flex min-h-[20vh] max-w-xl flex-col items-center justify-center px-6 py-8 text-center" aria-labelledby="feature-loading-heading">
        <h1 id="feature-loading-heading" className="text-lg font-semibold">Checking feature availability</h1>
        <p className="mt-2 text-sm text-muted-foreground">This check will time out automatically if the platform is unavailable.</p>
      </main>
    );
  }

  if (error && !config) {
    return fallback ?? (
      <main className="mx-auto flex min-h-[28vh] max-w-xl flex-col items-center justify-center px-6 py-12 text-center" role="alert">
        <h1 className="text-xl font-semibold">Could not check feature availability</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
        <button type="button" onClick={() => void refresh(true)} className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Retry</button>
        <Link to="/" className="mt-3 text-sm text-muted-foreground underline-offset-4 hover:underline">Return to DeGame</Link>
      </main>
    );
  }

  if (!config) return <>{fallback ?? unavailable}</>;
  const state = config.features.find((feature) => feature.key === featureKey);
  if (!state?.enabled) return <>{fallback ?? unavailable}</>;
  return <>{children}</>;
}
