import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const CreatorDirectory = lazy(() => import("@/pages/CreatorDirectory"));

export const Route = createFileRoute("/creators/")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[45vh] place-items-center bg-background text-sm text-muted-foreground">Loading creators…</div>}>
      <CreatorDirectory />
    </Suspense>
  ),
});
