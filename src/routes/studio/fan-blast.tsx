import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/studio/fan-blast")({
  component: () => <LegacyRouteBridge routeKey={"studioFanBlast"} />,
});
