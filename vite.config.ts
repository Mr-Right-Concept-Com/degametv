import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { fileURLToPath } from "node:url";
import { componentTagger } from "lovable-tagger";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import { TanStackNitroPWAPlugin } from "@vite-pwa/tanstack/vite/nitro";

const brandManifest = {
  name: "DeGame — Virtual Cinema",
  short_name: "DeGame",
  description: "Experience exclusive African cinema premieres from anywhere in the world.",
  theme_color: "#ed1c18",
  background_color: "#0f0f0f",
  display: "standalone",
  orientation: "any",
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
      baseURL: "/",
      routeRules: {
        "/": { prerender: true },
      },
    }),
    tanstackStart({
      prerender: {
        enabled: true,
      },
    }),
    react(),
    mode === "development" && componentTagger(),
    TanStackNitroPWAPlugin({
      strategies: "build-sw",
      registerType: "autoUpdate",
      includeAssets: ["robots.txt", "brand/degametv-icon.svg", "brand/degametv-lockup.svg"],
      manifest: brandManifest,
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,ico,png,svg,woff2}"],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/images\.unsplash\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache",
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
}));
