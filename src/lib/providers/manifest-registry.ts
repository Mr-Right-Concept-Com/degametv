import { z } from 'zod';

export const PROVIDER_CAPABILITIES = [
  'payments','identity','bank_verification','video_delivery','email','live_streaming','fx_rates','storage','cdn','drm','sms','push','geolocation','analytics','ai_text','ai_moderation','ai_embeddings','dns_resolution','domain_ssl','media_storage','media_scanner','media_transcoder','live_destinations','live_relay',
] as const;
export type ProviderCapability = typeof PROVIDER_CAPABILITIES[number];
export type ProviderFieldKind = 'text'|'url'|'email'|'password'|'secret'|'number'|'boolean'|'select'|'textarea'|'did'|'public_key'|'webhook_url';
export type ProviderFieldManifest = {
  key: string; label: string; kind: ProviderFieldKind; secret: boolean; required?: boolean;
  placeholder?: string; pattern?: string; format?: 'https_url'|'did'|'ed25519_public_key'|'api_key'|'webhook_url';
  environment?: 'shared'|'test'|'live'; options?: Array<{label:string;value:string}>;
};
export type ProviderManifest = {
  key: string; name: string; industry: string; capability: ProviderCapability; description?: string;
  fields: ProviderFieldManifest[]; healthCheck?: { method: 'GET'|'POST'; path: string; expectedStatus: number[] };
};
const safeKey = z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/);
const fieldSchema = z.object({
  key: safeKey, label: z.string().min(1).max(80), kind: z.enum(['text','url','email','password','secret','number','boolean','select','textarea','did','public_key','webhook_url']),
  secret: z.boolean(), required: z.boolean().optional(), placeholder: z.string().max(200).optional(), pattern: z.string().max(256).optional(),
  format: z.enum(['https_url','did','ed25519_public_key','api_key','webhook_url']).optional(),
  environment: z.enum(['shared','test','live']).optional(), options: z.array(z.object({label:z.string().min(1),value:z.string().min(1)})).optional(),
}).superRefine((field,ctx)=>{
  if (['secret','password'].includes(field.kind) && !field.secret) ctx.addIssue({code:'custom',path:['secret'],message:'Credential inputs must be classified as secret.'});
  if (field.kind === 'select' && !field.options?.length) ctx.addIssue({code:'custom',path:['options'],message:'Select fields require options.'});
  if (field.pattern) { try { new RegExp(field.pattern); } catch { ctx.addIssue({code:'custom',path:['pattern'],message:'Invalid regular expression.'}); } }
});
export const providerManifestSchema = z.object({
  key:safeKey, name:z.string().min(2).max(100), industry:z.string().min(2).max(80), capability:z.enum(PROVIDER_CAPABILITIES),
  description:z.string().max(500).optional(), fields:z.array(fieldSchema).max(100),
  healthCheck:z.object({method:z.enum(['GET','POST']),path:z.string().startsWith('/').max(256),expectedStatus:z.array(z.number().int().min(100).max(599)).min(1)}).optional(),
}).superRefine((manifest,ctx)=>{
  const keys = new Set<string>();
  manifest.fields.forEach((field,index)=>{ if(keys.has(field.key)) ctx.addIssue({code:'custom',path:['fields',index,'key'],message:'Field keys must be unique.'}); keys.add(field.key); });
});
export function validateProviderFieldValue(field: ProviderFieldManifest, value: unknown): string | null {
  if (value === undefined || value === null || value === '') return field.required ? `${field.label} is required.` : null;
  const text = typeof value === 'string' ? value : String(value);
  if (field.format === 'https_url' || field.format === 'webhook_url' || field.kind === 'url' || field.kind === 'webhook_url') {
    try { const url = new URL(text); if (url.protocol !== 'https:' || url.username || url.password || url.hash) return `${field.label} must be a safe HTTPS URL.`; }
    catch { return `${field.label} must be a valid HTTPS URL.`; }
  }
  if (field.format === 'did' || field.kind === 'did') if (!/^did:[a-z0-9]+:[A-Za-z0-9._:%-]{1,256}$/.test(text)) return `${field.label} must be a valid DID.`;
  if (field.format === 'ed25519_public_key' || field.kind === 'public_key') if (!/^(?:[A-Fa-f0-9]{64}|[A-Za-z0-9_-]{43,44})$/.test(text)) return `${field.label} must be a valid Ed25519 public key encoding.`;
  if (field.format === 'api_key' && !/^[A-Za-z0-9._-]{12,512}$/.test(text)) return `${field.label} has an invalid credential format.`;
  if (field.pattern && !new RegExp(field.pattern).test(text)) return `${field.label} has an invalid format.`;
  if (field.kind === 'email' && !z.string().email().safeParse(text).success) return `${field.label} must be a valid email.`;
  return null;
}
export function validateProviderConfiguration(manifestInput: unknown, values: Record<string, unknown>) {
  const manifest = providerManifestSchema.parse(manifestInput);
  const errors: Record<string,string> = {};
  const nonSecret: Record<string,unknown> = {};
  const secret: Record<string,unknown> = {};
  for (const field of manifest.fields) {
    const error = validateProviderFieldValue(field, values[field.key]);
    if (error) errors[field.key] = error;
    else if (values[field.key] !== undefined && values[field.key] !== '') (field.secret ? secret : nonSecret)[field.key] = values[field.key];
  }
  return { valid:Object.keys(errors).length===0, errors, nonSecret, secret };
}
const f=(key:string,label:string,kind:ProviderFieldKind,secret=false,extra:Partial<ProviderFieldManifest>={}):ProviderFieldManifest=>({key,label,kind,secret,...extra});
export const BUILTIN_PROVIDER_MANIFESTS: ProviderManifest[] = [
  {key:'generic_email',name:'Email delivery provider',industry:'communications',capability:'email',fields:[f('base_url','API base URL','url',false,{format:'https_url'}),f('api_key','API credential','secret',true,{format:'api_key',environment:'test'}),f('live_api_key','Live API credential','secret',true,{format:'api_key',environment:'live'}),f('webhook_signing_secret','Webhook signing secret','secret',true,{environment:'shared'})],healthCheck:{method:'GET',path:'/health',expectedStatus:[200,204]}},
  {key:'generic_identity',name:'Identity and DID provider',industry:'identity',capability:'identity',fields:[f('issuer_url','Issuer URL','url',false,{format:'https_url'}),f('issuer_did','Issuer DID','did',false,{format:'did'}),f('verification_key','Verification public key','public_key',false,{format:'ed25519_public_key'}),f('client_secret','Client secret','secret',true)]},
  {key:'generic_live',name:'Live media provider',industry:'media',capability:'live_streaming',fields:[f('api_base_url','API base URL','url',false,{format:'https_url'}),f('ingest_endpoint','Ingest endpoint','url',false,{format:'https_url'}),f('signing_secret','Signing secret','secret',true),f('webhook_url','Webhook URL','webhook_url',false,{format:'webhook_url'})]},
];
export function assertProviderCanEnable(input:{manifest:unknown;values:Record<string,unknown>;health:{ok:boolean;checkedAt?:string};dryRunPassed:boolean}) {
  const validation=validateProviderConfiguration(input.manifest,input.values);
  if (!validation.valid) return {ready:false,reason:'validation_failed',validation};
  if (!input.dryRunPassed) return {ready:false,reason:'dry_run_failed',validation};
  if (!input.health.ok) return {ready:false,reason:'health_check_failed',validation};
  return {ready:true,reason:'verified',validation};
}
