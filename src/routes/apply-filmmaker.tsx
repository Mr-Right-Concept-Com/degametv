import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/apply-filmmaker")({
  component: () => <LegacyRouteBridge routeKey={"applyFilmmaker"} />,
});
