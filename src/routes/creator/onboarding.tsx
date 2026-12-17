import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

const CreatorOnboarding = lazy(() => import("@/pages/studio/CreatorOnboarding"));

export const Route = createFileRoute("/creator/onboarding")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedRoute><CreatorOnboarding /></ProtectedRoute>
    </Suspense>
  ),
});
