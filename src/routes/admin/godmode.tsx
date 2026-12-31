import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AdminRouteLoading } from '@/components/admin/AdminLayout';
import { ProtectedGodmodeRoute } from "@/components/auth/ProtectedGodmodeRoute";

const Godmode = lazy(() => import("@/pages/admin/Godmode"));

export const Route = createFileRoute("/admin/godmode")({
  component: () => (
    <Suspense fallback={<AdminRouteLoading />}>
      <ProtectedGodmodeRoute><Godmode /></ProtectedGodmodeRoute>
    </Suspense>
  ),
});
