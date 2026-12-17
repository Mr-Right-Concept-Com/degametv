import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/users")({
  component: () => <LegacyRouteBridge routeKey={"adminUsers"} />,
});
