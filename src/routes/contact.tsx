import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const Contact = lazy(() => import("@/pages/Contact"));

export const Route = createFileRoute("/contact")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <Contact />
    </Suspense>
  ),
});
