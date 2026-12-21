#!/usr/bin/env node
/**
 * Full repository verification runner.
 * Executes every configured project gate and discovers Deno test files.
 * Prints one final PASS/FAIL/SKIP table and exits non-zero on any failure.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const results = [];
const run = (name, command, args, options = {}) => {
  console.log(`\\n>>> ${name}: ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    env: process.env,
    stdio: ["inherit", "pipe", "pipe"],
    timeout: options.timeout ?? 25 * 60 * 1000,
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  const pass = result.status === 0;
  results.push({ name, status: pass ? "PASS" : "FAIL", detail: pass ? "exit 0" : result.error?.message ?? `exit ${result.status ?? "unknown"}` });
  return pass;
};
const skip = (name, detail) => results.push({ name, status: "SKIP", detail });
const walk = (directory) => {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return walk(path);
    return entry.isFile() && /(?:^|[._-])(?:test|spec)\\.(?:ts|tsx|js|mjs)$/.test(entry.name) ? [path] : [];
  });
};
const hasScript = (name) => typeof packageJson.scripts?.[name] === "string";
const bin = (name) => existsSync(join(root, "node_modules", ".bin", name));

for (const name of ["lint", "typecheck", "build", "verify:obi"]) {
  if (hasScript(name)) run(`npm:${name}`, "npm", ["run", name]);
  else skip(`npm:${name}`, "No script is configured.");
}

const denoTests = walk(join(root, "supabase", "functions")).filter((path) => /\\.test\\.ts$|_test\\.ts$/.test(path));
if (denoTests.length && spawnSync("deno", ["--version"], { encoding: "utf8" }).status === 0) {
  for (const path of denoTests) run(`Deno ${relative(root, path)}`, "deno", ["test", "--allow-all", path]);
} else if (!denoTests.length) skip("Deno tests", "No Deno test files discovered under supabase/functions.");
else skip("Deno tests", "Deno executable is not installed.");

if (bin("vitest")) run("Vitest suite", join(root, "node_modules", ".bin", "vitest"), ["run"]);
else skip("Vitest suite", "Vitest is not installed/configured in this repository.");

if (hasScript("test:e2e")) run("Playwright E2E", "npm", ["run", "test:e2e"]);
else skip("Playwright E2E", "No test:e2e script is configured.");

if (spawnSync("supabase", ["--version"], { encoding: "utf8" }).status === 0) {
  run("Supabase migration lint", "supabase", ["db", "lint", "--local"]);
  const sqlTests = walk(join(root, "supabase", "tests")).filter((path) => path.endsWith(".sql"));
  if (sqlTests.length) run("Supabase pgTAP", "supabase", ["test", "db"]);
  else skip("Supabase pgTAP", "No SQL test files discovered under supabase/tests.");
} else {
  skip("Supabase migration lint", "Supabase CLI is not installed or local stack is unavailable.");
  skip("Supabase pgTAP", "Supabase CLI is not installed or local stack is unavailable.");
}

console.log("\\n========== VERIFY:ALL RESULTS ==========");
for (const item of results) console.log(`${item.status.padEnd(5)} | ${item.name} | ${item.detail}`);
const failed = results.filter((item) => item.status === "FAIL");
const skipped = results.filter((item) => item.status === "SKIP");
console.log(`\\nPASS ${results.length - failed.length - skipped.length} / ${results.length - skipped.length} executed; FAIL ${failed.length}; SKIP ${skipped.length}`);
if (failed.length || skipped.length) process.exitCode = 1;
