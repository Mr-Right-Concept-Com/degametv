import { useEffect, Suspense } from "react";
import {
  MemoryRouter,
  Routes,
  Route,
  useLocation as useLegacyLocation,
  useNavigationType,
} from "react-router-dom";
import { useLocation as useTanStackLocation, useRouter } from "@tanstack/react-router";
import { getLegacyRouteDefinition, type LegacyRouteKey } from "./legacy-route-registry";

function LegacyNavigationSync({ outerHref }: { outerHref: string }) {
  const legacyLocation = useLegacyLocation();
  const navigationType = useNavigationType();
  const router = useRouter();

  useEffect(() => {
    const nextHref = `${legacyLocation.pathname}${legacyLocation.search}${legacyLocation.hash}`;
    if (nextHref === outerHref) return;

    void router.navigate({
      to: nextHref as never,
      replace: navigationType === "REPLACE",
      state: legacyLocation.state as never,
    });
  }, [legacyLocation.key, outerHref, navigationType, router]);

  return null;
}

export function LegacyRouteBridge({ routeKey }: { routeKey: LegacyRouteKey }) {
  const location = useTanStackLocation();
  const definition = getLegacyRouteDefinition(routeKey);
  const entry = {
    pathname: location.pathname,
    search: location.searchStr,
    hash: location.hash,
    state: location.state,
  };

  return (
    <MemoryRouter
      key={`${location.href}:${JSON.stringify(location.state)}`}
      initialEntries={[entry]}
    >
      <LegacyNavigationSync outerHref={location.href} />
      <Suspense fallback={<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>}>
        <Routes>
          <Route path={definition.path} element={definition.element} />
        </Routes>
      </Suspense>
    </MemoryRouter>
  );
}
