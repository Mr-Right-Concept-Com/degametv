import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { FeatureGate } from "@/components/auth/FeatureGate";

const StudioCreate = lazy(() => import("@/pages/studio/StudioCreate"));

export const Route = createFileRoute("/studio/create")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <FeatureGate featureKey="creator.submissions"><StudioCreate /></FeatureGate>
    </Suspense>
  ),
});
