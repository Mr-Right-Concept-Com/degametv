import { Suspense } from "react";
import { getRoutePageElement, type RoutePageKey } from "./route-page-elements";

/** Renders a lazy page element inside a TanStack file route. */
export function RoutePage({ page }: { page: RoutePageKey }) {
  return (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      {getRoutePageElement(page)}
    </Suspense>
  );
}
