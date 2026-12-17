import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/event-invite/accept")({
  component: () => <RoutePage page={"eventInviteAccept"} />,
});
