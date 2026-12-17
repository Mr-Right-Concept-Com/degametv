import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/filmmaker")({
  beforeLoad: () => {
    throw redirect({ to: "/creator/onboarding" });
  },
});
