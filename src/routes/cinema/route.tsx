import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/cinema")({
  component: Outlet,
});
