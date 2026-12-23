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
      { title: "DeGame â€” Virtual Cinema" },
      { name: "description", content: "Experience exclusive African cinema premieres from anywhere in the world." },
      { name: "author", content: "DeGame" },
      { name: "keywords", content: "Nollywood, African movies, Nigerian films, streaming, virtual cinema, African series, live events, premieres" },
      { name: "theme-color", content: "#090909" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { property: "og:title", content: "DeGame â€” Virtual Cinema" },
      { property: "og:description", content: "Experience exclusive African cinema premieres from anywhere in the world." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1200&h=630&fit=c¶»§q«^