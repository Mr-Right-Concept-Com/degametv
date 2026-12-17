import { createFileRoute } from "@tanstack/react-router";
import { LegacyRouteBridge } from "@/components/routing/LegacyRouteBridge";

export const Route = createFileRoute("/admin/support/knowledgebase")({
  component: () => <LegacyRouteBridge routeKey={"adminSupportKnowledgebase"} />,
});
