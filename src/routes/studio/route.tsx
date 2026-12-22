import { Outlet, createFileRoute } from "@tanstack/react-router";
import { ProtectedCreatorRoute } from "@/components/auth/ProtectedCreatorRoute";
import { StudioLayout } from "@/components/studio/StudioLayout";

export const Route = createFileRoute("/studio")({
  component: () => (
    <ProtectedCreatorRoute>
      <StudioLayout persistent title="Creator Studio" description="Create, publish and manage your productions.">
        <Outlet />
      </StudioLayout>
    </ProtectedCreatorRoute>
  ),
});
