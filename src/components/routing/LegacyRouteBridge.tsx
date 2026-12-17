import { Suspense } from "react";
import { getLegacyRouteDefinition, type LegacyRouteKey } from "./legacy-route-registry";

/**
 * Temporary route-content adapter.
 *
 * URL matching, navigation, history and route parameters are owned by
 * TanStack Router. This component only renders the existing page element
 * while page modules are moved into their final file-route modules.
 */
export function LegacyRouteBridge({ routeKey }: { routeKey: LegacyRouteKey }) {
  const definition = getLegacyRouteDefinition(routeKey);
  return (
    <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
      {definition.element}
    </Suspense>
  );
}
