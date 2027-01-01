import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const root = process.cwd();
const manifestPath = resolve(root, "docs/governance/evidence/live-migration-ledger-reconciliation-2027-01-01.json");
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
  return createHash("sha1")
    .update(Buffer.from(`blob ${bytes.length}`, "utf8"))
    .update(Buffer.from([0]))
    .update(bytes)
    .digest("hex");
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

const records = manifest.records ?? [];
const missing = [];
const duplicateVersions = new Set();
const versions = new Set();
for (const record of records) {
  if (versions.has(record.version)) duplicateVersions.add(record.version);
  versions.add(record.version);
  if ((bySha.get(record.git_blob_sha) ?? []).length === 0) missing.push(record.version);
}
const currentExecutedArchive = resolve(root, "supabase/migrations_legacy_archive/reconciled/2027-01-01/executed");
const currentArchiveFiles = files.filter(file => file.startsWith(currentExecutedArchive + sep));

if (manifest.canonical_project_ref !== "dxijsbbdtwtbwdaajiyn") throw new Error("Manifest project reference is not the canonical live project.");
const expectedLedgerRows = manifest.counts?.ledger_rows;
const expectedAdditionalArchives = manifest.counts?.additional_exact_bodies_archived;
if (!Number.isSafeInteger(expectedLedgerRows) || expectedLedgerRows < 1) throw new Error("Manifest ledger row count is missing or invalid.");
if (records.length !== expectedLedgerRows || versions.size !== expectedLedgerRows) throw new Error(`Expected ${expectedLedgerRows} unique manifest records; found ${records.length} records / ${versions.size} versions.`);
if (!Number.isSafeInteger(expectedAdditionalArchives) || currentArchiveFiles.length !== expectedAdditionalArchives) throw new Error(`Expected ${expectedAdditionalArchives ?? "a valid number of"} exact executed-body archives for the additional live rows; found ${currentArchiveFiles.length}.`);
if (duplicateVersions.size > 0) throw new Error(`Duplicate migration versions: ${[...duplicateVersions].join(", ")}`);
if (missing.length > 0) throw new Error(`Missing exact executed SQL bodies for versions: ${missing.join(", ")}`);

console.log(JSON.stringify({
  canonicalProjectRef: manifest.canonical_project_ref,
  liveLedgerRows: records.length,
  uniqueVersions: versions.size,
  exactExecutedBodyMatches: records.length - missing.length,
  unmatchedExecutedBodies: missing.length,
  priorExecutedBodyArchives: files.filter(file => file.startsWith(resolve(root, "supabase/migrations_legacy_archive/reconciled/2026-12-20/executed") + sep)).length,
  additionalExecutedBodyArchives: currentArchiveFiles.length,
  additionalReviewedDriftDispositions: manifest.review_dispositions?.length ?? 0,
}, null, 2));
