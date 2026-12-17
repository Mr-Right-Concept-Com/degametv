import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/studio/live")({
  component: Outlet,
});
