import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const PaymentReturn = lazy(() => import("@/pages/PaymentReturn"));

export const Route = createFileRoute("/payment/return")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <PaymentReturn />
    </Suspense>
  ),
});
