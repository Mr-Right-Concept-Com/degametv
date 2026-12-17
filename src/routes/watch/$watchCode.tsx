import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/watch/$watchCode")({
  component: () => <RoutePage page={"watch"} />,
});
