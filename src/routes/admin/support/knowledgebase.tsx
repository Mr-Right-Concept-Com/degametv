import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";

const SupportKnowledgebase = lazy(() => import("@/pages/admin/SupportKnowledgebase"));

export const Route = createFileRoute("/admin/support/knowledgebase")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedAdminRoute><SupportKnowledgebase /></ProtectedAdminRoute>
    </Suspense>
  ),
});
