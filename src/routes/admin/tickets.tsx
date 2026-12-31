import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const TicketManagement = lazy(() => import("@/pages/admin/ticketing/TicketManagement"));

export const Route = createFileRoute("/admin/tickets")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.content_management"><TicketManagement /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
