import test from "node:test";
import assert from "node:assert/strict";
import {
  isPermittedMigrationChange,
  parseMigrationDiffLine,
  VERIFIED_MIGRATION_RENAME,
} from "../../scripts/lib/migration-immutability.mjs";

test("permits only the exact byte-identical historical migration rename", () => {
  assert.equal(isPermittedMigrationChange({
    status: "R100",
    paths: [VERIFIED_MIGRATION_RENAME.from, VERIFIED_MIGRATION_RENAME.to],
  }), true);
});

test("rejects modified, deleted, partial rename and alternate rename cases", () => {
  const invalid = [
    ["R099", VERIFIED_MIGRATION_RENAME.from, VERIFIED_MIGRATION_RENAME.to],
    ["R100", VERIFIED_MIGRATION_RENAME.from, "supabase/migrations/other.sql"],
    ["M", VERIFIED_MIGRATION_RENAME.to],
    ["D", VERIFIED_MIGRATION_RENAME.from],
    ["A", VERIFIED_MIGRATION_RENAME.to],
    ["R100", "supabase/migrations/another.sql", VERIFIED_MIGRATION_RENAME.to],
  ];
  for (const [status, ...paths] of invalid) {
    assert.equal(isPermittedMigrationChange({ status, paths }), false);
  }
});

test("parses Git name-status rename records without losing either path", () => {
  assert.deepEqual(parseMigrationDiffLine("R100\\told.sql\\tnew.sql"), {
    status: "R100",
    paths: ["old.sql", "new.sql"],
  });
});
