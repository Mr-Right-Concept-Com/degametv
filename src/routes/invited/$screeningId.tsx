import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/invited/$screeningId")({
  component: () => <LegacyRouteBridge routeKey={"invited"} />,
});
