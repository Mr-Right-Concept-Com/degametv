import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, Plus, Save, Trash2, RefreshCw, ShieldCheck } from 'lucide-react';

type BrandConfig = {
  platformName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: string;
  customDomain: string;
  controlDomain: string;
  releaseDomain: string;
  supportEmail: string;
  logoUrl: string;
  faviconUrl: string;
  pwaIconUrl: string;
  logoLightUrl: string;
  markUrl: string;
  markLightUrl: string;
  socialImageUrl: string;
  liveColor: string;
  mutedColor: string;
  textColor: string;
  fontDisplayFamily: string;
  fontBodyFamily: string;
};
type BrandProfile = {
  id: string;
  brand_key: string;
  brand_config: Record<string, unknown>;
  is_public: boolean;
  version: number;
  updated_at: string;
};
const blankConfig: BrandConfig = {
  platformName: 'DeGame', tagline: 'Entertainment Without Boundaries.', primaryColor: '#FFB400', secondaryColor: '#171717',
  accentColor: '#FFB400', backgroundColor: '#080808', fontFamily: 'Poppins',
  customDomain: '', controlDomain: '', releaseDomain: '', supportEmail: '',
  logoUrl: '/brand/degame-wordmark-on-dark.svg', logoLightUrl: '/brand/degame-wordmark-on-light.svg',
  markUrl: '/brand/degame-mark-on-dark.svg', markLightUrl: '/brand/degame-mark-on-light.svg',
  faviconUrl: '/brand/degame-favicon.svg', pwaIconUrl: '/brand/degame-app-icon.svg',
  socialImageUrl: '/brand/degame-app-icon.svg',
  liveColor: '#ED1C18', mutedColor: '#A1A1AA', textColor: '#FFFFFF',
  fontDisplayFamily: 'Poppins', fontBodyFamily: 'Poppins',
};

