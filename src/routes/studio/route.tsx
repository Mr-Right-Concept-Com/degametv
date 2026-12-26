import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ProtectedCreatorRoute } from "@/components/auth/ProtectedCreatorRoute";
import { StudioLayout } from "@/components/studio/StudioLayout";

export const Route = createFileRoute("/studio")({
  beforeLoad: async ({ location }) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw redirect({ to: "/auth", search: { redirect: location.href } as never });
    } catch (error) {
      if (error && typeof error === "object" && "isRedirect" in error) throw error;
      throw redirect({ to: "/auth", search: { redirect: location.href } as never });
    }
  },
  component: () => (
    <ProtectedCreatorRoute>
      <StudioLayout persistent title="Creator Studio" description="Create, publish and manage your productions.">
        <Outlet />
      </StudioLayout>
    </ProtectedCreatorRoute>
  ),
});
