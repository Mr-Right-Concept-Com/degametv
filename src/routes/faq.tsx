import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const FAQ = lazy(() => import("@/pages/FAQ"));

export const Route = createFileRoute("/faq")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <FAQ />
    </Suspense>
  ),
});
