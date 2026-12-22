import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/routing/router-compat";

export const Route = createFileRoute("/live/")({
  component: () => <Navigate to="/cinema?type=live" replace />,
});
