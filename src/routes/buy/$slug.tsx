import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/buy/$slug")({
  component: () => <LegacyRouteBridge routeKey={"buy"} />,
});
