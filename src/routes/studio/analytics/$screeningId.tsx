import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedCreatorRoute } from "@/components/auth/ProtectedCreatorRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const StudioAnalytics = lazy(() => import("@/pages/studio/StudioAnalytics"));

export const Route = createFileRoute("/studio/analytics/$screeningId")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedCreatorRoute><FeatureGate featureKey="creator.analytics"><StudioAnalytics /></FeatureGate></ProtectedCreatorRoute>
    </Suspense>
  ),
});
