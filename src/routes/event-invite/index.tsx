import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const NotFound = lazy(() => import("@/pages/NotFound"));

export const Route = createFileRoute("/event-invite/")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <NotFound />
    </Suspense>
  ),
});
