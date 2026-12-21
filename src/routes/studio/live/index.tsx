import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedCreatorRoute } from "@/components/auth/ProtectedCreatorRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const StudioLive = lazy(() => import("@/pages/studio/StudioLive"));

export const Route = createFileRoute("/studio/live/")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading Live Studio…</span></div>}>
      <ProtectedCreatorRoute><FeatureGate featureKey="creator.live"><StudioLive /></FeatureGate></ProtectedCreatorRoute>
    </Suspense>
  ),
});
