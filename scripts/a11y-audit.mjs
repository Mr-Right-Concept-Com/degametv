import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const loadModule = createRequire(import.meta.url);
const axePath = loadModule.resolve("axe-core/axe.min.js");
const auditPort = Number(process.env.DEGAME_A11Y_PORT ?? 4174);
const baseURL = process.env.DEGAME_A11Y_BASE_URL ?? "http://127.0.0.1:" + auditPort;
const ownsServer = !process.env.DEGAME_A11Y_BASE_URL;
const routes = ["/", "/cinema", "/start", "/auth", "/contact", "/terms", "/privacy", "/faq"];
let server;
let browser;

try {
  if (ownsServer) {
    server = spawn("npx", ["wrangler", "dev", "--config", "dist/server/wrangler.json", "--ip", "127.0.0.1", "--port", String(auditPort)], { stdio: "ignore", env: process.env });
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      try { const response = await fetch(baseURL); if (response.ok) { ready = true; break; } } catch { /* preview is starting */ }
      await delay(500);
    }
    if (!ready) throw new Error("Local preview did not become ready at " + baseURL);
  }

  browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const failures = [];
  for (const route of routes) {
    const response = await page.goto(new URL(route, baseURL).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
    if (!response || response.status() >= 500) {
      failures.push({ route, issue: "HTTP " + (response?.status() ?? "no response") });
      continue;
    }
    await page.waitForTimeout(1500); // allow the public branding registry and theme tokens to hydrate
    await page.addScriptTag({ path: axePath });
    const result = await page.evaluate(async () => window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    }));
    const serious = result.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
    for (const item of serious) failures.push({ route, id: item.id, impact: item.impact, description: item.description, nodes: item.nodes.map((node) => ({ target: node.target, html: node.html, summary: node.failureSummary })) });
    console.log(`${route}: ${result.violations.length} violations (${serious.length} serious/critical), ${result.passes.length} checks passed`);
  }
  if (failures.length) {
    console.error(JSON.stringify(failures, null, 2));
    process.exitCode = 1;
  } else {
    console.log(`PASS accessibility audit: ${routes.length} routes, zero serious/critical WCAG A/AA violations.`);
  }
} finally {
  await browser?.close();
  if (server && !server.killed) server.kill("SIGTERM");
}
