import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";

const SupportAdmin = lazy(() => import("@/pages/admin/SupportAdmin"));

export const Route = createFileRoute("/admin/support/")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><SupportAdmin /></ProtectedAdminRoute>
    </Suspense>
  ),
});
