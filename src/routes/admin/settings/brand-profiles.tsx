import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const BrandProfiles = lazy(() => import("@/pages/admin/settings/BrandProfiles"));

export const Route = createFileRoute("/admin/settings/brand-profiles")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><BrandProfiles /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
