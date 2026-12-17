import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/payouts")({
  component: () => <LegacyRouteBridge routeKey={"adminPayouts"} />,
});
