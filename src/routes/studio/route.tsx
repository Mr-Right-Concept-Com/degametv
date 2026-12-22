import { Outlet, createFileRoute } from "@tanstack/react-router";
import { ProtectedCreatorRoute } from "@/components/auth/ProtectedCreatorRoute";

export const Route = createFileRoute("/studio")({
  component: () => (
    <ProtectedCreatorRoute>
      <Outlet />
    </ProtectedCreatorRoute>
  ),
});
