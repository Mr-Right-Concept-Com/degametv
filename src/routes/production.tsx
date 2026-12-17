import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const ProductionStorefront = lazy(() => import("@/pages/storefront/ProductionStorefront"));

export const Route = createFileRoute("/production")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProductionStorefront />
    </Suspense>
  ),
});
