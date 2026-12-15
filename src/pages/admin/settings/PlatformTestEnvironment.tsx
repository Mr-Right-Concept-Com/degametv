import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Save, ShieldCheck } from 'lucide-react';

type EnvironmentConfig = {
  id?: string;
  name: string;
  repository: string;
  ref: string;
  workflow: string;
  oidcAudience: string;
  supabaseUrl: string;
};
type SecretValues = {
  publishableKey: string;
  databaseUrl: string;
  creatorEmail: string;
  creatorPassword: string;
  adminEmail: string;
  adminPassword: string;
  identityVerificationId: string;
  providerReference: string;
  webhookSecret: string;
  storefrontHost: string;
};
const emptySecrets: SecretValues = {
  publishableKey: '', databaseUrl: '', creatorEmail: '', creatorPassword: '',
  adminEmail: '', adminPassword: '', identityVerificationId: '',
  providerReference: '', webhookSecret: '', storefrontHost: '',
};
const secretFields: { key: keyof SecretValues; label: string; placeholder: string; type?: string; description: string }[] = [
  { key: 'publishableKey', label: 'Test Supabase publishable key', placeholder: 'sb_publishable_test_…', description: 'Public test-project key only. Never use a production service-role key.' },
  { key: 'databaseUrl', label: 'Disposable database connection URL', placeholder: 'postgresql://…', type: 'password', description: 'Dedicated test database only. This value is stored encrypted in Vault and never returned to the browser.' },
  { key: 'creatorEmail', label: 'E2E creator email', placeholder: 'creator-test@example.invalid', description: 'Dedicated test-project account.' },
  { key: 'creatorPassword', label: 'E2E creator password', placeholder: 'Enter test account password', type: 'password', description: 'Stored encrypted; never displayed again after saving.' },
  { key: 'adminEmail', label: 'E2E platform-admin email', placeholder: 'admin-test@example.invalid', description: 'Dedicated test-project account with test-only permissions.' },
  { key: 'adminPassword', label: 'E2E platform-admin password', placeholder: 'Enter test account password', type: 'password', description: 'Stored encrypted; never displayed again after saving.' },
  { key: 'identityVerificationId', label: 'Identity verification fixture UUID', placeholder: '00000000-0000-4000-8000-000000000000', description: 'A disposable fixture ID from the test database.' },
  { key: 'providerReference', label: 'Provider lifecycle test reference', placeholder: 'test-reference', description: 'Optional test-only provider reference.' },
  { key: 'webhookSecret', label: 'Provider lifecycle webhook test secret', placeholder: 'Enter test webhook secret', type: 'password', description: 'Optional; stored encrypted in Vault.' },
  { key: 'storefrontHost', label: 'Optional test storefront host', placeholder: 'test-storefront.example.invalid', description: 'Optional test hostname used by storefront E2E scenarios.' },
];

async function invokePlatformTestEnvironment(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-test-environment', { body });
  if (error) throw error;
  if (!data?.success) throw new Error(data?.error || 'Test environment request failed.');
  return data;
}

