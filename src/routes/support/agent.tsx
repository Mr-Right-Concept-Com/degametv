import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

const SupportAgentInbox = lazy(() => import("@/pages/SupportAgentInbox"));

export const Route = createFileRoute("/support/agent")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedRoute><SupportAgentInbox /></ProtectedRoute>
    </Suspense>
  ),
});
