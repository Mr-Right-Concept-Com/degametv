import { useCallback, useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { invokeFn } from '@/lib/invokeFn';
import { fetchDeGameApi } from '@/lib/degameApi';
import { toast } from 'sonner';
import { z } from 'zod';
import { vaultDataPlaneSelfTestSuccessSchema, vaultDiagnosticsSchema, vaultSelfTestSuccessSchema } from '@/lib/admin/providerVaultContracts';
import { Loader2, RefreshCw, Trash2, ShieldCheck, Mail } from 'lucide-react';

type Capability = 'payments'|'identity'|'bank_verification'|'video_delivery'|'email'|'live_streaming'|'fx_rates'|'storage'|'cdn'|'drm'|'sms'|'push'|'geolocation'|'analytics'|'ai_text'|'ai_moderation'|'ai_embeddings'|'dns_resolution'|'domain_ssl'|'media_storage'|'media_scanner'|'media_transcoder'|'live_destinations'|'live_relay';
type Provider = { id:string; capability:Capability; provider_key:string; enabled:boolean; is_live:boolean; base_url:string|null; endpoints:Record<string,unknown>; settings:Record<string,unknown>; updated_at:string; removed_at:string|null; priority:number; hasTestCredential:boolean; hasLiveCredential:boolean; hasTestWebhookSecret:boolean; hasLiveWebhookSecret:boolean; health_status:'unknown'|'healthy'|'unhealthy'; health_checked_at:string|null; health_error:string|null; secretVersions:Array<{secret_kind:string;version:number;created_at:string;retired_at:string|null}> };
function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}


