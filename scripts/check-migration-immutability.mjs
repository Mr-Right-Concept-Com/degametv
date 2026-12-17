import { execFileSync } from "node:child_process";
import {
  isPermittedMigrationChange,
  parseMigrationDiffLine,
  VERIFIED_MIGRATION_RENAME,
} from "./lib/migration-immutability.mjs";

if (process.argv.includes("--self-test")) {
  const assert = await import("node:assert/strict");
  assert.equal(isPermittedMigrationChange({
    status: "R100",
    paths: [VERIFIED_MIGRATION_RENAME.from, VERIFIED_MIGRATION_RENAME.to],
  }), true);
  for (const change of [
    { status: "R099", paths: [VERIFIED_MIGRATION_RENAME.from, VERIFIED_MIGRATION_RENAME.to] },
    { status: "R100", paths: [VERIFIED_MIGRATION_RENAME.from, "supabase/migrations/other.sql"] },
    { status: "M", paths: [VERIFIED_MIGRATION_RENAME.to] },
    { status: "D", paths: [VERIFIED_MIGRATION_RENAME.from] },
    { status: "A", paths: [VERIFIED_MIGRATION_RENAME.to] },
  ]) assert.equal(isPermittedMigrationChange(change), false);
  assert.deepEqual(parseMigrationDiffLine("R100\\told.sql\\tnew.sql"), {
    status: "R100", paths: ["old.sql", "new.sql"],
  });
  console.log("Migration immutability guard self-tests passed.");
  process.exit(0);
}

let changed;
try {
  changed = execFileSync(
    "git",
    ["diff", "--name-status", "--find-renames=100%", "HEAD^", "HEAD", "--", "supabase/migrations"],
    { encoding: "utf8" },
  ).trim();
} catch {
  console.error("Unable to inspect migration history. CI checkout must include the parent commit (fetch-depth: 0).");
  process.exit(2);
}

const violations = changed
  ? changed.split("\\n").filter(Boolean).map(parseMigrationDiffLine)
    .filter((change) => !change || (change.status !== "A" && !isPermittedMigrationChange(change)))
  : [];

if (violations.length) {
  console.error("Applied migration history is immutable. Only additions and the single verified historical filename reconciliation are permitted.");
  for (const change of violations) {
    console.error(change ? change.status + " " + change.paths.join(" -> ") : "Unparseable migration diff record");
  }
  process.exit(1);
}

const allowedRename = changed
  ? changed.split("\\n").filter(Boolean).map(parseMigrationDiffLine).find(isPermittedMigrationChange)
  : undefined;

if (allowedRename) {
  let previousBlob;
  let currentBlob;
  try {
    previousBlob = execFileSync("git", ["rev-parse", `HEAD^:${VERIFIED_MIGRATION_RENAME.from}`], { encoding: "utf8" }).trim();
    currentBlob = execFileSync("git", ["rev-parse", `HEAD:${VERIFIED_MIGRATION_RENAME.to}`], { encoding: "utf8" }).trim();
  } catch {
    console.error("Unable to verify the approved migration rename against Git blob history.");
    process.exit(2);
  }
  if (previousBlob !== VERIFIED_MIGRATION_RENAME.blobSha || currentBlob !== VERIFIED_MIGRATION_RENAME.blobSha || previousBlob !== currentBlob) {
    console.error("The approved migration rename failed its pinned Git blob identity check.");
    process.exit(1);
  }
  console.log("Verified the single approved migration filename reconciliation; SQL blob is byte-for-byte unchanged.");
}

console.log("Migration immutability guard passed.");
