import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const RefundPolicy = lazy(() => import("@/pages/RefundPolicy"));

export const Route = createFileRoute("/refund-policy")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <RefundPolicy />
    </Suspense>
  ),
});
