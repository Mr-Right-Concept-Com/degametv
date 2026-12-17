import { useEffect } from "react";
import {
  MemoryRouter,
  useLocation as useLegacyLocation,
  useNavigationType,
} from "react-router-dom";
import {
  useLocation as useTanStackLocation,
  useRouter,
} from "@tanstack/react-router";
import App from "@/App";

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
  }, [
    legacyLocation.key,
    outerHref,
    navigationType,
    router,
  ]);

  return null;
}

/**
 * Transitional route adapter: TanStack Start owns the document, SSR request and
 * browser URL. The existing React Router page tree runs in memory while its
 * navigation is mirrored into TanStack, preserving every existing page and guard
 * during the incremental file-route conversion.
 */
export function LegacyAppBridge() {
  const location = useTanStackLocation();
  const outerHref = location.href;
  const entry = {
    pathname: location.pathname,
    search: location.searchStr,
    hash: location.hash,
    state: location.state,
  };

  return (
    <MemoryRouter
      key={`${outerHref}:${JSON.stringify(location.state)}`}
      initialEntries={[entry]}
    >
      <LegacyNavigationSync outerHref={outerHref} />
      <App />
    </MemoryRouter>
  );
}
