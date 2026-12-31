import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const Payouts = lazy(() => import("@/pages/admin/Payouts"));

export const Route = createFileRoute("/admin/payouts")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.finance"><Payouts /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
