import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedCreatorRoute } from "@/components/auth/ProtectedCreatorRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const StudioFanBlast = lazy(() => import("@/pages/studio/StudioFanBlast"));

export const Route = createFileRoute("/studio/fan-blast")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedCreatorRoute><FeatureGate featureKey="creator.fan_blast"><StudioFanBlast /></FeatureGate></ProtectedCreatorRoute>
    </Suspense>
  ),
});
