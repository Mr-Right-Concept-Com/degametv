import { createHash } from 'node:crypto';
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd(), dir=path.join(root,'supabase/migrations');
const ledger=JSON.parse(await readFile(path.join(root,'supabase/reconciliation/remote-ledger-snapshot.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
// Normalization: convert CRLF to LF and remove exactly one terminal newline; no SQL tokens/whitespace are rewritten.
const norm=s=>s.replace(/\\r\\n/g,'\\n').replace(/\\n$/,'');
const files=(await readdir(dir)).filter(x=>x.endsWith('.sql')).sort();
const local=[];
for(const file of files){const b=await readFile(path.join(dir,file));const text=b.toString('utf8');const m=file.match(/^(\\d+)_([\\s\\S]+)\\.sql$/);local.push({file,version:m?.[1]??null,name:m?.[2]??null,raw_sha256:sha(b),normalized_sql_sha256:sha(norm(text))});}
const byVersion=new Map();for(const l of local){if(l.version){const a=byVersion.get(l.version)||[];a.push(l);byVersion.set(l.version,a);}}
const byName=new Map();for(const l of local){if(l.name){const a=byName.get(l.name)||[];a.push(l);byName.set(l.name,a);}}
const entries=ledger.records.map(r=>{const exact=(byVersion.get(r.version)||[]).filter(x=>x.name===r.name);const named= r.name?(byName.get(r.name)||[]):[];let status='UNVERIFIED',file=null,reason='Remote ledger SQL statements/hashes are unavailable from the connected read-only API.';if(exact.length===1&&r.name){status='UNVERIFIED';file=exact[0].file;reason='Version/name match only; SQL equivalence cannot be proven without remote statement text.';}else if(exact.length>1||named.length>1){status='AMBIGUOUS';reason='Multiple local candidates or duplicate remote name; requires reviewed explicit mapping.';}else if(!r.name){reason='Legacy remote record has an empty name; version-only mapping is not approved.';}else if(named.length===1){file=named[0].file;reason='Name-only candidate; remote version differs and SQL equivalence is unproven.';}return {...r,file,raw_sha256:file?local.find(x=>x.file===file).raw_sha256:null,normalized_sql_sha256:file?local.find(x=>x.file===file).normalized_sql_sha256:null,status,reason};});
const duplicatePrefixes=[...byVersion.entries()].filter(([,v])=>v.length>1).map(([prefix,v])=>({prefix,files:v.map(x=>x.file)}));
const duplicateRemoteNames=[...new Map(ledger.records.filter(x=>x.name).map(x=>[x.name,ledger.records.filter(y=>y.name===x.name)])).entries()].filter(([,v])=>v.length>1).map(([name,records])=>({name,versions:records.map(x=>x.version)}));
const manifest={schema_version:1,generated_at:new Date().toISOString(),normalization:'UTF-8 bytes; CRLF converted to LF; exactly one terminal LF removed; no other whitespace changes.',local_file_count:local.length,remote_record_count:ledger.records.length,local,entries,duplicate_local_timestamp_prefixes:duplicatePrefixes,duplicate_remote_names:duplicateRemoteNames,summary:{VERIFIED:entries.filter(x=>x.status==='VERIFIED').length,UNVERIFIED:entries.filter(x=>x.status==='UNVERIFIED').length,AMBIGUOUS:entries.filter(x=>x.status==='AMBIGUOUS').length,empty_name_records:ledger.records.filter(x=>!x.name).length}};
await mkdir(path.join(root,'supabase/reconciliation'),{recursive:true});await writeFile(path.join(root,'supabase/reconciliation/manifest.json'),JSON.stringify(manifest,null,2)+'\\n');
console.log(JSON.stringify(manifest.summary));console.log('Local SQL files:',local.length,'Remote ledger records:',ledger.records.length);if(local.length!==278||ledger.records.length!==276)throw new Error('Unexpected migration inventory size; refusing to certify.');
