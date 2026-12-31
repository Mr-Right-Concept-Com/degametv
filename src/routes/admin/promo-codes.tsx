import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const PromoCodes = lazy(() => import("@/pages/admin/PromoCodes"));

export const Route = createFileRoute("/admin/promo-codes")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.marketing"><PromoCodes /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
