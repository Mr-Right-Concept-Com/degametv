import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const Terms = lazy(() => import("@/pages/Terms"));

export const Route = createFileRoute("/terms")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <Terms />
    </Suspense>
  ),
});
