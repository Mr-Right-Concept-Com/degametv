import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const baseline = JSON.parse(await readFile(path.join(root, 'supabase/reconciliation/production-schema-baseline.json'), 'utf8'));
const url = process.env.DEGAME_REPLAY_DATABASE_URL;
if (!url) throw new Error('DEGAME_REPLAY_DATABASE_URL is required; this script is read-only.');
const queries = {
  functions: `select jsonb_build_object('schema',n.nspname,'name',p.proname,'identity_arguments',pg_get_function_identity_arguments(p.oid),'definition',pg_get_functiondef(p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname not in ('pg_catalog','information_schema') order by 1::text`,
  policies: `select jsonb_build_object('schema',schemaname,'table',tablename,'name',policyname,'command',cmd,'permissive',permissive,'roles',roles,'qual',qual,'with_check',with_check) from pg_policies order by 1::text`,
  table_grants: `select jsonb_build_object('schema',table_schema,'table',table_name,'grantee',grantee,'grantor',grantor,'privilege',privilege_type,'grantable',is_grantable) from information_schema.role_table_grants order by 1::text`,
  routine_grants: `select jsonb_build_object('schema',routine_schema,'routine',routine_name,'grantee',grantee,'grantor',grantor,'privilege',privilege_type,'grantable',is_grantable) from information_schema.routine_privileges order by 1::text`,
  extensions: `select jsonb_build_object('name',extname,'version',extversion) from pg_extension order by 1::text`
};
const canonical = value => {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
};
const identity = (kind, object) => {
  if (kind === 'functions') return [object.schema, object.name, object.identity_arguments].join('.');
  if (kind === 'policies') return [object.schema, object.table, object.name].join('.');
  if (kind === 'table_grants') return [object.schema, object.table, object.grantee, object.privilege].join('.');
  if (kind === 'routine_grants') return [object.schema, object.routine, object.grantee, object.privilege].join('.');
  return object.name;
};
const result = { generated_at: new Date().toISOString(), baseline_counts: baseline.counts, compared: {} };
for (const [kind, query] of Object.entries(queries)) {
  const process = spawnSync('psql', [url, '-X', '-q', '-t', '-A', '-c', query], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (process.status !== 0) throw new Error(kind + ' catalog query failed: ' + process.stderr);
  const actualRows = process.stdout.split('\n').map(line => line.trim()).filter(Boolean).map(line => JSON.parse(line));
  const expectedRows = baseline.objects?.[kind];
  if (!Array.isArray(expectedRows)) throw new Error('Baseline objects.' + kind + ' is not an object array; refusing count-only comparison.');
  const expected = new Map(expectedRows.map(object => [identity(kind, object), object]));
  const actual = new Map(actualRows.map(object => [identity(kind, object), object]));
  const missing = [...expected.keys()].filter(key => !actual.has(key));
  const added = [...actual.keys()].filter(key => !expected.has(key));
  const changed = [...expected.keys()].filter(key => actual.has(key) && canonical(expected.get(key)) !== canonical(actual.get(key)));
  result.compared[kind] = { actual_count: actualRows.length, expected_count: expectedRows.length, missing, added, changed };
}
result.has_differences = Object.values(result.compared).some(diff => diff.missing.length || diff.added.length || diff.changed.length);
await mkdir(path.join(root, 'artifacts'), { recursive: true });
await writeFile(path.join(root, 'artifacts/schema-diff.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
if (result.has_differences) globalThis.process.exitCode = 1;
