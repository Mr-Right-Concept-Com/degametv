import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/support/agent")({
  component: () => <LegacyRouteBridge routeKey={"supportAgent"} />,
});
