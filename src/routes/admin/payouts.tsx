import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const Payouts = lazy(() => import("@/pages/admin/Payouts"));

export const Route = createFileRoute("/admin/payouts")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><Payouts /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
