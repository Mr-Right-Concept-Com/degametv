import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/screenings")({
  component: () => <LegacyRouteBridge routeKey={"adminScreenings"} />,
});
