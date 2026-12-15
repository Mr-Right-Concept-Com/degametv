import { createHash } from "node:crypto";
import { readdir, readFile, appendFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const migrationsDirectory = resolve(fileURLToPath(new URL("../supabase/migrations/", import.meta.url)));
const files = (await readdir(migrationsDirectory)).filter((name) => name.endsWith(".sql")).sort();

function normalizeSql(source) {
  return source
    .replace(/\/\*([^*]|\*+[^*/])*\*+\//g, "")
    .replace(/--[^\r\n]*/g, "")
    .replace(/\s+/g, "")
    .replace(/;/g, "");
}

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

const rows = [];
for (const name of files) {
  const source = await readFile(resolve(migrationsDirectory, name), "utf8");
  rows.push({
    name,
    version_prefix: name.slice(0, 14),
    bytes: Buffer.byteLength(source, "utf8"),
    raw_sha256: sha256(source),
    normalized_sha256: sha256(normalizeSql(source)),
  });
}

const prefixCounts = new Map();
for (const row of rows) prefixCounts.set(row.version_prefix, (prefixCounts.get(row.version_prefix) ?? 0) + 1);
const duplicatePrefixes = [...prefixCounts.entries()].filter(([, count]) => count > 1).map(([prefix, count]) => ({ prefix, count }));

const manifest = {
  schema: "degame-migration-content-inventory-v1",
  generated_at: new Date().toISOString(),
  local_file_count: rows.length,
  duplicate_prefixes: duplicatePrefixes,
  files: rows,
};

console.log("DEGAME_MIGRATION_CONTENT_INVENTORY_BEGIN");
console.log(JSON.stringify(manifest));
console.log("DEGAME_MIGRATION_CONTENT_INVENTORY_END");

if (process.env.GITHUB_STEP_SUMMARY) {
  const summary = [
    "## DeGame migration content inventory",
    "",
    "Local SQL files: " + rows.length,
    "Duplicate timestamp prefixes: " + duplicatePrefixes.length,
    duplicatePrefixes.length
      ? duplicatePrefixes.map((item) => "- " + item.prefix + " (" + item.count + " files)").join("\n")
      : "- None",
    "",
    "Full raw and normalized SHA-256 manifest is emitted between the migration inventory markers in this job log.",
  ].join("\n");
  await appendFile(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
}
