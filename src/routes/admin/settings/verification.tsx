import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedAdminRoute } from "@/components/auth/ProtectedAdminRoute";
import { FeatureGate } from "@/components/auth/FeatureGate";

const PlatformTestEnvironment = lazy(() => import("@/pages/admin/settings/PlatformTestEnvironment"));

export const Route = createFileRoute("/admin/settings/verification")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedAdminRoute><FeatureGate featureKey="admin.branding"><PlatformTestEnvironment /></FeatureGate></ProtectedAdminRoute>
    </Suspense>
  ),
});
