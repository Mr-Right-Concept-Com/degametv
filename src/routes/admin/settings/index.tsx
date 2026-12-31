import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';

const NotFound = lazy(() => import("@/pages/NotFound"));

export const Route = createFileRoute("/admin/settings/")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <NotFound />
    </Suspense>
  ),
});
