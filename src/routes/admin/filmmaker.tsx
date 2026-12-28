import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

// Backward-compatible route alias: all creator administration now lives in one screen.
const CreatorManagement = lazy(() => import("@/pages/admin/filmmaker/CreatorManagement"));

export const Route = createFileRoute("/admin/filmmaker")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading creator management…</span></div>}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><CreatorManagement /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
