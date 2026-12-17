import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/reset-password")({
  component: () => <LegacyRouteBridge routeKey={"resetPassword"} />,
});
