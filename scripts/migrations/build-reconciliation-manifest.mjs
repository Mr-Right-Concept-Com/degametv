import { createHash } from 'node:crypto';
import { readdir, readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const migrationsDir = path.join(root, 'supabase/migrations');
const reconciliationDir = path.join(root, 'supabase/reconciliation');
const ledger = JSON.parse(await readFile(path.join(reconciliationDir, 'remote-ledger-snapshot.json'), 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
const normalize = value => Buffer.from(value.toString('utf8').replace(/\r\n/g, '\n').replace(/\n$/, ''), 'utf8');
const git = (args, label) => {
  const result = spawnSync('git', args, { cwd: root, encoding: 'buffer', maxBuffer: 128 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(label + ': ' + result.stderr.toString('utf8'));
  return result.stdout;
};
const localNames = (await readdir(migrationsDir)).filter(name => name.endsWith('.sql')).sort();
const local = [];
for (const file of localNames) {
  const bytes = await readFile(path.join(migrationsDir, file));
  const match = file.match(/^(\d+)_([\s\S]+)\.sql$/);
  local.push({ file, version: match?.[1] ?? null, name: match?.[2] ?? null, raw_sha256: hash(bytes), normalized_sql_sha256: hash(normalize(bytes)) });
}

// Inspect every historical migration blob reachable from the checked-out Git history.
// Blob identity and both content fingerprints are retained; filenames are never evidence of equivalence.
const historyLines = git(['rev-list', '--objects', '--all', '--', 'supabase/migrations'], 'Enumerate historical migration blobs').toString('utf8').trim().split('\n').filter(Boolean);
const historicalByBlob = new Map();
for (const line of historyLines) {
  const match = line.match(/^([0-9a-f]{40,64})\s+(.+)$/);
  if (!match || !match[2].endsWith('.sql')) continue;
  const [, blob, file] = match;
  if (historicalByBlob.has(blob)) continue;
  const bytes = git(['cat-file', 'blob', blob], 'Read historical blob ' + blob);
  historicalByBlob.set(blob, { blob, file, raw_sha256: hash(bytes), normalized_sql_sha256: hash(normalize(bytes)) });
}
const historical = [...historicalByBlob.values()];
const entries = ledger.records.map(record => {
  const fingerprint = record.statements_sha256;
  const current = local.filter(item => item.raw_sha256 === fingerprint || item.normalized_sql_sha256 === fingerprint);
  const past = historical.filter(item => item.raw_sha256 === fingerprint || item.normalized_sql_sha256 === fingerprint);
  const all = new Map();
  for (const item of [...current.map(x => ({ ...x, source: 'current' })), ...past.map(x => ({ ...x, source: 'history' }))]) {
    const key = item.raw_sha256 + ':' + item.normalized_sql_sha256;
    const existing = all.get(key) ?? { ...item, paths: [] };
    existing.paths.push(item.source + ':' + item.file);
    all.set(key, existing);
  }
  const matches = [...all.values()];
  const versionMatches = matches.filter(item => path.basename(item.file).startsWith(record.version + '_'));
  const candidates = versionMatches.length ? versionMatches : matches;
  const status = candidates.length === 1 ? 'VERIFIED' : candidates.length > 1 ? 'AMBIGUOUS' : 'UNVERIFIED';
  let reason;
  if (status === 'VERIFIED') reason = 'Exact SHA-256 content fingerprint match; raw and normalized fingerprints were computed from a reachable Git blob or current migration file.';
  else if (status === 'AMBIGUOUS') reason = 'Multiple distinct SQL contents match the recorded SHA-256 fingerprint; selecting one would be unsafe.';
  else if (!matches.length) reason = 'No current or reachable historical migration blob has the recorded raw or normalized SQL SHA-256 fingerprint.';
  else reason = 'A fingerprint match exists, but multiple distinct SQL contents remain after version-scoped matching.';
  const chosen = status === 'VERIFIED' ? candidates[0] : null;
  return { ...record, file: chosen?.file ?? null, source: chosen?.source ?? null, matched_hash_kind: chosen ? (chosen.raw_sha256 === fingerprint ? 'raw' : 'normalized') : null, git_blob_sha: chosen?.blob ?? null, source_raw_sha256: chosen?.raw_sha256 ?? null, source_normalized_sql_sha256: chosen?.normalized_sql_sha256 ?? null, historical_paths: chosen?.paths ?? [], status, reason };
});
const used = new Set(entries.filter(entry => entry.source === 'current' && entry.file).map(entry => entry.file));
const unmatchedLocal = local.filter(item => !used.has(item.file));
const manifest = {
  schema_version: 3, generated_at: new Date().toISOString(),
  hash_contract: "Compare SHA-256 of raw blob bytes and UTF-8 SQL normalized only by CRLF-to-LF conversion and removal of one terminal LF; no filename-only matches.",
  git_history_blob_count: historical.length, local_file_count: local.length, remote_record_count: ledger.records.length,
  entries, unmatched_local_files: unmatchedLocal,
  summary: { VERIFIED: entries.filter(x => x.status === 'VERIFIED').length, UNVERIFIED: entries.filter(x => x.status === 'UNVERIFIED').length, AMBIGUOUS: entries.filter(x => x.status === 'AMBIGUOUS').length, unmatched_local: unmatchedLocal.length }
};
await mkdir(reconciliationDir, { recursive: true });
await writeFile(path.join(reconciliationDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify(manifest.summary));
if (manifest.summary.UNVERIFIED || manifest.summary.AMBIGUOUS) throw new Error('Migration reconciliation unresolved; isolated replay workspace was not materialized.');
const workspace = process.env.DEGAME_REPLAY_WORKSPACE;
if (!workspace) throw new Error('DEGAME_REPLAY_WORKSPACE is required to materialize the isolated Supabase project before supabase start.');
const { mkdir: makeDir } = await import('node:fs/promises');
const workspaceMigrations = path.join(workspace, 'supabase', 'migrations');
await makeDir(workspaceMigrations, { recursive: true });
await copyFile(path.join(root, 'supabase/config.toml'), path.join(workspace, 'supabase/config.toml'));
for (const entry of [...entries].sort((a, b) => a.version.localeCompare(b.version))) {
  const source = path.join(root, 'supabase/migrations', entry.file);
  const target = path.join(workspaceMigrations, entry.version + '_' + (entry.name || 'legacy') + '.sql');
  const bytes = await readFile(source);
  if (hash(bytes) !== entry.source_raw_sha256 && hash(normalize(bytes)) !== entry.source_normalized_sql_sha256) throw new Error('Source changed since manifest generation: ' + entry.file);
  await writeFile(target, bytes);
  if (hash(await readFile(target)) !== hash(bytes)) throw new Error('Workspace copy verification failed: ' + entry.file);
}
console.log('MATERIALIZED ' + entries.length + ' verified migrations into ' + workspace);
