import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "@/components/routing/RoutePage";

export const Route = createFileRoute("/studio/live/manage")({
  component: () => <RoutePage page={"studioLiveManage"} />,
});
