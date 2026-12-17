import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const manifest = JSON.parse(await readFile(path.join(root, 'supabase/reconciliation/manifest.json'), 'utf8'));
if (manifest.summary.UNVERIFIED || manifest.summary.AMBIGUOUS || manifest.entries.some(entry => entry.status !== 'VERIFIED')) {
  throw new Error('Replay blocked: manifest contains UNVERIFIED or AMBIGUOUS entries: ' + JSON.stringify(manifest.summary));
}
const workspace = process.env.DEGAME_REPLAY_WORKSPACE;
if (!workspace) throw new Error('DEGAME_REPLAY_WORKSPACE is required; the workspace must be materialized before Supabase starts.');
const workspaceMigrations = path.join(workspace, 'supabase', 'migrations');
const url = process.env.DEGAME_REPLAY_DATABASE_URL;
if (!url) throw new Error('Missing disposable DEGAME_REPLAY_DATABASE_URL');
const hash = value => createHash('sha256').update(value).digest('hex');
const normalizedHash = value => hash(Buffer.from(value.toString('utf8').replace(/\r\n/g, '\n').replace(/\n$/, ''), 'utf8'));
const run = (args, label) => {
  const result = spawnSync(args[0], args.slice(1), { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(label + ' failed: ' + (result.stderr || result.stdout));
  return result.stdout;
};
try {
  const ordered = [...manifest.entries].sort((a, b) => a.version.localeCompare(b.version));
  for (const entry of ordered) {
    const source = path.join(root, 'supabase/migrations', entry.file);
    const target = path.join(workspaceMigrations, entry.version + '_' + (entry.name || 'legacy') + '.sql');
    const sourceBytes = await readFile(source);
    const sourceRaw = hash(sourceBytes), sourceNormalized = normalizedHash(sourceBytes);
    if (sourceRaw !== entry.source_raw_sha256 || sourceNormalized !== entry.source_normalized_sql_sha256) {
      throw new Error('Source-hash verification failed for ' + entry.file);
    }
    const copied = await readFile(target);
    if (hash(copied) !== sourceRaw || normalizedHash(copied) !== sourceNormalized) {
      throw new Error('Copied workspace file hash verification failed for ' + entry.file);
    }
    run(['psql', url, '-v', 'ON_ERROR_STOP=1', '-f', target], 'Migration ' + entry.version + ' ' + entry.name);
    console.log('APPLIED ' + entry.version + ' ' + entry.name);
  }
  const definition = run(['psql', url, '-At', '-v', 'ON_ERROR_STOP=1', '-c', "select pg_get_functiondef('public.create_creator_submission(jsonb)'::regprocedure);"], 'Creator submission routine assertion');
  for (const token of ['live_event_format', 'release_strategy', 'dynamic_metadata', 'industry_metadata']) {
    if (!definition.includes(token)) throw new Error('Replayed create_creator_submission(jsonb) missing ' + token);
  }
  await mkdir(path.join(root, 'artifacts'), { recursive: true });
  await writeFile(path.join(root, 'artifacts/replay-schema-check.txt'), 'PASS: ' + ordered.length + ' migrations applied; create_creator_submission(jsonb) metadata contract verified.\n');
  console.log('PASS create_creator_submission(jsonb) metadata contract');
} finally {
  // Keep the isolated workspace available to the workflow's Supabase process until job teardown.
}
