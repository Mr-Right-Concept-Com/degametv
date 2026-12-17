import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/event-invite/accept")({
  component: () => <LegacyRouteBridge routeKey={"eventInviteAccept"} />,
});
