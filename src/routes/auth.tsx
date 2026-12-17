import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const Auth = lazy(() => import("@/pages/Auth"));

export const Route = createFileRoute("/auth")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <Auth />
    </Suspense>
  ),
});