async function brandingRequest(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-platform-branding', { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export default function PlatformBrandProfiles() {
  const [profiles, setProfiles] = useState<BrandProfile[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [brandKey, setBrandKey] = useState('');
  const [config, setConfig] = useState<BrandConfig>(blankConfig);
  const [isPublic, setIsPublic] = useState(false);
  const [reason, setReason] = useState('');
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const selected = profiles.find(profile => profile.id === selectedId) ?? null;

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await brandingRequest({ action: 'list' });
      const rows = Array.isArray(data?.brands) ? data.brands as BrandProfile[] : [];
      setProfiles(rows);
      if (selectedId && !rows.some(row => row.id === selectedId)) setSelectedId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Brand profiles could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => { void loadProfiles(); }, [loadProfiles]);

  const selectProfile = (profile: BrandProfile) => {
    setSelectedId(profile.id);
    setCreating(false);
    setBrandKey(profile.brand_key);
    const raw = profile.brand_config ?? {};
    const next = Object.fromEntries(Object.keys(blankConfig).map(key => [
      key,
      typeof raw[key] === 'string' ? raw[key] : '',
    ])) as BrandConfig;
    if (profile.brand_key === 'platform.default') {
      if (next.platformName === 'DeGameTV') next.platformName = 'DeGame';
      if (/^(Your experience\. Your platform\.|Your cinema\. Your premiere\.)$/i.test(next.tagline) || !next.tagline) next.tagline = 'Entertainment Without Boundaries.';
      if (!next.primaryColor || next.primaryColor.toLowerCase() === '#ed1c18') next.primaryColor = '#FFB400';
      if (!next.accentColor || next.accentColor.toLowerCase() === '#ffffff') next.accentColor = '#FFB400';
      if (!next.fontFamily || next.fontFamily.toLowerCase() === 'inter') next.fontFamily = 'Poppins';
      if (!next.secondaryColor || next.secondaryColor.toLowerCase() === '#101820') next.secondaryColor = '#171717';
      if (!next.backgroundColor || ['#f4f5f7', '#ffffff'].includes(next.backgroundColor.toLowerCase())) next.backgroundColor = '#080808';
      if (!next.fontDisplayFamily || next.fontDisplayFamily.toLowerCase() === 'inter') next.fontDisplayFamily = 'Poppins';
      if (!next.fontBodyFamily || next.fontBodyFamily.toLowerCase() === 'inter') next.fontBodyFamily = 'Poppins';
      if (!next.logoUrl || /degametv|platform-icon/i.test(next.logoUrl)) next.logoUrl = '/brand/degame-wordmark-on-dark.svg';
      if (!next.logoLightUrl || /degametv|platform-icon/i.test(next.logoLightUrl)) next.logoLightUrl = '/brand/degame-wordmark-on-light.svg';
      if (!next.markUrl || /degametv|platform-icon/i.test(next.markUrl)) next.markUrl = '/brand/degame-mark-on-dark.svg';
      if (!next.markLightUrl || /degametv|platform-icon/i.test(next.markLightUrl)) next.markLightUrl = '/brand/degame-mark-on-light.svg';
      if (!next.faviconUrl || /degametv|platform-icon/i.test(next.faviconUrl)) next.faviconUrl = '/brand/degame-favicon.svg';
      if (!next.pwaIconUrl || /degametv|platform-icon/i.test(next.pwaIconUrl)) next.pwaIconUrl = '/brand/degame-app-icon.svg';
      if (!next.liveColor) next.liveColor = '#ED1C18';
      if (!next.mutedColor || ['#626777', '#6b7280'].includes(next.mutedColor.toLowerCase())) next.mutedColor = '#A1A1AA';
      if (!next.textColor || ['#17191c', '#171923', '#1f2937'].includes(next.textColor.toLowerCase())) next.textColor = '#FFFFFF';
      if (!next.socialImageUrl || /degametv|platform-icon/i.test(next.socialImageUrl)) next.socialImageUrl = '/brand/degame-app-icon.svg';
    }
    setConfig(next);
    setIsPublic(profile.is_public);
    setReason('');
  };

  const startCreate = () => {
    setSelectedId(null);
    setCreating(true);
    setBrandKey('');
    setConfig(blankConfig);
    setIsPublic(false);
    setReason('');
  };

  const save = async () => {
    if (!brandKey.trim() || !/^[a-z][a-z0-9._-]{1,95}$/.test(brandKey.trim())) {
      toast.error('Brand key must be a lowercase namespaced key, for example platform.partner.');
      return;
    }
    if (!config.platformName.trim()) {
      toast.error('Enter a platform name.');
      return;
    }
    if (reason.trim().length < 3) {
      toast.error('Enter an audit reason for this branding change.');
      return;
    }
    setSaving(true);
    try {
      const body = creating
        ? { action: 'create', brandKey: brandKey.trim(), brandConfig: config, isPublic, reason: reason.trim() }
        : {
            action: 'update',
            brandKey: brandKey.trim(),
            brandConfig: config,
            isPublic,
            expectedVersion: selected?.version,
            reason: reason.trim(),
          };
      const data = await brandingRequest(body);
      if (!data?.success) throw new Error('Brand profile change was rejected.');
      toast.success(creating ? 'Brand profile created.' : 'Brand profile updated.');
      await loadProfiles();
      if (data.brand?.id) setSelectedId(data.brand.id);
      setCreating(false);
      setReason('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Brand profile could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selected || selected.brand_key === 'platform.default') return;
    if (!window.confirm('Delete brand profile ' + selected.brand_key + '? This cannot be undone.')) return;
    if (reason.trim().length < 3) {
      toast.error('Enter an audit reason before deleting this profile.');
      return;
    }
    setSaving(true);
    try {
      const data = await brandingRequest({
        action: 'delete',
        brandKey: selected.brand_key,
        expectedVersion: selected.version,
        reason: reason.trim(),
      });
      if (!data?.success) throw new Error('Brand profile deletion was rejected.');
      toast.success('Brand profile deleted.');
      setSelectedId(null);
      setReason('');
      await loadProfiles();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Brand profile could not be deleted.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Brand Profiles" description="Create, read, update and delete UUID-backed platform brand profiles. Platform admins control the identity and appearance without changing application code.">
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2">Profiles <Button size="icon" variant="ghost" onClick={() => void loadProfiles()} aria-label="Refresh profiles"><RefreshCw className="h-4 w-4" /></Button></CardTitle>
            <CardDescription>Each profile has a stable UUID and versioned audit history.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button className="w-full" onClick={startCreate}><Plus className="mr-2 h-4 w-4" />New profile</Button>
            {loading && <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading profiles…</div>}
            {!loading && profiles.map(profile => (
              <button key={profile.id} type="button" onClick={() => selectProfile(profile)} className={'w-full rounded-lg border p-3 text-left transition-colors ' + (selectedId === profile.id ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50')}>
                <span className="block font-medium">{typeof profile.brand_config?.platformName === 'string' ? profile.brand_config.platformName : profile.brand_key}</span>
                <span className="block text-xs text-muted-foreground">{profile.brand_key}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{profile.is_public ? 'Public' : 'Private'} · v{profile.version}</span>
              </button>
            ))}
            {!loading && profiles.length === 0 && <p className="py-4 text-sm text-muted-foreground">No brand profiles found.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{creating ? 'Create brand profile' : selected ? 'Edit brand profile' : 'Select a profile'}</CardTitle>
            <CardDescription>{selected ? 'UUID: ' + selected.id : 'Profile records are identified by generated UUIDs. The default profile cannot be deleted.'}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {(creating || selected) ? <>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border p-4" style={{ backgroundColor: config.backgroundColor || "#080808", color: config.textColor || "#FFFFFF" }}>
                  <div className="mb-3 flex min-h-10 items-center justify-between gap-3">
                    <img src={config.logoUrl || blankConfig.logoUrl} alt={(config.platformName || "DeGame") + " wordmark"} className="h-9 max-w-[220px] object-contain object-left" />
                    <span className="shrink-0 text-[10px] font-semibold tracking-wider" style={{ color: config.liveColor || "#ED1C18" }}>● LIVE</span>
                  </div>
                  <p className="text-sm font-medium">{config.platformName || "DeGame"}</p>
                  <p className="mt-1 text-xs" style={{ color: config.mutedColor || "#A1A1AA" }}>{config.tagline || "Entertainment Without Boundaries."}</p>
                  <button type="button" disabled className="mt-4 rounded-md px-4 py-2 text-xs font-semibold" style={{ backgroundColor: config.primaryColor || "#FFB400", color: "#080808" }}>Primary action preview</button>
                </div>
                <div className="rounded-xl border bg-white p-4 text-black">
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Light surface preview</p>
                  <img src={config.logoLightUrl || blankConfig.logoLightUrl} alt={(config.platformName || "DeGame") + " wordmark on light"} className="h-9 max-w-[220px] object-contain object-left" />
                  <p className="mt-3 text-xs text-neutral-600">Use the supplied light wordmark on light surfaces. Gold is reserved for shapes, never small text on white.</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Preview only. Saving a supported profile change updates connected clients at runtime; no frontend rebuild is required. Asset fields accept approved same-origin paths or HTTPS URLs and do not upload files.</p>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2"><Label>Brand key</Label><Input value={brandKey} onChange={e => setBrandKey(e.target.value)} disabled={!creating || brandKey === 'platform.default'} placeholder="platform.partner" /></div>
                <div className="space-y-2"><Label>Platform name</Label><Input value={config.platformName} onChange={e => setConfig({ ...config, platformName: e.target.value })} placeholder="Enter platform name" /></div>
                <div className="space-y-2"><Label>Tagline</Label><Input value={config.tagline} onChange={e => setConfig({ ...config, tagline: e.target.value })} /></div>
                <div className="space-y-2"><Label>Support email</Label><Input type="email" value={config.supportEmail} onChange={e => setConfig({ ...config, supportEmail: e.target.value })} /></div>
                <div className="space-y-2"><Label>Primary action colour · Marquee Gold</Label><Input value={config.primaryColor} onChange={e => setConfig({ ...config, primaryColor: e.target.value })} placeholder="#FFB400" /></div>
                <div className="space-y-2"><Label>Secondary color</Label><Input value={config.secondaryColor} onChange={e => setConfig({ ...config, secondaryColor: e.target.value })} placeholder="#000000" /></div>
                <div className="space-y-2"><Label>Accent / highlights · Marquee Gold</Label><Input value={config.accentColor} onChange={e => setConfig({ ...config, accentColor: e.target.value })} placeholder="#FFB400" /></div>
                <div className="space-y-2"><Label>Background colour · Midnight Black</Label><Input value={config.backgroundColor} onChange={e => setConfig({ ...config, backgroundColor: e.target.value })} placeholder="#080808" /></div>
                <div className="space-y-2"><Label>Live state colour · Live Red only</Label><Input value={config.liveColor} onChange={e => setConfig({ ...config, liveColor: e.target.value })} placeholder="#ED1C18" /></div>
                <div className="space-y-2"><Label>Muted text colour · Soft Grey</Label><Input value={config.mutedColor} onChange={e => setConfig({ ...config, mutedColor: e.target.value })} placeholder="#A1A1AA" /></div>
                <div className="space-y-2"><Label>Primary text colour · Pure White</Label><Input value={config.textColor} onChange={e => setConfig({ ...config, textColor: e.target.value })} placeholder="#FFFFFF" /></div>
                <div className="space-y-2"><Label>Font family (legacy shared setting)</Label><Input value={config.fontFamily} onChange={e => setConfig({ ...config, fontFamily: e.target.value })} /></div>
                <div className="space-y-2"><Label>Display font family</Label><Input value={config.fontDisplayFamily} onChange={e => setConfig({ ...config, fontDisplayFamily: e.target.value })} placeholder="Poppins" /></div>
                <div className="space-y-2"><Label>Body font family</Label><Input value={config.fontBodyFamily} onChange={e => setConfig({ ...config, fontBodyFamily: e.target.value })} placeholder="Poppins" /></div>
                <div className="space-y-2"><Label>Custom domain</Label><Input value={config.customDomain} onChange={e => setConfig({ ...config, customDomain: e.target.value })} placeholder="brand.example.com" /></div>
                <div className="space-y-2"><Label>Control domain</Label><Input value={config.controlDomain} onChange={e => setConfig({ ...config, controlDomain: e.target.value })} placeholder="example.com" /></div>
                <div className="space-y-2"><Label>Release domain</Label><Input value={config.releaseDomain} onChange={e => setConfig({ ...config, releaseDomain: e.target.value })} placeholder="watch.example.com" /></div>
                <div className="space-y-2"><Label>Primary wordmark · dark surface</Label><Input value={config.logoUrl} onChange={e => setConfig({ ...config, logoUrl: e.target.value })} /></div>
                <div className="space-y-2"><Label>Wordmark · light surface</Label><Input value={config.logoLightUrl} onChange={e => setConfig({ ...config, logoLightUrl: e.target.value })} /></div>
                <div className="space-y-2"><Label>Brand mark · dark surface</Label><Input value={config.markUrl} onChange={e => setConfig({ ...config, markUrl: e.target.value })} /></div>
                <div className="space-y-2"><Label>Brand mark · light surface</Label><Input value={config.markLightUrl} onChange={e => setConfig({ ...config, markLightUrl: e.target.value })} /></div>
                <div className="space-y-2"><Label>Favicon URL</Label><Input value={config.faviconUrl} onChange={e => setConfig({ ...config, faviconUrl: e.target.value })} /></div>
                <div className="space-y-2"><Label>PWA App Icon URL</Label><Input value={config.pwaIconUrl} onChange={e => setConfig({ ...config, pwaIconUrl: e.target.value })} /></div>
                <div className="space-y-2"><Label>Social / Open Graph image URL</Label><Input value={config.socialImageUrl} onChange={e => setConfig({ ...config, socialImageUrl: e.target.value })} /></div>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} /> Public profile</label>
              <div className="space-y-2"><Label>Audit reason</Label><Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Why is this brand profile being changed?" /></div>
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  {selected && selected.brand_key !== 'platform.default' && <Button variant="destructive" onClick={() => void remove()} disabled={saving}><Trash2 className="mr-2 h-4 w-4" />Delete profile</Button>}
                </div>
                <Button onClick={() => void save()} disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Saving…' : creating ? 'Create profile' : 'Save changes'}</Button>
              </div>
              {selected?.brand_key === 'platform.default' && <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" />The default platform identity is protected from deletion.</p>}
            </> : <p className="py-10 text-sm text-muted-foreground">Choose a profile or create a new one.</p>}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
