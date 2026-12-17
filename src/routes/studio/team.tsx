import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/studio/team")({
  component: () => <LegacyRouteBridge routeKey={"studioTeam"} />,
});
