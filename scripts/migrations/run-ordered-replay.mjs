import { readFile, mkdir, mkdtemp, cp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';import path from 'node:path';import { createHash } from 'node:crypto';import { spawnSync } from 'node:child_process';
const root=process.cwd(),m=JSON.parse(await readFile(path.join(root,'supabase/reconciliation/manifest.json'),'utf8'));
const unresolved=m.entries.filter(x=>x.status!=='VERIFIED');if(unresolved.length)throw new Error('Ordered replay blocked: unresolved ledger mappings: '+unresolved.map(x=>x.version+' ('+(x.name||'EMPTY NAME')+'): '+x.status).join('; '));
const tmp=await mkdtemp(path.join(os.tmpdir(),'degame-replay-'));try{const dest=path.join(tmp,'migrations');await mkdir(dest);for(const e of [...m.entries].sort((a,b)=>a.version.localeCompare(b.version))){const src=path.join(root,'supabase/migrations',e.file),b=await readFile(src),h=createHash('sha256').update(b).digest('hex');if(h!==e.raw_sha256)throw new Error('Source hash mismatch: '+e.file);const target=path.join(dest,e.version+'_'+e.name+'.sql');await writeFile(target,b);if(createHash('sha256').update(await readFile(target)).digest('hex')!==h)throw new Error('Copied hash mismatch: '+e.file);}
// Requires a disposable local Postgres URL supplied by CI; never targets production.
const url=process.env.DEGAME_REPLAY_DATABASE_URL;if(!url)throw new Error('DEGAME_REPLAY_DATABASE_URL is required for isolated replay.');
const p=spawnSync('psql',[url,'-v','ON_ERROR_STOP=1','-c','select 1'],{stdio:'inherit'});if(p.status!==0)throw new Error('Disposable Postgres connectivity check failed.');
throw new Error('Replay execution adapter not configured: Supabase CLI migration application must consume the materialized directory; refusing to claim replay success.');
}finally{await rm(tmp,{recursive:true,force:true});}
