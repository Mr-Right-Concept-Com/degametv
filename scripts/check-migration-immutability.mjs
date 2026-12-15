import { execFileSync } from "node:child_process";

let changed;
try {
  changed = execFileSync(
    "git",
    ["diff", "--name-status", "HEAD^", "HEAD", "--", "supabase/migrations"],
    { encoding: "utf8" },
  ).trim();
} catch {
  console.error("Unable to inspect migration history. CI checkout must include the parent commit (fetch-depth: 0).");
  process.exit(2);
}

const violations = changed
  ? changed.split("\n").filter(Boolean).map((line) => line.split("\t")).filter(([status]) => status !== "A")
  : [];

if (violations.length) {
  console.error("Applied migration history is immutable. Do not modify, delete or rename existing migration files.");
  for (const [status, ...paths] of violations) {
    console.error(status + " " + paths.join(" -> "));
  }
  process.exit(1);
}

console.log("Migration immutability guard passed: this commit only adds new migration files or leaves history unchanged.");
