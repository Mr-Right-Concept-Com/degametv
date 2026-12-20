import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedCreatorRoute } from "@/components/auth/ProtectedCreatorRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const StudioMembership = lazy(() => import("@/pages/studio/StudioMembership"));

export const Route = createFileRoute("/studio/membership")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading membership…</span></div>}>
      <ProtectedCreatorRoute><FeatureGate featureKey="creator.dashboard"><StudioMembership /></FeatureGate></ProtectedCreatorRoute>
    </Suspense>
  ),
});
