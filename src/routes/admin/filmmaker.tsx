import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/admin/filmmaker")({
  component: () => <RoutePage page={"adminFilmmaker"} />,
});
