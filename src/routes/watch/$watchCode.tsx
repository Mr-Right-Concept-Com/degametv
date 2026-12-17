import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/watch/$watchCode")({
  component: () => <LegacyRouteBridge routeKey={"watch"} />,
});
