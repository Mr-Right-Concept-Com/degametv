import { createFileRoute, redirect } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { supabase } from "@/integrations/supabase/client";

const CreatorOnboarding = lazy(() => import("@/pages/studio/CreatorOnboarding"));

export const Route = createFileRoute("/creator/onboarding")({
  beforeLoad: async () => {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session?.user?.id) {
      throw redirect({ to: "/auth" });
    }
  },
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <ProtectedRoute><CreatorOnboarding /></ProtectedRoute>
    </Suspense>
  ),
});
