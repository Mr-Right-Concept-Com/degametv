import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";

const SupportKnowledgebase = lazy(() => import("@/pages/admin/SupportKnowledgebase"));

export const Route = createFileRoute("/admin/support/knowledgebase")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedAdminRoute><SupportKnowledgebase /></ProtectedAdminRoute>
    </Suspense>
  ),
});
