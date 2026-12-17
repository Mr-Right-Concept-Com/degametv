import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/filmmaker")({
  component: () => <LegacyRouteBridge routeKey={"filmmaker"} />,
});
