import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/settings/payment-gateways")({
  component: () => <LegacyRouteBridge routeKey={"adminPaymentGateways"} />,
});
