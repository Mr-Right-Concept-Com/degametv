#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const MIGRATIONS_DIR = path.resolve("supabase/migrations");
const OUTPUT = path.resolve("a2-local-migration-hashes.json");
const EXPECTED_COUNT = 278;

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function normalizeSql(bytes) {
  let sql = bytes.toString("utf8");
  if (sql.charCodeAt(0) === 0xfeff) sql = sql.slice(1);
  sql = sql.replace(/\r\n?/g, "\n");
  sql = sql.replace(/\n+$/g, "");
  return Buffer.from(sql, "utf8");
}

const names = (await readdir(MIGRATIONS_DIR, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, "en"));

if (names.length !== EXPECTED_COUNT) {
  throw new Error(`Expected exactly ${EXPECTED_COUNT} SQL migrations; found ${names.length}. Refusing to produce a partial manifest.`);
}

const entries = [];
for (const name of names) {
  const filePath = path.join(MIGRATIONS_DIR, name);
  const raw = await readFile(filePath);
  const timestamp = name.match(/^(\d{14})/)?.[1] ?? null;
  entries.push({
    path: `supabase/migrations/${name}`,
    name,
    timestamp,
    byte_size: raw.length,
    raw_sha256: sha256(raw),
    normalized_sql_sha256: sha256(normalizeSql(raw))
  });
}

const groups = new Map();
for (const entry of entries) {
  if (!entry.timestamp) continue;
  const group = groups.get(entry.timestamp) ?? [];
  group.push(entry.name);
  groups.set(entry.timestamp, group);
}
const duplicateTimestampGroups = [...groups.entries()]
  .filter(([, files]) => files.length > 1)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([timestamp, files]) => ({ timestamp, files }));

const output = {
  schema_version: 1,
  generated_at: new Date().toISOString(),
  repository: process.env.GITHUB_REPOSITORY ?? "unknown",
  commit: process.env.GITHUB_SHA ?? "unknown",
  expected_file_count: EXPECTED_COUNT,
  actual_file_count: entries.length,
  normalization: [
    "Decode SQL bytes as UTF-8.",
    "Remove one leading UTF-8 BOM if present.",
    "Convert CRLF and standalone CR line endings to LF.",
    "Remove terminal LF characters only.",
    "Preserve comments, internal whitespace, semicolons, SQL literals, and all other content.",
    "Compute normalized_sql_sha256 as SHA-256 of the resulting UTF-8 bytes."
  ],
  raw_hash_definition: "raw_sha256 is SHA-256 over the original file bytes without normalization.",
  entries,
  duplicate_timestamp_groups: duplicateTimestampGroups
};

await writeFile(OUTPUT, JSON.stringify(output, null, 2) + "\n", "utf8");
console.log(JSON.stringify({
  output: path.basename(OUTPUT),
  file_count: entries.length,
  duplicate_timestamp_groups: duplicateTimestampGroups
}, null, 2));
