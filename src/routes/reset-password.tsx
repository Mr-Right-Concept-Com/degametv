import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const ResetPassword = lazy(() => import("@/pages/ResetPassword"));

export const Route = createFileRoute("/reset-password")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ResetPassword />
    </Suspense>
  ),
});
