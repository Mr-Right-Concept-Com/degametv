import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/studio/page")({
  component: () => <LegacyRouteBridge routeKey={"studioPage"} />,
});
