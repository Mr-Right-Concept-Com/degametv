import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/promo-codes")({
  component: () => <LegacyRouteBridge routeKey={"adminPromoCodes"} />,
});