function VaultDiagnosticsPanel() {
  const [loading, setLoading] = useState(false);
  const [diagnostics, setDiagnostics] = useState<Record<string, unknown> | null>(null);
  const [selfTest, setSelfTest] = useState<Record<string, unknown> | null>(null);
  const [dataPlaneSelfTest, setDataPlaneSelfTest] = useState<Record<string, unknown> | null>(null);
  const [dataPlaneTesting, setDataPlaneTesting] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [sending, setSending] = useState(false);
  const refresh = useCallback(async (invalidateDataPlaneTest = true) => {
    if (invalidateDataPlaneTest) setDataPlaneSelfTest(null);
    setLoading(true);
    try {
      const result = await invokeFn<unknown>('admin-provider-control', { action: 'vault_diagnostics' });
      const parsed = vaultDiagnosticsSchema.safeParse(result.data);
      if (!result.ok || !parsed.success) {
        setDiagnostics(null);
        throw new Error('Supabase-to-Worker Vault diagnostics unavailable or returned an invalid response.');
      }
      setDiagnostics(parsed.data);
    } catch (error) {
      toast.error(errorMessage(error, 'Vault diagnostics unavailable'));
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const runSelfTest = async () => {
    setLoading(true); setSelfTest(null);
    try {
      const response = await fetchDeGameApi('/api/admin/providers/vault', {
        method: 'POST',
        body: JSON.stringify({ action: 'self_test' }),
      });
      const payload: unknown = await response.json().catch(() => null);
      const parsed = vaultSelfTestSuccessSchema.safeParse(payload);
      if (!response.ok || !parsed.success) {
        setSelfTest({ ok: false, error: 'Vault self-test did not return a valid success contract.' });
        throw new Error('Vault self-test failed. Check runtime readiness and retry.');
      }
      const data = parsed.data;
      setSelfTest(data);
      toast.success('Central Vault self-test passed. Dummy secret was removed.');
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error, 'Vault self-test failed'));
    } finally { setLoading(false); }
  };
  const runDataPlaneSelfTest = async () => {
    setDataPlaneTesting(true);
    setDataPlaneSelfTest(null);
    try {
      const result = await invokeFn<unknown>('live-destination-oauth', { action: 'vault_data_plane_self_test' });
      const parsed = vaultDataPlaneSelfTestSuccessSchema.safeParse(result.data);
      if (!result.ok || !parsed.success) {
        setDataPlaneSelfTest({ success: false, error: 'Supabase data-plane self-test did not pass all stages.' });
        throw new Error('Supabase-to-Central Vault self-test failed. Check the runtime URL and HMAC assertion key.');
      }
      setDataPlaneSelfTest(parsed.data);
      toast.success('Supabase-to-Central Vault data-plane self-test passed. Temporary secret was deleted.');
      await refresh(false);
    } catch (error) {
      toast.error(errorMessage(error, 'Supabase-to-Central Vault self-test failed'));
    } finally {
      setDataPlaneTesting(false);
    }
  };
  const sendTestEmail = async () => {
    if (!recipient.trim() || selfTest?.ok !== true || dataPlaneSelfTest?.success !== true) return;
    setSending(true);
    try {
      const result = await invokeFn<unknown>('admin-provider-control', { action: 'send_test_email', recipient });
      const data = (result.data ?? {}) as Record<string, unknown>;
      if (!result.ok || data.success !== true) throw new Error(String(data.error ?? result.error ?? 'Test email failed'));
      toast.success('Test email accepted by the configured delivery provider.');
    } catch (error) { toast.error(errorMessage(error, 'Test email failed')); }
    finally { setSending(false); }
  };
  const status = (value: unknown) => value === 'PRESENT' ? 'PRESENT' : value === 'MISSING' ? 'MISSING' : 'UNKNOWN';
  return <Card>
    <CardHeader><CardTitle className="text-base">Central Vault Diagnostics</CardTitle>
      <CardDescription>Supabase-to-Worker runtime diagnostics, Worker control-plane self-test, signed Edge Function data-plane Vault round-trip, and one-message email verification. The HMAC test uses a random temporary credential and revokes it immediately; it creates no provider connection or database row. Secret values are never displayed.</CardDescription></CardHeader>
    <CardContent className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {([
          ['Supabase API URL', diagnostics?.apiUrl],
          ['Vault HMAC assertion key', diagnostics?.vaultAssertionKey],
          ['Worker diagnostics reachable', diagnostics?.diagnosticsReachable === true ? 'PRESENT' : diagnostics?.diagnosticsReachable === false ? 'MISSING' : 'UNKNOWN'],
          ['Secret store configured', diagnostics?.secretStoreConfigured],
          ['Encryption key', diagnostics?.encryptionKey],
        ] as Array<[string, unknown]>).map(([label,value]) => <div key={label} className="flex items-center justify-between rounded-md border p-3 text-sm">
          <span>{label}</span><Badge variant={status(value) === 'PRESENT' ? 'default' : 'destructive'}>{status(value)}</Badge>
        </div>)}
        <div className="flex items-center justify-between rounded-md border p-3 text-sm">
          <span>Active SecretStoreAdapter</span><Badge variant="outline">{String(diagnostics?.secretStoreAdapter ?? 'UNKNOWN')}</Badge>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={() => void refresh()} disabled={loading}><RefreshCw className="mr-2 h-4 w-4"/>Refresh readiness</Button>
        <Button type="button" onClick={() => void runSelfTest()} disabled={loading || dataPlaneTesting}><ShieldCheck className="mr-2 h-4 w-4"/>Worker Vault Self-Test</Button>
        {selfTest && <Badge variant={selfTest.ok === true ? 'default' : 'destructive'}>{selfTest.ok === true ? 'WORKER PASS' : 'WORKER FAIL'}</Badge>}
        <Button type="button" variant="secondary" onClick={() => void runDataPlaneSelfTest()} disabled={loading || dataPlaneTesting}>
          {dataPlaneTesting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <ShieldCheck className="mr-2 h-4 w-4"/>}
          Supabase → Worker HMAC Self-Test
        </Button>
        {dataPlaneSelfTest && <Badge variant={dataPlaneSelfTest.success === true ? 'default' : 'destructive'}>{dataPlaneSelfTest.success === true ? 'DATA PLANE PASS' : 'DATA PLANE FAIL'}</Badge>}
      </div>
      {selfTest && <div className="rounded-md border p-3 text-sm">
        <div>Worker adapter: {String(selfTest.adapter ?? 'UNKNOWN')} · Round-trip: {selfTest.roundTrip === true ? 'PASS' : 'FAIL'} · Cleanup: {String(selfTest.cleanup ?? 'NOT RUN')}</div>
        {typeof selfTest.error === 'string' && <p className="mt-2 text-destructive">{selfTest.error}</p>}
      </div>}
      {dataPlaneSelfTest && <div className="rounded-md border p-3 text-sm">
        <div>Supabase Edge Function HMAC → Central Vault: Save {dataPlaneSelfTest.stages && (dataPlaneSelfTest.stages as Record<string, unknown>).save === true ? 'PASS' : 'FAIL'} · Resolve {dataPlaneSelfTest.stages && (dataPlaneSelfTest.stages as Record<string, unknown>).resolve === true ? 'PASS' : 'FAIL'} · Revoke {dataPlaneSelfTest.stages && (dataPlaneSelfTest.stages as Record<string, unknown>).revoke === true ? 'PASS' : 'FAIL'} · Cleanup {dataPlaneSelfTest.stages && (dataPlaneSelfTest.stages as Record<string, unknown>).cleanup === true ? 'PASS' : 'FAIL'}</div>
        {typeof dataPlaneSelfTest.error === 'string' && <p className="mt-2 text-destructive">{dataPlaneSelfTest.error}</p>}
      </div>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input type="email" value={recipient} onChange={event => setRecipient(event.target.value)} placeholder="Verification email recipient" aria-label="Verification email recipient"/>
        <Button type="button" variant="secondary" onClick={() => void sendTestEmail()} disabled={sending || selfTest?.ok !== true || dataPlaneSelfTest?.success !== true || !recipient.trim()}><Mail className="mr-2 h-4 w-4"/>{sending ? 'Sending…' : 'Send Test Email'}</Button>
      </div>
      <p className="text-xs text-muted-foreground">Test email remains locked until this session records a successful Vault self-test. The server repeats the Vault test before dispatch.</p>
    </CardContent>
  </Card>;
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
  secretVersions: z.array(z.object({ secret_kind: z.string(), version: z.number(), created_at: z.string(), retired_at: z.string().nullable() })).optional().default([]),
});

const isCapability = (value: string): value is Capability => capabilities.some((item) => item.value === value);
const capabilitySettingsSchemas: Partial<Record<Capability,z.ZodType<Record<string,unknown>>>> = {
  email: z.object({from_email:z.string().email().or(z.literal('')),from_name:z.string(),reply_to:z.string().email().or(z.literal(''))}).passthrough(),
  payments: z.object({supported_currencies:z.array(z.string()).min(1),supported_regions:z.array(z.string()),allowed_checkout_origins:z.array(z.string())}).passthrough(),
  storage: z.object({bucket:z.string(),region:z.string(),endpoint:z.string()}).passthrough(),
  cdn: z.object({bucket:z.string(),region:z.string(),endpoint:z.string()}).passthrough(),
  video_delivery: z.object({bucket:z.string(),region:z.string(),endpoint:z.string(),asset_prefix:z.string()}).passthrough(),
  live_streaming: z.object({bucket:z.string(),region:z.string(),endpoint:z.string(),ingest_endpoint:z.string(),playback_endpoint:z.string()}).passthrough(),
  media_storage: z.object({bucket:z.string(),region:z.string(),endpoint:z.string()}).passthrough(),
  live_destinations: z.object({region:z.string(),endpoint:z.string(),ingest_endpoint:z.string(),playback_endpoint:z.string()}).passthrough(),
  live_relay: z.object({region:z.string(),endpoint:z.string(),ingest_endpoint:z.string(),playback_endpoint:z.string()}).passthrough(),
};
const capabilityFields: Record<string,{key:string;label:string;placeholder?:string;list?:boolean}[]> = {
  email:[{key:'from_email',label:'From email',placeholder:'notifications@example.com'},{key:'from_name',label:'From name',placeholder:'DeGame'},{key:'reply_to',label:'Reply-to',placeholder:'support@example.com'}],
  payments:[{key:'supported_currencies',label:'Supported currencies',placeholder:'NGN, USD, GBP',list:true},{key:'supported_regions',label:'Supported regions',placeholder:'NG, GH, KE',list:true},{key:'allowed_checkout_origins',label:'Allowed checkout origins',placeholder:'https://degame.tv',list:true}],
  storage:[{key:'bucket',label:'Bucket'},{key:'region',label:'Region'},{key:'endpoint',label:'Storage endpoint'}],
  cdn:[{key:'bucket',label:'Bucket / origin'},{key:'region',label:'Region'},{key:'endpoint',label:'CDN endpoint'}],
  video_delivery:[{key:'bucket',label:'Bucket'},{key:'region',label:'Region'},{key:'endpoint',label:'Media endpoint'},{key:'asset_prefix',label:'Asset prefix'}],
  live_streaming:[{key:'bucket',label:'Recording bucket'},{key:'region',label:'Region'},{key:'endpoint',label:'Service endpoint'},{key:'ingest_endpoint',label:'Ingest endpoint'},{key:'playback_endpoint',label:'Playback endpoint'}],
  media_storage:[{key:'bucket',label:'Bucket'},{key:'region',label:'Region'},{key:'endpoint',label:'Storage endpoint'}],
  live_destinations:[{key:'region',label:'Region'},{key:'endpoint',label:'Service endpoint'},{key:'ingest_endpoint',label:'Ingest endpoint'},{key:'playback_endpoint',label:'Playback endpoint'}],
  live_relay:[{key:'region',label:'Region'},{key:'endpoint',label:'Relay endpoint'},{key:'ingest_endpoint',label:'Ingest endpoint'},{key:'playback_endpoint',label:'Playback endpoint'}],
};
const genericFields = [
  {key:'region',label:'Region'},{key:'account_id',label:'Account / tenant ID'},
  {key:'project_id',label:'Project ID'},{key:'sender_id',label:'Sender ID'},
  {key:'model',label:'Model / service identifier'},{key:'api_version',label:'API version'},
];

export function ProviderRegistryPanel({initialCapability='payments'}:{initialCapability?:Capability}){
  const [rows,setRows]=useState<Provider[]>([]);
  const requestId = useRef(0);
  const [busy,setBusy]=useState(false);
  const [saving,setSaving]=useState(false);
  const [capability,setCapability]=useState<Capability>(initialCapability);
  const [directoryCapability,setDirectoryCapability]=useState<Capability|'all'>('all');
  const [directoryStatus,setDirectoryStatus]=useState<'all'|'active'|'draining'|'disabled'>('all');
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
  const [typedSettings,setTypedSettings]=useState<Record<string,string>>({});
  const [advancedOpen,setAdvancedOpen]=useState(false);
  const [credentialGroup,setCredentialGroup]=useState<'test'|'live'>('test');
  const load=useCallback(async()=>{
    const currentRequest = ++requestId.current;
    setBusy(true);
    try {
      const result = await invokeFn<unknown>('admin-provider-control', { action: 'list' });
      if (!result.ok) throw new Error(result.error ?? 'Provider registry unavailable');
      const responseData = result.data as { providers?: Array<Record<string, unknown>> };
      const payload = z.object({ providers: z.array(ProviderSchema) }).parse({ ...responseData, providers: (responseData.providers ?? []).map(provider => ({ ...provider, secretVersions: provider.secretVersions ?? [] })) });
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
    try{
      endpointValue=JSON.parse(endpoints);settingValue=JSON.parse(settings);
      if(!endpointValue||Array.isArray(endpointValue)||typeof endpointValue!=='object'||!settingValue||Array.isArray(settingValue)||typeof settingValue!=='object')throw new Error();
      const fields=capabilityFields[capability]||genericFields;
      const normalized:Record<string,unknown>={...settingValue};
      for(const field of fields){const value=typedSettings[field.key]??String(settingValue[field.key]??'');normalized[field.key]=field.list?value.split(',').map(v=>v.trim()).filter(Boolean):value;}
      const schema=capabilitySettingsSchemas[capability];
      if(schema){const parsed=schema.safeParse(normalized);if(!parsed.success){toast.error('Check the required '+capability+' configuration fields.');return;}settingValue=parsed.data;}
      else settingValue=normalized;
    }catch{toast.error('Advanced endpoints and settings must be valid JSON objects.');return;}
    if(capability==='payments'&&!testWebhookSecret.trim()&&!liveWebhookSecret.trim()){
      toast.error('Payments providers require a webhook signing secret (Test or Live).');return;
    }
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
    setCapability(row.capability);setProviderKey(row.provider_key);setBaseUrl(row.base_url||'');setEndpoints(JSON.stringify(row.endpoints||{},null,2));setSettings(JSON.stringify(row.settings||{},null,2));setTypedSettings(Object.fromEntries((capabilityFields[row.capability]||genericFields).map(field=>[field.key,Array.isArray(row.settings?.[field.key])?(row.settings[field.key] as unknown[]).join(', '):String(row.settings?.[field.key]??'')])));setEnabled(row.enabled);setLive(row.is_live);setPriority(row.priority ?? 100);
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
    <VaultDiagnosticsPanel />
    <Card>
      <CardHeader><CardTitle>Providers by Capability</CardTitle><CardDescription>Capability directory and lifecycle controls.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label>Capability</Label><Select value={directoryCapability} onValueChange={v=>setDirectoryCapability(v as Capability|'all')}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem>{capabilities.map(c=><SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Status</Label><Select value={directoryStatus} onValueChange={v=>setDirectoryStatus(v as typeof directoryStatus)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="draining">Draining</SelectItem><SelectItem value="disabled">Disabled</SelectItem></SelectContent></Select></div>
        </div>
        <div className="space-y-3">{rows.filter(row=>(directoryCapability==='all'||row.capability===directoryCapability)&&
          (directoryStatus==='all'||(directoryStatus==='active'&&row.enabled&&!row.removed_at)||(directoryStatus==='disabled'&&(!row.enabled||!!row.removed_at))||(directoryStatus==='draining'&&String(row.settings?.lifecycle_status||'').toLowerCase()==='draining')))
          .map(row=><div key={row.id} className="rounded-lg border p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{capabilities.find(c=>c.value===row.capability)?.label} · {row.provider_key}</p><p className="text-xs text-muted-foreground">Priority {row.priority}</p></div>
              <div className="flex flex-wrap gap-1"><Badge>{row.enabled?'Active':'Disabled'}</Badge><Badge variant="outline">{row.is_live?'Live':'Test'}</Badge><Badge variant="outline">Health: {row.health_status}</Badge></div></div>
            <div className="flex flex-wrap gap-1 text-xs"><Badge variant="outline">Test credential: {row.hasTestCredential?'Present':'Missing'}</Badge><Badge variant="outline">Live credential: {row.hasLiveCredential?'Present':'Missing'}</Badge><Badge variant="outline">Test webhook: {row.hasTestWebhookSecret?'Present':'Missing'}</Badge><Badge variant="outline">Live webhook: {row.hasLiveWebhookSecret?'Present':'Missing'}</Badge></div>
            <p className="text-xs text-muted-foreground">Latest versions: {row.secretVersions.length?row.secretVersions.map(v=>v.secret_kind+' v'+v.version).join(' · '):'None recorded'}</p>
            <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={()=>lifecycle(row,'enable')}>Enable</Button><Button size="sm" variant="outline" onClick={()=>lifecycle(row,'disable')}>Disable</Button><Button size="sm" variant="outline" onClick={()=>lifecycle(row,'drain')}>Drain</Button><Button size="sm" variant="outline" onClick={()=>test(row)}>Health Check</Button>{(row.hasTestCredential||row.hasLiveCredential)&&<Button size="sm" variant="outline" onClick={()=>rollback(row,row.is_live?'live':'test')}>Rollback</Button>}</div>
          </div>)}
          {rows.length===0&&!busy&&<p className="text-sm text-muted-foreground">No provider bindings configured.</p>}
        </div>
      </CardContent>
    </Card>
    <Card><CardHeader><CardTitle className="text-base">DeGame Universal Vendor &amp; Provider Fabric</CardTitle><CardDescription>One Vault-backed control plane for all 22 registered capability families: payments, identity/KYC, bank verification, video delivery, live streaming, email, FX, object storage, CDN, DRM, SMS, push, geolocation, analytics, AI text/moderation/embeddings, DNS and domain SSL. Provider-specific execution remains behind capability adapters; routing, credentials, health, mode, priority, fallback and lifecycle are centrally governed. New bindings start disabled. Save test credentials, run a real health check, enable test mode, validate the integration, then add live credentials and explicitly confirm live activation. Secrets never return to the browser; configuration changes are runtime-resolved without frontend rebuilds.</CardDescription></CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label>Capability</Label><Select value={capability} onValueChange={v=>{if(isCapability(v))setCapability(v)}}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{capabilities.map(c=><SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label>Provider adapter key</Label><Input value={providerKey} onChange={e=>setProviderKey(e.target.value.trim().toLowerCase())} placeholder="Your provider adapter identifier"/></div>
        <div className="space-y-2 md:col-span-2"><Label>HTTPS API base URL</Label><Input value={baseUrl} onChange={e=>setBaseUrl(e.target.value)} placeholder="https://api.provider.example"/></div>
        <div className="space-y-2"><Label>Routing priority (lower number wins)</Label><Input type="number" min={0} max={10000} step={1} value={priority} onChange={e=>setPriority(Math.max(0,Math.min(10000,Number(e.target.value)||0)))}/></div>
        <div className="space-y-3 md:col-span-2">
          <p className="text-sm font-medium">{capability==='email'?'Email sender configuration':capability==='payments'?'Payment routing configuration':['storage','cdn','video_delivery','live_streaming','media_storage','live_destinations','live_relay'].includes(capability)?'Media and delivery configuration':'Provider configuration'}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {(capabilityFields[capability]||genericFields).map(field=><div key={field.key} className="space-y-1">
              <Label>{field.label}</Label><Input value={typedSettings[field.key]??''} onChange={e=>setTypedSettings(current=>({...current,[field.key]:e.target.value}))} placeholder={field.placeholder||field.label}/>
            </div>)}
          </div>
          {capability==='email'&&<p className="text-xs text-muted-foreground">Email providers use sender identity fields only. Payment currencies and checkout origins are not applicable.</p>}
          {capability==='payments'&&<p className="text-xs text-muted-foreground">A webhook signing secret is required before saving a payment provider.</p>}
        </div>
        <div className="space-y-3 md:col-span-2 rounded-lg border p-3">
          <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant={credentialGroup==='test'?'default':'outline'} onClick={()=>setCredentialGroup('test')}>Test credentials</Button><Button type="button" size="sm" variant={credentialGroup==='live'?'default':'outline'} onClick={()=>setCredentialGroup('live')}>Live credentials</Button></div>
          {credentialGroup==='test'?<div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1"><Label>Test API credential</Label><Input type="password" autoComplete="new-password" value={testCredential} onChange={e=>setTestCredential(e.target.value)} placeholder="Test/sandbox key — stored in Vault"/></div>
            <div className="space-y-1"><Label>Test webhook signing secret {capability==='email'?'(optional)':''}</Label><Input type="password" autoComplete="new-password" value={testWebhookSecret} onChange={e=>setTestWebhookSecret(e.target.value)} placeholder="Test webhook signing secret"/></div>
          </div>:<div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1"><Label>Live API credential</Label><Input type="password" autoComplete="new-password" value={liveCredential} onChange={e=>setLiveCredential(e.target.value)} placeholder="Live/production key — stored in Vault"/></div>
            <div className="space-y-1"><Label>Live webhook signing secret {capability==='email'?'(optional)':''}</Label><Input type="password" autoComplete="new-password" value={liveWebhookSecret} onChange={e=>setLiveWebhookSecret(e.target.value)} placeholder="Live webhook signing secret"/></div>
          </div>}
          <p className="text-xs text-muted-foreground">Secret values are write-only and never displayed after saving.</p>
        </div>
        <details className="md:col-span-2 rounded-lg border p-3" open={advancedOpen} onToggle={e=>setAdvancedOpen((e.currentTarget as HTMLDetailsElement).open)}>
          <summary className="cursor-pointer text-sm font-medium">Advanced JSON</summary>
          <div className="mt-3 grid gap-3">
            <div className="space-y-1"><Label>Endpoint contract JSON</Label><Textarea value={endpoints} onChange={e=>setEndpoints(e.target.value)} rows={4} className="font-mono text-xs"/></div>
            <div className="space-y-1"><Label>Provider settings JSON</Label><Textarea value={settings} onChange={e=>setSettings(e.target.value)} rows={4} className="font-mono text-xs"/></div>
          </div>
        </details>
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