import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/cinema/")({
  component: () => <LegacyRouteBridge routeKey={"cinema"} />,
});
