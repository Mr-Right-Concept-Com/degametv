import type { ReactNode } from "react";
import {
  Outlet,
  createRootRoute,
  HeadContent,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import "@/index.css";
import { AppProviders } from "@/components/routing/AppProviders";
import { ReleaseDomainRouter } from "@/components/domains/ReleaseDomainRouter";
import { MainLayout } from "@/components/layout/MainLayout";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "DeGame — Entertainment, Live & Creator Experiences" },
      { name: "description", content: "Discover live experiences, films, series and creator communities. Watch, connect and create in one destination." },
      { name: "author", content: "DeGame" },
      { name: "keywords", content: "entertainment, live streaming, films, series, creators, communities, events, premieres, memberships" },
      { name: "theme-color", content: "#090909" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { property: "og:title", content: "DeGame — Entertainment, Live & Creator Experiences" },
      { property: "og:description", content: "Discover live experiences, films, series and creator communities. Watch, connect and create in one destination." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1200&h=630&fit=crop" },
      { property: "og:site_name", content: "DeGame" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "DeGame — Entertainment, Live & Creator Experiences" },
      { name: "twitter:description", content: "Discover live experiences, films, series and creator communities. Watch, connect and create in one destination." },
      { name: "twitter:image", content: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1200&h=630&fit=crop" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/brand/degametv-icon.svg" },
      { rel: "apple-touch-icon", href: "/brand/degametv-icon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const isStudio = pathname === "/studio" || pathname.startsWith("/studio/");
  const isStandalone = ["/auth", "/sign-in", "/sign-up", "/reset-password", "/admin", "/checkout", "/payment/return"].some(path => pathname === path || pathname.startsWith(path + "/"));
  return (
    <RootDocument>
      <AppProviders>
        <ReleaseDomainRouter />
        <MainLayout persistent chromeVisible={!isStudio && !isStandalone} showFooter={!isStandalone && !isStudio}>
          <Outlet />
        </MainLayout>
      </AppProviders>
    </RootDocument>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
