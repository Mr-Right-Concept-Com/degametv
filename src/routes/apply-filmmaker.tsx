import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/apply-filmmaker")({
  component: () => <RoutePage page={"applyFilmmaker"} />,
});
