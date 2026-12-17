import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/apply-filmmaker")({
  beforeLoad: () => {
    throw redirect({ to: "/creator/onboarding" });
  },
});
