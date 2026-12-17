import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/filmmaker")({
  component: () => <RoutePage page={"filmmaker"} />,
});
