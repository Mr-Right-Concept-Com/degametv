import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { FeatureGate } from "@/components/auth/FeatureGate";

const LiveDestinationTargets = lazy(() => import("@/pages/studio/LiveDestinationTargets"));

export const Route = createFileRoute("/studio/live/targets")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center text-sm text-muted-foreground">Loading destination setup…</div>}>
      <FeatureGate featureKey="creator.live"><LiveDestinationTargets /></FeatureGate>
    </Suspense>
  ),
});
