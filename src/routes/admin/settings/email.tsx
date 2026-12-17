import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/admin/settings/email")({
  component: () => <RoutePage page={"adminEmail"} />,
});
