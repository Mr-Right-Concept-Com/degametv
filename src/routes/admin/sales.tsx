import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const ProducerDashboard = lazy(() => import("@/pages/admin/ProducerDashboard"));

export const Route = createFileRoute("/admin/sales")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><ProducerDashboard /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
