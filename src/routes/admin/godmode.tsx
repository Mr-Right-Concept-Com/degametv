import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/godmode")({
  component: () => <LegacyRouteBridge routeKey={"adminGodmode"} />,
});
