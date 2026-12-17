import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/payment/return")({
  component: () => <RoutePage page={"paymentReturn"} />,
});
