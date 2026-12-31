import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const PlatformTestEnvironment = lazy(() => import("@/pages/admin/settings/PlatformTestEnvironment"));

export const Route = createFileRoute("/admin/settings/verification")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><PlatformTestEnvironment /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
