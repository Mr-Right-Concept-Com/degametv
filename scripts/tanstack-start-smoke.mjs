import { spawn } from "node:child_process";

const port = Number(process.env.SMOKE_PORT ?? 4173);
const origin = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, [".output/server/index.mjs"], {
  env: {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: String(port),
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL ?? "https://smoke-test.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "smoke-test-publishable-key",
    VITE_SUPABASE_PROJECT_ID: process.env.VITE_SUPABASE_PROJECT_ID ?? "smoke-test",
  },
  stdio: "ignore",
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null) {
      throw new Error(`Nitro server exited before becoming ready (code ${child.exitCode}).`);
    }
    try {
      const response = await fetch(origin);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      // The server is still starting.
    }
    await sleep(250);
  }

  if (!ready) throw new Error("Nitro server did not become ready within 15 seconds.");

  for (const path of ["/", "/auth", "/movie/tanstack-ssr-smoke", "/dashboard", "/studio/analytics/smoke"]) {
    const response = await fetch(new URL(path, origin));
    const body = await response.text();
    if (!response.ok) {
      throw new Error(`SSR route ${path} returned ${response.status}: ${body.slice(0, 240)}`);
    }
    if (!body.includes("<html") || !body.includes("DeGame")) {
      throw new Error(`SSR route ${path} did not return the expected DeGame document.`);
    }
  }

  for (const protectedStaticPath of [".output/public/admin/index.html", ".output/public/dashboard/index.html", ".output/public/studio/index.html"]) {
    const { existsSync } = await import("node:fs");
    if (existsSync(protectedStaticPath)) throw new Error(`Protected route was prerendered into a public static file: ${protectedStaticPath}`);
  }

  for (const path of ["/sw.js", "/manifest.webmanifest"]) {
    const response = await fetch(new URL(path, origin));
    if (!response.ok) throw new Error(`PWA asset ${path} returned ${response.status}.`);
  }

  process.stdout.write("TanStack Start SSR routes and PWA assets passed smoke checks.\n");
} finally {
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    sleep(2000),
  ]);
}
