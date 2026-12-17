import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/content/$id")({
  component: () => <RoutePage page={"content"} />,
});
