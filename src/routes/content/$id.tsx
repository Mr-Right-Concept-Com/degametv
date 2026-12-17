import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/content/$id")({
  component: () => <LegacyRouteBridge routeKey={"content"} />,
});
