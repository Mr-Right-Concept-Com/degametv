import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/admin/promo-codes")({
  component: () => <RoutePage page={"adminPromoCodes"} />,
});
