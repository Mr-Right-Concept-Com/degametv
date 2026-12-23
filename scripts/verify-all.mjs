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
¶»§q«^