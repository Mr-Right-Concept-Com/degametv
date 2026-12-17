import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/support/")({
  component: () => <LegacyRouteBridge routeKey={"adminSupport"} />,
});
