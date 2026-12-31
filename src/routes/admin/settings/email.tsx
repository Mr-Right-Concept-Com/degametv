import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const EmailSettings = lazy(() => import("@/pages/admin/settings/EmailSettings"));

export const Route = createFileRoute("/admin/settings/email")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.providers"><EmailSettings /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
