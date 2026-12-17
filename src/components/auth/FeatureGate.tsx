import type { ReactNode } from "react";
import { Link } from "@/lib/routing/router-compat";
import { useRuntimeConfig } from "@/contexts/RuntimeConfigContext";

export function FeatureGate({ featureKey, children, fallback }: { featureKey: string; children: ReactNode; fallback?: ReactNode }) {
  const { config, loading } = useRuntimeConfig();
  const unavailable = (
    <main className="mx-auto flex min-h-[28vh] max-w-xl flex-col items-center justify-center px-6 py-12 text-center" aria-labelledby="feature-unavailable-heading">
      <h1 id="feature-unavailable-heading" className="text-xl font-semibold">Feature temporarily unavailable</h1>
      <p className="mt-2 text-sm text-muted-foreground">This DeGame feature is not currently enabled. Please check back shortly.</p>
      <Link to="/" className="mt-5 inline-flex text-sm font-semibold text-primary underline-offset-4 hover:underline">Return to DeGame</Link>
    </main>
  );

  if (loading) {
    return (
      <>
        {fallback ?? (
          <main aria-busy="true" className="mx-auto flex min-h-[28vh] max-w-xl flex-col items-center justify-center px-6 py-12 text-center" aria-labelledby="feature-loading-heading">
            <h1 id="feature-loading-heading" className="text-xl font-semibold">Loading DeGame feature</h1>
            <p className="mt-2 text-sm text-muted-foreground">We’re checking platform availability. Please wait a moment.</p>
          </main>
        )}
      </>
    );
  }

  if (!config) return <>{fallback ?? unavailable}</>;
  const state = config.features.find((feature) => feature.key === featureKey);
  if (!state?.enabled) return <>{fallback ?? unavailable}</>;
  return <>{children}</>;
}
