import { useCallback, useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { invokeFn } from '@/lib/invokeFn';
import { toast } from 'sonner';
import { z } from 'zod';
import { Loader2, RefreshCw, Trash2 } from 'lucide-react';

type Capability = 'payments'|'identity'|'bank_verification'|'video_delivery'|'email'|'live_streaming'|'fx_rates'|'storage'|'cdn'|'drm'|'sms'|'push'|'geolocation'|'analytics'|'ai_text'|'ai_moderation'|'ai_embeddings'|'dns_resolution'|'domain_ssl'|'media_storage'|'media_scanner'|'media_transcoder'|'live_destinations'|'live_relay';
type Provider = { id:string; capability:Capability; provider_key:string; enabled:boolean; is_live:boolean; base_url:string|null; endpoints:Record<string,unknown>; settings:Record<string,unknown>; updated_at:string; removed_at:string|null; priority:number; hasTestCredential:boolean; hasLiveCredential:boolean; hasTestWebhookSecret:boolean; hasLiveWebhookSecret:boolean; health_status:'unknown'|'healthy'|'unhealthy'; health_checked_at:string|null; health_error:string|null; secretVersions:Array<{secret_kind:string;version:number;created_at:string;retired_at:string|null}> };
function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

const capabilities: {value:Capability;label:string}[] = [
  {value:'payments',label:'Payments'},{value:'identity',label:'Identity & liveness'},
  {value:'bank_verification',label:'Bank verification'},{value:'video_delivery',label:'Video delivery'},
  {value:'email',label:'Email delivery'},{value:'live_streaming',label:'Live streaming'},{value:'fx_rates',label:'Foreign exchange (FX)'},
  {value:'storage',label:'Object storage'},{value:'cdn',label:'Content delivery network'},{value:'drm',label:'Digital rights management'},
  {value:'sms',label:'SMS delivery'},{value:'push',label:'Push notifications'},{value:'geolocation',label:'Geolocation'},{value:'analytics',label:'Analytics'},
  {value:'ai_text',label:'AI text generation'},{value:'ai_moderation',label:'AI moderation'},{value:'ai_embeddings',label:'AI embeddings'},
  {value:'dns_resolution',label:'DNS resolution'},{value:'domain_ssl',label:'Domain SSL provisioning'},{value:'media_storage',label:'Media storage'},{value:'media_scanner',label:'Media security scanning'},{value:'media_transcoder',label:'Media transcoding'},{value:'live_destinations',label:'Live distribution destinations'},{value:'live_relay',label:'Simulcast relay'},
];
const ProviderSchema = z.object({
  id: z.string(), capability: z.enum(['payments','identity','bank_verification','video_delivery','email','live_streaming','fx_rates','storage','cdn','drm','sms','push','geolocation','analytics','ai_text','ai_moderation','ai_embeddings','dns_resolution','domain_ssl','media_storage','media_scanner','media_transcoder','live_destinations','live_relay']),
  provider_key: z.string(), enabled: z.boolean(), is_live: z.boolean(), base_url: z.string().nullable(),
  endpoints: z.record(z.string(), z.unknown()), settings: z.record(z.string(), z.unknown()), updated_at: z.string(),
  removed_at: z.string().nullable(), priority: z.number(), hasTestCredential: z.boolean(), hasLiveCredential: z.boolean(),
  hasTestWebhookSecret: z.boolean(), hasLiveWebhookSecret: z.boolean(),
  health_status: z.enum(['unknown','healthy','unhealthy']), health_checked_at: z.string().nullable(), health_error: z.string().nullable(),
  secretVersions: z.array(z.object({ secret_kind: z.string(), version: z.number(), created_at: z.string(), retired_at: z.string().nullable() })),
});

const isCapability = (value: string): value is Capability => capabilities.some((item) => item.value === value);

export function ProviderRegistryPanel({initialCapability='payments'}:{initialCapability?:Capability}){
  const [rows,setRows]=useState<Provider[]>([]);
  const requestId = useRef(0);
  const [busy,setBusy]=useState(false);
  const [saving,setSaving]=useState(false);
  const [capability,setCapability]=useState<Capability>(initialCapability);
  const [providerKey,setProviderKey]=useState('');
  const [baseUrl,setBaseUrl]=useState('');
  const [testCredential,setTestCredential]=useState('');
  const [liveCredential,setLiveCredential]=useState('');
  const [testWebhookSecret,setTestWebhookSecret]=useState('');
  const [liveWebhookSecret,setLiveWebhookSecret]=useState('');
  const [live,setLive]=useState(false);
  const [priority,setPriority]=useState(100);
  const [testEmailRecipient,setTestEmailRecipient]=useState('');
  const [testingEmail,setTestingEmail]=useState(false);
  const [enabled,setEnabled]=useState(false);
  const [endpoints,setEndpoints]=useState('{}');
  const [settings,setSettings]=useState('{}');
  const load=useCallback(async()=>{
    const currentRequest = ++requestId.current;
    setBusy(true);
    try {
      const result = await invokeFn<unknown>('admin-provider-control', { action: 'list' });
      if (!result.ok) throw new Error(result.error ?? 'Provider registry unavailable');
      const payload = z.object({ providers: z.array(ProviderSchema) }).parse(result.data);
      if (currentRequest === requestId.current) setRows(payload.providers);
    } catch (error: unknown) {
      if (currentRequest === requestId.current) toast.error(errorMessage(error, 'Provider registry unavailable'));
    } finally {
      if (currentRequest === requestId.current) setBusy(false);
    }
  },[]);
  useEffect(()=>{
    void load();
    return () => { requestId.current += 1; };
  },[load]);
  const save=async()=>{
    let endpointValue:Record<string,unknown>,settingValue:Record<string,unknown>;
    try{endpointValue=JSON.parse(endpoints);settingValue=JSON.parse(settings);if(!endpointValue||Array.isArray(endpointValue)||typeof endpointValue!=='object'||!settingValue||Array.isArray(settingValue)||typeof settingValue!=='object')throw new Error();}
    catch{toast.error('Endpoints and settings must be JSON objects.');return;}
    if(enabled&&live&&!window.confirm('Enable LIVE mode for '+capability+' provider '+providerKey+'? This may trigger real external actions, customer communications, identity checks, storage, streaming, domain changes or financial operations depending on the capability. Confirm that production credentials, webhook secrets, callback URLs, endpoint contracts, data-processing permissions, regional requirements and rollback arrangements have been independently verified.'))return;
    setSaving(true);
    try{
      const r=await invokeFn('admin-provider-control',{action:'configure',capability,providerKey,baseUrl,enabled,live,priority,endpoints:endpointValue,settings:settingValue,testCredential:testCredential||undefined,liveCredential:liveCredential||undefined,testWebhookSecret:testWebhookSecret||undefined,liveWebhookSecret:liveWebhookSecret||undefined});
      if(!r.ok)throw new Error(r.error);
      toast.success('Provider configuration saved to the Vault-backed registry.');
      setTestCredential('');setLiveCredential('');setTestWebhookSecret('');setLiveWebhookSecret('');await load();
    }catch(e: unknown){toast.error(errorMessage(e, 'Provider operation failed'));}finally{setSaving(false);}
  };
  const test=async(row:Provider)=>{
    setSaving(true);
    try{const r=await invokeFn<unknown>('admin-provider-control',{action:'test',capability:row.capability,providerKey:row.provider_key});if(!r.ok)throw new Error(r.error);const outcome=z.object({success:z.boolean(),mode:z.string().optional(),warning:z.string().optional()}).parse(r.data);if(!outcome.success)throw new Error('Provider health check did not pass.');toast.success(outcome.warning??('Provider health check passed ('+(outcome.mode||'configured')+' mode).'));await load();}
    catch(e: unknown){toast.error(errorMessage(e, 'Provider health check failed'));await load();}finally{setSaving(false);}
  };
  const lifecycle = async (row: Provider, action: 'enable'|'disable'|'drain') => {
    const verb = action[0].toUpperCase()+action.slice(1);
    if (!window.confirm(`${verb} ${row.provider_key} for ${row.capability}? This changes its registry routing state, not its stored credentials.`)) return;
    setSaving(true);
    try {
      const result = await invokeFn('admin-provider-control', { action, capability: row.capability, providerKey: row.provider_key });
      if (!result.ok) throw new Error(result.error || `${verb} failed`);
      toast.success(`${row.provider_key} ${action === 'drain' ? 'draining' : action+'d'} successfully.`);
      await load();
    } catch (error: unknown) { toast.error(errorMessage(error, `${verb} failed`)); }
    finally { setSaving(false); }
  };
  const rollback = async (row: Provider, secretKind: 'test'|'live') => {
    const versions = row.secretVersions.filter(v => v.secret_kind === secretKind && !v.retired_at).sort((a,b)=>b.version-a.version);
    if (versions.length < 2) { toast.error(`No previous ${secretKind} credential version is available.`); return; }
    const reason = window.prompt(`Optional reason for restoring the previous ${secretKind} credential for ${row.provider_key}:`) ?? undefined;
    if (reason === undefined) return;
    if (!window.confirm(`Restore the previous ${secretKind} credential for ${row.provider_key}? The current credential will be versioned; raw secrets are never displayed.`)) return;
    setSaving(true);
    try {
      const result = await invokeFn<{restored_from_version?:number;new_version?:number}>('admin-provider-control', { action:'rollback', capability:row.capability, providerKey:row.provider_key, secretKind, reason:reason.trim() || undefined });
      if (!result.ok) throw new Error(result.error || 'Credential rollback failed');
      const data = result.data;
      toast.success(`Credential restored from version ${data?.restored_from_version ?? 'unknown'}; new version ${data?.new_version ?? 'unknown'}.`);
      await load();
    } catch (error: unknown) { toast.error(errorMessage(error, 'Credential rollback failed')); }
    finally { setSaving(false); }
  };

  const edit=(row:Provider)=>{
    setCapability(row.capability);setProviderKey(row.provider_key);setBaseUrl(row.base_url||'');setEndpoints(JSON.stringify(row.endpoints||{},null,2));setSettings(JSON.stringify(row.settings||{},null,2));setEnabled(row.enabled);setLive(row.is_live);setPriority(row.priority ?? 100);
    toast.message('Provider configuration loaded. Add or rotate test/live secrets only if needed, then save to apply runtime settings.');
  };
  const sendTestEmail=async()=>{
    if(!testEmailRecipient.trim())return toast.error('Enter a recipient email.');
    setTestingEmail(true);
    try{
      const result=await invokeFn<{success:boolean;mode:string}>('email-admin-management',{action:'test_send',to:testEmailRecipient.trim(),eventKey:'auth.verify_email',credentialMode:'live'});
      if(!result.ok||!result.data?.success)throw new Error(result.error||'Email provider test was not accepted.');
      toast.success('Test email accepted in '+(result.data.mode||'isolated test')+' mode.');
    }catch(error: unknown){toast.error(errorMessage(error, 'Email provider test failed'));}
    finally{setTestingEmail(false);}
  };
  const remove=async(row:Provider)=>{
    if(!window.confirm('Detach '+row.provider_key+' from '+row.capability+'? Active dependencies and historical records are protected by server-side checks. This does not delete provider data or revoke external credentials.'))return;
    setSaving(true);
    try{const r=await invokeFn('admin-provider-control',{action:'remove',capability:row.capability,providerKey:row.provider_key});if(!r.ok)throw new Error(r.error);toast.success('Provider detached from the active registry.');await load();}
    catch(e: unknown){toast.error(errorMessage(e, 'Provider operation failed'));}finally{setSaving(false);}
  };
  return <div className="space-y-4">
    <Card><CardHeader><CardTitle className="text-base">DeGame Universal Vendor &amp; Provider Fabric</CardTitle><CardDescription>One Vault-backed control plane for all 22 registered capability families: payments, identity/KYC, bank verification, video delivery, live streaming, email, FX, object storage, CDN, DRM, SMS, push, geolocation, analytics, AI text/moderation/embeddings, DNS and domain SSL. Provider-specific execution remains behind capability adapters; routing, credentials, health, mode, priority, fallback and lifecycle are centrally governed. New bindings start disabled. Save test credentials, run a real health check, enable test mode, validate the integration, then add live credentials and explicitly confirm live activation. Secrets never return to the browser; configuration changes are runtime-resolved without frontend rebuilds.</CardDescription></CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label>Capability</Label><Select value={capability} onValueChange={v=>{if(isCapability(v))setCapability(v)}}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{capabilities.map(c=><SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label>Provider adapter key</Label><Input value={providerKey} onChange={e=>setProviderKey(e.target.value.trim().toLowerCase())} placeholder="Your provider adapter identifier"/></div>
        <div className="space-y-2 md:col-span-2"><Label>HTTPS API base URL</Label><Input value={baseUrl} onChange={e=>setBaseUrl(e.target.value)} placeholder="https://api.provider.example"/></div>
        <div className="space-y-2"><Label>Routing priority (lower number wins)</Label><Input type="number" min={0} max={10000} step={1} value={priority} onChange={e=>setPriority(Math.max(0,Math.min(10000,Number(e.target.value)||0)))}/></div>
        <div className="space-y-2"><Label>Test API credential</Label><Input type="password" autoComplete="new-password" value={testCredential} onChange={e=>setTestCredential(e.target.value)} placeholder="Test/sandbox secret key — stored in Vault"/></div>
        <div className="space-y-2"><Label>Live API credential</Label><Input type="password" autoComplete="new-password" value={liveCredential} onChange={e=>setLiveCredential(e.target.value)} placeholder="Live/production secret key — stored in Vault"/></div>
        <div className="space-y-2"><Label>Test webhook signing secret</Label><Input type="password" autoComplete="new-password" value={testWebhookSecret} onChange={e=>setTestWebhookSecret(e.target.value)} placeholder="Sandbox webhook secret"/></div>
        <div className="space-y-2"><Label>Live webhook signing secret</Label><Input type="password" autoComplete="new-password" value={liveWebhookSecret} onChange={e=>setLiveWebhookSecret(e.target.value)} placeholder="Production webhook secret"/></div>
        <div className="space-y-2"><Label>Endpoint contract JSON</Label><Textarea value={endpoints} onChange={e=>setEndpoints(e.target.value)} rows={5} className="font-mono text-xs"/></div>
        <div className="space-y-2"><Label>Provider settings JSON (include supported_currencies, supported_regions, adapter operation keys and allowed_checkout_origins)</Label><Textarea value={settings} onChange={e=>setSettings(e.target.value)} rows={5} className="font-mono text-xs"/></div>
        <div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Enable binding</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={live} onChange={e=>setLive(e.target.checked)}/> Live mode</label><p className="w-full text-xs text-muted-foreground">A successful health_check response must be JSON with <code>ok: true</code> or <code>status: true</code>. Test and live credentials/webhook secrets are separate. Capability-specific required endpoints are validated server-side; live mode is blocked until its credential, required webhook secret and real health probe pass. A mode switch applies to the next server-side request.</p></div>
        {capability==='email'&&<div className="rounded-xl border p-4 space-y-3"><div><p className="font-medium text-sm">Delivery test</p><p className="text-xs text-muted-foreground">Send a real test message using the enabled Vault-backed email binding and its active mode.</p></div><div className="flex flex-col sm:flex-row gap-2"><Input type="email" value={testEmailRecipient} onChange={e=>setTestEmailRecipient(e.target.value)} placeholder="admin@example.com"/><Button variant="outline" disabled={testingEmail||!testEmailRecipient.trim()} onClick={()=>void sendTestEmail()}>{testingEmail&&<Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Send test email</Button></div></div>}
        <div className="flex justify-end"><Button onClick={save} disabled={saving||!providerKey||!baseUrl}>{saving&&<Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Save provider</Button></div>
      </CardContent>
    </Card>
    <Card><CardHeader className="flex flex-row items-center justify-between"><div><CardTitle className="text-base">Configured providers</CardTitle><CardDescription>Active provider selection and detached integrations.</CardDescription></div><Button variant="outline" size="sm" onClick={load} disabled={busy}><RefreshCw className="mr-2 h-4 w-4"/>Refresh</Button></CardHeader>
      <CardContent className="space-y-3">{busy?<Loader2 className="h-5 w-5 animate-spin"/>:rows.length===0?<p className="text-sm text-muted-foreground">No provider bindings configured.</p>:rows.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div className="min-w-0"><p className="font-medium">{capabilities.find(c=>c.value===row.capability)?.label} · {row.provider_key}</p><p className="truncate text-xs text-muted-foreground">{row.base_url||'No API base URL'}</p><div className="mt-1 flex flex-wrap gap-2"><Badge variant={row.enabled&&!row.removed_at?'default':'secondary'}>{row.enabled&&!row.removed_at?'Enabled':'Detached'}</Badge>{row.is_live&&<Badge variant="outline">Live</Badge>}<Badge variant={row.hasTestCredential?'outline':'destructive'}>{row.hasTestCredential?'Test key saved':'No test key'}</Badge><Badge variant={row.hasLiveCredential?'outline':'secondary'}>{row.hasLiveCredential?'Live key saved':'No live key'}</Badge><Badge variant={row.hasTestWebhookSecret?'outline':'destructive'}>{row.hasTestWebhookSecret?'Test webhook saved':'No test webhook'}</Badge><Badge variant={row.hasLiveWebhookSecret?'outline':'secondary'}>{row.hasLiveWebhookSecret?'Live webhook saved':'No live webhook'}</Badge><Badge variant="outline">Priority {row.priority}</Badge>{row.secretVersions?.filter(v=>!v.retired_at).map(v=><Badge key={v.secret_kind} variant="outline">{v.secret_kind.replaceAll("_"," ")} v{v.version}</Badge>)}<Badge variant={row.health_status==="healthy"?"default":row.health_status==="unhealthy"?"destructive":"secondary"}>{row.health_status||"unknown"}{row.health_checked_at?" · "+new Date(row.health_checked_at).toLocaleString():""}</Badge></div>{row.health_error&&<p className="mt-2 break-words text-xs text-destructive">Health diagnostic: {row.health_error}</p>}</div><div className="flex gap-2"><Button size="sm" variant="outline" disabled={saving||!!row.removed_at} onClick={()=>edit(row)}>Edit</Button><Button size="sm" variant="outline" disabled={saving||!!row.removed_at} onClick={()=>void test(row)}>Test</Button><div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" disabled={saving} onClick={()=>void lifecycle(row,'enable')}>Enable</Button><Button size="sm" variant="outline" disabled={saving} onClick={()=>void lifecycle(row,'disable')}>Disable</Button><Button size="sm" variant="outline" disabled={saving} onClick={()=>void lifecycle(row,'drain')}>Drain</Button>{row.hasTestCredential&&<Button size="sm" variant="ghost" disabled={saving} onClick={()=>void rollback(row,'test')}>Rollback test</Button>}{row.hasLiveCredential&&<Button size="sm" variant="ghost" disabled={saving} onClick={()=>void rollback(row,'live')}>Rollback live</Button>}</div><Button size="sm" variant="destructive" disabled={saving||!!row.removed_at} onClick={()=>remove(row)}><Trash2 className="mr-2 h-4 w-4"/>Remove</Button></div></div>)}</CardContent>
    </Card>
  </div>;
}