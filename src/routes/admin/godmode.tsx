import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedGodmodeRoute } from "@/components/auth/ProtectedGodmodeRoute";

const Godmode = lazy(() => import("@/pages/admin/Godmode"));

export const Route = createFileRoute("/admin/godmode")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedGodmodeRoute><Godmode /></ProtectedGodmodeRoute>
    </Suspense>
  ),
});
