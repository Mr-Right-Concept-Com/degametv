import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/settings/verification")({
  component: () => <LegacyRouteBridge routeKey={"adminVerification"} />,
});
