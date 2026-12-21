import type { Route as CreatorSlugRoute } from "../routes/creator/$slug";
import type { Route as RootRoute } from "../routes/__root";

declare module "@tanstack/react-router" {
  interface FileRoutesByPath {
    "/creator/$slug": {
      id: "/creator/$slug";
      path: "/creator/$slug";
      fullPath: "/creator/$slug";
      preLoaderRoute: typeof CreatorSlugRoute;
      parentRoute: typeof RootRoute;
    };
  }
}
