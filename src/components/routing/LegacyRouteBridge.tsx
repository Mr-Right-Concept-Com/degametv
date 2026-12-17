import { Suspense } from "react";
import { getRoutePageElement, type RoutePageKey } from "./route-page-elements";

/**
 * Transitional page renderer. TanStack file routes own all URL matching,
 * navigation, parameters, search state and browser history. This component
 * only lazy-renders the page element associated with a file route.
 */
export function LegacyRouteBridge({ routeKey }: { routeKey: RoutePageKey }) {
  return (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      {getRoutePageElement(routeKey)}
    </Suspense>
  );
}
