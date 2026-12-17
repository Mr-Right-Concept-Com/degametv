import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/studio/movies")({
  component: () => <RoutePage page={"studioMovies"} />,
});
