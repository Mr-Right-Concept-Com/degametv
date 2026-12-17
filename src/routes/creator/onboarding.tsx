import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/creator/onboarding")({
  component: () => <RoutePage page={"creatorOnboarding"} />,
});
