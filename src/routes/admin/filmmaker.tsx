import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

// Backward-compatible route alias: all creator administration now lives in one screen.
const CreatorManagement = lazy(() => import("@/pages/admin/filmmaker/CreatorManagement"));

export const Route = createFileRoute("/admin/filmmaker")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><CreatorManagement /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
