import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/buy/$slug")({
  component: () => <RoutePage page={"buy"} />,
});
