import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/live/watch/$streamId")({
  component: () => <RoutePage page={"liveWatch"} />,
});
