import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const EventInviteAccept = lazy(() => import("@/pages/EventInviteAccept"));

export const Route = createFileRoute("/event-invite/accept")({
  component: () => (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      <EventInviteAccept />
    </Suspense>
  ),
});
