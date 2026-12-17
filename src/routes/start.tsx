import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

const Start = lazy(() => import("@/pages/Start"));

export const Route = createFileRoute("/start")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedRoute><Start /></ProtectedRoute>
    </Suspense>
  ),
});
