import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const root = process.cwd();
const manifestPath = resolve(root, "docs/governance/evidence/live-migration-ledger-reconciliation-2026-12-20.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

function walk(directory) {
  const result = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...walk(absolute));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".sql")) result.push(absolute);
  }
  return result;
}

function gitBlobSha(bytes) {
  const header = Buffer.from(`blob ${bytes.length}\0`, "utf8");
  return createHash("sha1").update(header).update(bytes).digest("hex");
}

const migrationRoots = [
  resolve(root, "supabase/migrations"),
  resolve(root, "supabase/migrations_legacy_archive"),
];
const files = migrationRoots.flatMap(walk);
const bySha = new Map();
for (const file of files) {
  const digest = gitBlobSha(readFileSync(file));
  const paths = bySha.get(digest) ?? [];
  paths.push(relative(root, file).split(sep).join("/"));
  bySha.set(digest, paths);
}

const missing = [];
for (const record of manifest.records ?? []) {
  const matches = bySha.get(record.git_blob_sha) ?? [];
  if (matches.length === 0) missing.push(record.version);
}
const executedArchiveRoot = resolve(root, "supabase/migrations_legacy_archive/reconciled/2026-12-20/executed");
const executedArchiveFiles = files.filter(file => file.startsWith(executedArchiveRoot + sep));
const reviewCount = manifest.review_dispositions?.length ?? 0;

if (manifest.records?.length !== 283) throw new Error(`Expected 283 canonical migration ledger rows; found ${manifest.records?.length ?? 0}.`);
if (reviewCount !== 32) throw new Error(`Expected 32 reviewed token-different migration dispositions; found ${reviewCount}.`);
if (executedArchiveFiles.length !== 75) throw new Error(`Expected 75 exact executed-body archives; found ${executedArchiveFiles.length}.`);
if (missing.length > 0) throw new Error(`Missing exact executed SQL body for versions: ${missing.join(", ")}`);

console.log(JSON.stringify({
  canonicalLedgerRows: manifest.records.length,
  exactExecutedBodyMatches: manifest.records.length - missing.length,
  unmatchedExecutedBodies: missing.length,
  tokenDifferentReviewDispositions: reviewCount,
  exactExecutedBodyArchivesAdded: executedArchiveFiles.length,
}, null, 2));
