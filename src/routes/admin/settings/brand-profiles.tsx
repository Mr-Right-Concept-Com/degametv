import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/settings/brand-profiles")({
  component: () => <LegacyRouteBridge routeKey={"adminBrandProfiles"} />,
});
