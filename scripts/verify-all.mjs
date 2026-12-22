#!/usr/bin/env node
/**
 * Full repository verification runner.
 * Executes configured project gates, every discovered Deno test and all Playwright E2E specs.
 * Prints a final PASS/FAIL/SKIP table. Missing optional test frameworks are reported as SKIP.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const results = [];
const run = (name, command, args, timeout = 25 * 60 * 1000) => {
  console.log("\n>>> " + name + ": " + command + " " + args.join(" "));
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", env: process.env, stdio: ["inherit", "pipe", "pipe"], timeout });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  const pass = result.status === 0;
  results.push({ name, status: pass ? "PASS" : "FAIL", detail: pass ? "exit 0" : (result.error?.message ?? "exit " + (result.status ?? "unknown")) });
};
const skip = (name, detail) => results.push({ name, status: "SKIP", detail });
const walk = (directory) => {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return walk(path);
    return entry.isFile() ? [path] : [];
  });
};
const hasScript = (name) => typeof packageJson.scripts?.[name] === "string";
const bin = (name) => existsSync(join(root, "node_modules", ".bin", name));

for (const name of ["lint", "typecheck", "build", "verify:obi"]) {
  if (hasScript(name)) run("npm:" + name, "npm", ["run", name]);
  else skip("npm:" + name, "No script is configured.");
}

const denoTests = walk(join(root, "supabase", "functions")).filter((path) => path.endsWith(".test.ts") || path.endsWith("_test.ts"));
if (!denoTests.length) skip("Deno tests", "No Deno test files discovered under supabase/functions.");
else if (spawnSync("deno", ["--version"], { encoding: "utf8" }).status === 0) {
  for (const path of denoTests) run("Deno " + relative(root, path), "deno", ["test", "--allow-all", path]);
} else skip("Deno tests", "Deno executable is not installed.");

// The repository's TypeScript unit files use node:test (not Vitest imports).
// Execute every discovered Node test file with the installed tsx loader instead
// of silently skipping the suite because Vitest is not a declared dependency.
const nodeTests = [
  ...walk(join(root, "src", "server")),
  ...walk(join(root, "tests")),
  ...walk(join(root, "supabase", "functions", "_shared")),
].filter((path) => path.endsWith(".test.ts") || path.endsWith(".test.mjs"))
 .filter((path) => !path.includes(join("supabase", "functions")) || path.includes(join("supabase", "functions", "_shared")));
if (nodeTests.length) {
  run("Node TypeScript unit tests", "npx", ["tsx", "--test", ...nodeTests.map(path => relative(root, path))]);
} else skip("Node TypeScript unit tests", "No Node test-runner files were discovered.");
if (bin("vitest")) run("Vitest suite", join(root, "node_modules", ".bin", "vitest"), ["run"]);
else skip("Vitest-native suite", "No Vitest dependency is declared; repository TypeScript unit tests are executed above with node:test/tsx.");

if (hasScript("test:e2e")) run("Playwright E2E", "npm", ["run", "test:e2e"]);
else skip("Playwright E2E", "No test:e2e script is configured.");

if (spawnSync("supabase", ["--version"], { encoding: "utf8" }).status === 0) {
  run("Supabase migration lint", "supabase", ["db", "lint", "--local"]);
  const sqlTests = walk(join(root, "supabase", "tests")).filter((path) => path.endsWith(".sql"));
  // Supabase test db expects pgTAP output. Contract/behavior SQL files without
  // an explicit plan and finish() are not pgTAP suites and must not be passed.
  const tapTests = sqlTests.filter((path) => {
    const source = readFileSync(path, "utf8");
    return /\b(?:plan|no_plan)\s*\(/i.test(source) && /\bfinish\s*\(/i.test(source);
  });
  if (tapTests.length) {
    run("Supabase pgTAP", "supabase", ["test", "db", ...tapTests]);
  } else skip("Supabase pgTAP", "No pgTAP files with plan/no_plan and finish() were discovered under supabase/tests.");
} else {
  skip("Supabase migration lint", "Supabase CLI is not installed or local stack is unavailable.");
  skip("Supabase pgTAP", "Supabase CLI is not installed or local stack is unavailable.");
}

console.log("\n========== VERIFY:ALL RESULTS ==========");
for (const item of results) console.log(item.status.padEnd(5) + " | " + item.name + " | " + item.detail);
const failed = results.filter((item) => item.status === "FAIL");
const skipped = results.filter((item) => item.status === "SKIP");
console.log("\nPASS " + (results.length - failed.length - skipped.length) + " / " + (results.length - skipped.length) + " executed; FAIL " + failed.length + "; SKIP " + skipped.length);
if (failed.length) process.exitCode = 1;
