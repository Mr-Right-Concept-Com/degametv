import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/event-invite/")({
  component: () => <LegacyRouteBridge routeKey={"notFound"} />,
});
