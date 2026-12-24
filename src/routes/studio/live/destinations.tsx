import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { FeatureGate } from "@/components/auth/FeatureGate";

const LiveDestinations = lazy(() => import("@/pages/studio/LiveDestinations"));

export const Route = createFileRoute("/studio/live/destinations")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center text-sm text-muted-foreground">Loading live destinations…</div>}>
      <FeatureGate featureKey="creator.live"><LiveDestinations /></FeatureGate>
    </Suspense>
  ),
});
