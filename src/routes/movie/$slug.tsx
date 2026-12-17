import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { FeatureGate } from "@/components/auth/FeatureGate";

const MovieLanding = lazy(() => import("@/pages/MovieLanding"));

export const Route = createFileRoute("/movie/$slug")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <FeatureGate featureKey="cinema.catalogue"><MovieLanding /></FeatureGate>
    </Suspense>
  ),
});
