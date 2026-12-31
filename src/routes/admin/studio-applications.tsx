import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const StudioApplications = lazy(() => import("@/pages/admin/StudioApplications"));

export const Route = createFileRoute("/admin/studio-applications")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.verification"><StudioApplications /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
