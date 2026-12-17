import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/cinema/$id")({
  beforeLoad: () => {
    throw redirect({ to: "/cinema" });
  },
});
