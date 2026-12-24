import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const LiveDiscover = lazy(() => import("@/pages/LiveDiscover"));

export const Route = createFileRoute("/live/")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[45vh] place-items-center bg-background text-sm text-muted-foreground">Loading live experiences…</div>}>
      <LiveDiscover />
    </Suspense>
  ),
});