export default function PlatformTestEnvironment() {
  const [config, setConfig] = useState<EnvironmentConfig>({
    name: 'Disposable verification environment',
    repository: '',
    ref: 'refs/heads/main',
    workflow: '',
    oidcAudience: 'degame-ci',
    supabaseUrl: '',
  });
  const [secrets, setSecrets] = useState<SecretValues>(emptySecrets);
  const [configured, setConfigured] = useState<string[]>([]);
  const [environmentId, setEnvironmentId] = useState<string | undefined>();
  const [expectedVersion, setExpectedVersion] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [show, setShow] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await invokePlatformTestEnvironment({ action: 'get' });
      if (data.environment) {
        const row = data.environment;
        setEnvironmentId(row.id);
        setConfig({
          id: row.id,
          name: row.name || '',
          repository: row.config?.repository || '',
          ref: row.config?.ref || 'refs/heads/main',
          workflow: row.config?.workflow || '',
          oidcAudience: row.config?.oidcAudience || 'degame-ci',
          supabaseUrl: row.config?.supabaseUrl || '',
        });
        setExpectedVersion(Number(row.version));
        setConfigured(Array.isArray(row.configuredSecrets) ? row.configuredSecrets : []);
      } else {
        setConfigured([]);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load test environment configuration.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const save = async () => {
    if (!config.name.trim() || !config.repository.trim() || !config.ref.trim() || !config.workflow.trim()) {
      toast.error('Environment name, repository, branch/ref and workflow are required.');
      return;
    }
    if (!/^https:\/\//i.test(config.supabaseUrl)) {
      toast.error('Enter the HTTPS URL of the disposable test Supabase project.');
      return;
    }
    if (config.repository.includes(' ') || config.ref.includes(' ') || !/^[A-Za-z0-9._:-]+$/.test(config.oidcAudience)) {
      toast.error('Repository/ref cannot contain spaces and OIDC audience must use letters, digits, dot, underscore, colon or hyphen.');
      return;
    }
    setSaving(true);
    try {
      const data = await invokePlatformTestEnvironment({
        action: 'save',
        environmentId,
        expectedVersion,
        config: {
          name: config.name.trim(),
          repository: config.repository.trim(),
          ref: config.ref.trim(),
          workflow: config.workflow.trim(),
          oidcAudience: config.oidcAudience.trim(),
          supabaseUrl: config.supabaseUrl.trim(),
        },
        secrets: Object.fromEntries(Object.entries(secrets).filter(([, value]) => value.trim().length > 0)),
      });
      setEnvironmentId(data.environmentId);
      setExpectedVersion(Number(data.version));
      setConfigured(data.configuredSecrets || []);
      setSecrets(emptySecrets);
      toast.success('Verification environment saved securely. No rebuild is required for secret rotation.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save test environment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Verification Environment" description="Configure disposable database and authenticated E2E fixtures without committing credentials or rebuilding the application.">
      <div className="mx-auto max-w-5xl space-y-6">
        <Card className="border-amber-500/40 bg-amber-500/5">
          <CardContent className="flex gap-3 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
            <div className="space-y-1">
              <p className="font-medium">Test environment only</p>
              <p className="text-sm text-muted-foreground">Use a disposable DeGame test database and test-only accounts. Never paste production database URLs, service-role keys, or production user credentials here. Secrets are written server-side to Supabase Vault; the browser receives only configured/not-configured status.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>One-time GitHub connection</CardTitle>
            <CardDescription>These are non-secret repository variables used only to locate the control-plane endpoint. Test database credentials and E2E accounts are managed below and stay in Vault.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><code>DEGAME_CI_CONTROL_URL</code> — control project Edge Function URL ending in <code>/functions/v1/ci-test-environment</code>.</p>
            <p><code>DEGAME_CI_CONTROL_PUBLISHABLE_KEY</code> — public publishable key for the control project, not a service-role key.</p>
            <p><code>DEGAME_CI_OIDC_AUDIENCE</code> — must exactly match the audience configured below.</p>
            <p className="text-muted-foreground">Set these once under GitHub repository Settings → Secrets and variables → Actions → Variables. Credential rotations after that are performed here without rebuilding or changing GitHub secrets.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Environment routing</CardTitle>
            <CardDescription>GitHub Actions authenticates using short-lived GitHub OIDC tokens. Repository, ref and workflow are checked server-side; no permanent CI bootstrap token is needed.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label>Environment name</Label><Input value={config.name} onChange={e => setConfig({ ...config, name: e.target.value })} /></div>
            <div className="space-y-2"><Label>GitHub repository (owner/name)</Label><Input value={config.repository} onChange={e => setConfig({ ...config, repository: e.target.value })} placeholder="owner/repository" /></div>
            <div className="space-y-2"><Label>Allowed Git ref</Label><Input value={config.ref} onChange={e => setConfig({ ...config, ref: e.target.value })} placeholder="refs/heads/main" /></div>
            <div className="space-y-2"><Label>Allowed workflow path</Label><Input value={config.workflow} onChange={e => setConfig({ ...config, workflow: e.target.value })} placeholder="owner/repository/.github/workflows/quality-gate.yml@refs/heads/main" /></div>
            <div className="space-y-2"><Label>GitHub OIDC audience</Label><Input value={config.oidcAudience} onChange={e => setConfig({ ...config, oidcAudience: e.target.value })} placeholder="degame-ci" /></div>
            <div className="space-y-2 md:col-span-2"><Label>Disposable Supabase project URL</Label><Input value={config.supabaseUrl} onChange={e => setConfig({ ...config, supabaseUrl: e.target.value })} placeholder="https://your-test-project.supabase.co" /></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5" /> Test credentials and fixtures</CardTitle>
            <CardDescription>Leave a field blank to keep its existing secret. Newly entered values replace the stored secret. No secret value is ever read back into this form.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {secretFields.map(field => (
              <div key={field.key} className="grid gap-2 md:grid-cols-[1fr_1.2fr] md:items-center">
                <div className="space-y-1">
                  <Label htmlFor={field.key}>{field.label}</Label>
                  <p className="text-xs text-muted-foreground">{field.description}</p>
                  <p className="text-xs">{configured.includes(field.key) ? <span className="inline-flex items-center gap-1 text-emerald-600"><CheckCircle2 className="h-3 w-3" /> Configured in Vault</span> : <span className="text-amber-600">Not configured · paste a dedicated test value</span>}</p>
                </div>
                <div className="relative">
                  <Input id={field.key} type={field.type === 'password' && !show[field.key] ? 'password' : 'text'} autoComplete="off" value={secrets[field.key]} placeholder={field.placeholder} onChange={e => setSecrets({ ...secrets, [field.key]: e.target.value })} />
                  {field.type === 'password' && <Button type="button" size="icon" variant="ghost" className="absolute right-1 top-1 h-8 w-8" aria-label={show[field.key] ? 'Hide secret' : 'Show secret'} onClick={() => setShow({ ...show, [field.key]: !show[field.key] })}>{show[field.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="h-4 w-4" /> {configured.length} secret fields configured · {environmentId ? 'UUID environment registered' : 'Not yet saved'}</div>
          <Button onClick={() => void save()} disabled={loading || saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Saving securely…' : 'Save verification environment'}</Button>
        </div>
        {loading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading secure environment status…</div>}
      </div>
    </AdminLayout>
  );
}
