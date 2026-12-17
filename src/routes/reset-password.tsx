import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/reset-password")({
  component: () => <RoutePage page={"resetPassword"} />,
});
