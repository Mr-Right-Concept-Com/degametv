import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { fileURLToPath } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import { TanStackNitroPWAPlugin } from "@vite-pwa/tanstack/vite/nitro";

const brandManifest = {
  name: "DeGame — Virtual Cinema",
  short_name: "DeGame",
  description: "Experience exclusive African cinema premieres from anywhere in the world.",
  theme_color: "#ed1c18",
  background_color: "#0f0f0f",
  display: "standalone" as const,
  orientation: "any" as const,
  start_url: "/",
  scope: "/",
  icons: [
    { src: "/brand/degametv-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" },
  ],
};

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    nitro({
      // Keep the existing portable Nitro/TanStack Start architecture, but emit
      // a Cloudflare Workers module instead of a Node/Vercel server bundle.
      preset: "cloudflare_module",
      baseURL: "/",
      output: { dir: "dist" },
      routeRules: {
        "/": { prerender: true },
      },
      cloudflare: {
        wrangler: {
          name: "degame-site",
          compatibility_date: "2026-12-22",
          routes: [
            { pattern: "degametv.com/*", zone_name: "degametv.com" },
            { pattern: "www.degametv.com/*", zone_name: "degametv.com" },
          ],
          observability: { enabled: true },
        },
      },
    }),
    tanstackStart({
      prerender: {
        enabled: true,
        autoStaticPathsDiscovery: false,
        crawlLinks: false,
        filter: ({ path }) => path === "/",
      },
      pages: [
        {
          path: "/",
          prerender: { enabled: true },
        },
      ],
    }),
    react(),
    TanStackNitroPWAPlugin({
      strategies: "build-sw",
      registerType: "autoUpdate",
      includeAssets: ["robots.txt", "brand/degametv-icon.svg", "brand/degametv-lockup.svg"],
      manifest: brandManifest,
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      buildSW: {
        swSrc: "src/sw.ts",
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
}));
