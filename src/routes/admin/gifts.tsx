import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/gifts")({
  component: () => <LegacyRouteBridge routeKey={"adminGifts"} />,
});
