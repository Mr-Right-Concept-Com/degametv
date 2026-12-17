import { createFileRoute } from "@tanstack/react-router";
import { LegacyAppBridge } from "@/components/routing/LegacyAppBridge";

export const Route = createFileRoute("/$")({
  component: LegacyAppBridge,
});
