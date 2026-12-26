import { spawn } from "node:child_process";

const port = Number(process.env.SMOKE_PORT ?? 4173);
const origin = `http://127.0.0.1:${port}`;
// TanStack Start is built for the Cloudflare Worker runtime. Starting its
// server bundle directly with Node fails on cloudflare: imports; smoke it
// through Wrangler's local Worker runtime, matching the preview command.
const child = spawn("npx", [
  "wrangler", "dev", "--config", "dist/server/wrangler.json",
  "--ip", "127.0.0.1", "--port", String(port),
], {
  env: {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: String(port),
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL ?? "https://smoke-test.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "smoke-test-publishable-key",
    VITE_SUPABASE_PROJECT_ID: process.env.VITE_SUPABASE_PROJECT_ID ?? "smoke-test",
  },
  stdio: ["ignore", "pipe", "pipe"],
  // Keep Wrangler and its workerd descendants in one process group so CI can
  // reliably terminate the whole preview server after the smoke checks.
  detached: process.platform !== "win32",
});
const serverOutput = [];
const captureServerOutput = (stream) => stream.on("data", (chunk) => {
  serverOutput.push(chunk.toString());
  while (serverOutput.join("").length > 8000) serverOutput.shift();
});
captureServerOutput(child.stdout);
captureServerOutput(child.stderr);
let spawnError = null;
child.on("error", (error) => { spawnError = error; });
const serverOutputTail = () => serverOutput.join("").slice(-8000).trim();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (spawnError) throw new Error(`Nitro server failed to spawn: ${spawnError.message}`);
    if (child.exitCode !== null) {
      throw new Error(`Nitro server exited before becoming ready (code ${child.exitCode}).\n${serverOutputTail()}`);
    }
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(1000) });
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

  const routeSmokePaths = [
    "/", "/cinema", "/cinema/ssr-smoke", "/movie/ssr-smoke", "/content/ssr-smoke", "/live", "/creators", "/creator/ssr-smoke",
    "/auth", "/start", "/creator/onboarding", "/production", "/reset-password",
    "/refund-policy", "/terms", "/privacy", "/faq", "/contact", "/producers",
    "/apply-filmmaker", "/buy/ssr-smoke", "/watch/ssr-smoke", "/live/watch/ssr-smoke",
    "/live/claim", "/payment/return", "/event-invite/accept", "/invited/ssr-smoke",
    "/tickets", "/dashboard", "/support", "/support/agent", "/filmmaker",
    "/studio", "/studio/page", "/studio/create", "/studio/movies", "/studio/submit",
    "/studio/screenings", "/studio/earnings", "/studio/analytics",
    "/studio/analytics/ssr-smoke", "/studio/live", "/studio/live/manage", "/studio/live/destinations", "/studio/live/targets",
    "/studio/team", "/studio/profile", "/studio/fan-blast",
    "/admin", "/admin/users", "/admin/screenings", "/admin/tickets",
    "/admin/promo-codes", "/admin/sales", "/admin/payouts", "/admin/gifts",
    "/admin/support", "/admin/support/knowledgebase", "/admin/godmode",
    "/admin/filmmaker", "/admin/filmmaker-applications", "/admin/studio-applications",
    "/admin/settings", "/admin/settings/payment-gateways", "/admin/settings/email",
    "/admin/settings/branding", "/admin/settings/brand-profiles",
    "/admin/settings/verification",
  ];

  for (const path of routeSmokePaths) {
    const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(8000) });
    const body = await response.text();
    if (!response.ok) {
      throw new Error(`SSR route ${path} returned ${response.status}: ${body.slice(0, 240)}`);
    }
    if (!body.includes("<html") || !body.includes("DeGame")) {
      throw new Error(`SSR route ${path} did not return the expected DeGame document.`);
    }
  }

  for (const protectedStaticPath of ["dist/public/admin/index.html", "dist/public/dashboard/index.html", "dist/public/studio/index.html"]) {
    const { existsSync } = await import("node:fs");
    if (existsSync(protectedStaticPath)) throw new Error(`Protected route was prerendered into a public static file: ${protectedStaticPath}`);
  }

  for (const path of ["/sw.js", "/manifest.webmanifest"]) {
    const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`PWA asset ${path} returned ${response.status}.`);
  }

  process.stdout.write("TanStack Start SSR routes and PWA assets passed smoke checks.\n");
} finally {
  const waitForExit = () => new Promise((resolve) => {
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once("exit", resolve);
  });
  const signalServer = (signal) => {
    try {
      if (process.platform !== "win32" && child.pid) process.kill(-child.pid, signal);
      else child.kill(signal);
    } catch (error) {
      if (error?.code !== "ESRCH") throw error;
    }
  };

  signalServer("SIGTERM");
  const exited = await Promise.race([
    waitForExit().then(() => true),
    sleep(2000).then(() => false),
  ]);
  if (!exited) {
    signalServer("SIGKILL");
    await Promise.race([waitForExit(), sleep(1000)]);
  }
}
