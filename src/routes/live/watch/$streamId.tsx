import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/live/watch/$streamId")({
  component: () => <LegacyRouteBridge routeKey={"liveWatch"} />,
});
