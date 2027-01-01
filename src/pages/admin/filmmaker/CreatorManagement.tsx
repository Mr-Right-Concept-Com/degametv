import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { runCreatorAdminAction, type CreatorAdminAction } from '@/lib/admin/creatorAdminActions';
import type { Tables } from '@/integrations/supabase/types';
import { invalidateCreatorAdminQueries } from '@/services/realtimeUpdateService';
import { toast } from 'sonner';
import { CheckCircle2, RefreshCw, Search, ShieldCheck, Users, Video, Loader2, Star, Ban, RotateCcw } from 'lucide-react';

type StudioAccount = Pick<Tables<'studio_accounts'>, 'id' | 'user_id' | 'tier' | 'status' | 'verification_status' | 'entity_type' | 'company_name' | 'rights_declared' | 'created_at'> & { instant_live_enabled: boolean; business_evidence_complete: boolean };
type CreatorContent = Pick<Tables<'content'>, 'id' | 'creator_id' | 'title' | 'status' | 'lifecycle_state' | 'is_featured' | 'created_at'>;
type ProfileSummary = Pick<Tables<'profiles'>, 'user_id' | 'full_name' | 'display_name' | 'email'>;
const TIERS = ['Viewer', 'Emerging Creator', 'Professional Creator', 'Entertainment Organisation'] as const;

function isBusinessAccount(account: StudioAccount) {
  return String(account.entity_type).toLowerCase() === 'business'
    || ['business', 'entertainment organisation'].includes(account.tier.toLowerCase());
}
function displayTier(value: string) {
  const normalized = value.toLowerCase();
  if (normalized === 'creator') return 'Emerging Creator';
  if (normalized === 'professional_creator') return 'Professional Creator';
  if (normalized === 'business') return 'Entertainment Organisation';
  if (normalized === 'viewer') return 'Viewer';
  return TIERS.find((tier) => tier.toLowerCase() === normalized) ?? value;
}
function hasBusinessEvidence(account: StudioAccount) {
  return account.business_evidence_complete;
}

export default function CreatorManagement() {
  const queryClient = useQueryClient();
  const [accounts, setAccounts] = useState<StudioAccount[]>([]);
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [content, setContent] = useState<CreatorContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState<string | null>(null);
  const [tab, setTab] = useState<'creators' | 'content'>('creators');
  const [search, setSearch] = useState('');
  const [reason, setReason] = useState('');
  const [tiers, setTiers] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    const [accountResult, contentResult] = await Promise.all([
      supabase.functions.invoke('admin-studio-management', { body: { action: 'list_creator_accounts', limit: 250 } }),
      supabase.from('content').select('id,creator_id,title,status,lifecycle_state,is_featured,created_at').order('created_at', { ascending: false }).limit(150),
    ]);
    if (accountResult.error) toast.error('Could not load creator accounts. Check administrator access and retry.');
    if (contentResult.error) toast.error(`Could not load creator content: ${contentResult.error.message}`);
    const nextAccounts = (accountResult.data?.accounts ?? []) as StudioAccount[];
    setAccounts(nextAccounts);
    setProfiles((accountResult.data?.profiles ?? []) as ProfileSummary[]);
    setContent((contentResult.data ?? []) as CreatorContent[]);
    setLoading(false);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const profileByUser = useMemo(() => new Map(profiles.map((profile) => [profile.user_id, profile])), [profiles]);
  const filteredAccounts = useMemo(() => accounts.filter((account) => {
    const profile = profileByUser.get(account.user_id);
    const haystack = [profile?.display_name, profile?.full_name, profile?.email, account.company_name, account.tier, account.status]
      .filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(search.toLowerCase());
  }), [accounts, profileByUser, search]);
  const filteredContent = useMemo(() => content.filter((item) => {
    const account = accounts.find((row) => row.user_id === item.creator_id);
    const profile = account ? profileByUser.get(account.user_id) : undefined;
    return [item.title, profile?.display_name, profile?.full_name, item.status, item.lifecycle_state]
      .filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase());
  }), [content, accounts, profileByUser, search]);

  const runRpc = async (key: string, name: string, args: Record<string, unknown>) => {
    setWorking(key);
    try {
      let payload: CreatorAdminAction;
      if (name === 'review_studio_account') {
        payload = { action: 'review_studio_application', accountId: String(args.p_account_id), decision: args.p_decision as 'approved' | 'rejected', reason: String(args.p_reason ?? '') };
      } else if (name === 'admin_manage_creator') {
        payload = { action: 'manage_creator', userId: String(args.p_user_id), creatorAction: args.p_action as 'approve' | 'reject' | 'suspend' | 'update_tier', ...(typeof args.p_tier === 'string' ? { tier: args.p_tier as 'Viewer' | 'Emerging Creator' | 'Professional Creator' | 'Entertainment Organisation' } : {}), ...(typeof args.p_reason === 'string' ? { reason: args.p_reason } : {}) };
      } else if (name === 'admin_moderate_creator_content') {
        payload = { action: 'moderate_creator_content', contentId: String(args.p_content_id), contentAction: args.p_action as 'feature' | 'unfeature' | 'takedown' | 'restore', ...(typeof args.p_reason === 'string' ? { reason: args.p_reason } : {}) };
      } else if (name === 'admin_set_creator_live_permission') {
        payload = { action: 'set_creator_live_permission', userId: String(args.p_user_id), enabled: args.p_action === 'enable', ...(typeof args.p_reason === 'string' ? { reason: args.p_reason } : {}) };
      } else {
        throw new Error('Unsupported creator management action.');
      }
      await runCreatorAdminAction(payload);
      invalidateCreatorAdminQueries(queryClient);
      await refresh();
      toast.success('Creator management action completed.');
      setReason('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The action could not be completed.');
    } finally {
      setWorking(null);
    }
  };

  const manageCreator = async (account: StudioAccount, action: 'approve' | 'reject' | 'suspend' | 'update_tier') => {
    const selectedTier = tiers[account.user_id] ?? displayTier(account.tier);
    if (action === 'reject' || action === 'suspend') {
      if (reason.trim().length < 10) { toast.error('Enter a reason of at least 10 characters.'); return; }
    }
    if (action === 'update_tier' && selectedTier === 'Entertainment Organisation' && (!isBusinessAccount(account) || !hasBusinessEvidence(account))) {
      toast.error('Entertainment Organisation requires completed Studio/KYB review and verified business evidence. Complete the evidence-checking Studio review first.');
      return;
    }
    if (action === 'approve' && selectedTier === 'Entertainment Organisation' && !isBusinessAccount(account)) {
      toast.error('Entertainment Organisation approval must use a Studio application so its identity and business-document checks run.');
      return;
    }
    if ((action === 'approve' || action === 'reject') && isBusinessAccount(account)) {
      if (reason.trim().length < 10) { toast.error('Studio application decisions require a reason of at least 10 characters.'); return; }
      await runRpc(`${account.id}:${action}`, 'review_studio_account', {
        p_account_id: account.id,
        p_decision: action === 'approve' ? 'approved' : 'rejected',
        p_reason: reason.trim(),
      });
      return;
    }
    await runRpc(`${account.id}:${action}`, 'admin_manage_creator', {
      p_user_id: account.user_id,
      p_action: action,
      ...(action === 'approve' || action === 'update_tier' ? { p_tier: action === 'approve' ? (selectedTier === 'Viewer' ? 'Emerging Creator' : selectedTier) : selectedTier } : {}),
      ...(reason.trim() ? { p_reason: reason.trim() } : {}),
    });
  };

  const moderateContent = async (item: CreatorContent, action: 'feature' | 'unfeature' | 'takedown' | 'restore') => {
    if ((action === 'takedown' || action === 'restore') && reason.trim().length < 10) {
      toast.error('Enter a moderation reason of at least 10 characters.'); return;
    }
    await runRpc(`${item.id}:${action}`, 'admin_moderate_creator_content', {
      p_content_id: item.id, p_action: action, ...(reason.trim() ? { p_reason: reason.trim() } : {}),
    });
  };

  const setLivePermission = async (account: StudioAccount, enabled: boolean) => {
    await runRpc(`${account.id}:live`, 'admin_set_creator_live_permission', {
      p_user_id: account.user_id, p_action: enabled ? 'enable' : 'disable',
      ...(reason.trim() ? { p_reason: reason.trim() } : {}),
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-primary" /><h1 className="text-2xl font-semibold">Creator Management & Moderation</h1></div>
            <p className="mt-1 text-sm text-muted-foreground">Manage creator accounts, tiers, instant-live permissions and published content through audited server-side actions.</p>
          </div>
          <Button variant="outline" onClick={() => void refresh()} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Card><CardContent className="flex items-center gap-3 p-4"><Users className="h-5 w-5 text-primary" /><div><p className="text-2xl font-semibold">{accounts.length}</p><p className="text-xs text-muted-foreground">Creator accounts</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4"><Video className="h-5 w-5 text-primary" /><div><p className="text-2xl font-semibold">{content.length}</p><p className="text-xs text-muted-foreground">Recent content records</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4"><CheckCircle2 className="h-5 w-5 text-primary" /><div><p className="text-2xl font-semibold">{accounts.filter((row) => row.status === 'approved').length}</p><p className="text-xs text-muted-foreground">Approved accounts</p></div></CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Admin action reason</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="creator-admin-reason">Required for rejection, suspension, takedown, restore and Studio review</Label>
            <Textarea id="creator-admin-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Enter the decision or moderation reason (minimum 10 characters where required)." rows={2} />
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant={tab === 'creators' ? 'default' : 'outline'} onClick={() => setTab('creators')}>Creators</Button>
          <Button variant={tab === 'content' ? 'default' : 'outline'} onClick={() => setTab('content')}>Content moderation</Button>
          <div className="relative ml-auto min-w-[220px] flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search creators or content" /></div>
        </div>

        {loading ? <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Loading creator management…</div> : tab === 'creators' ? (
          <div className="space-y-3">
            {filteredAccounts.map((account) => {
              const profile = profileByUser.get(account.user_id);
              const business = isBusinessAccount(account);
              const liveEnabled = account.instant_live_enabled === true;
              return <Card key={account.id}>
                <CardContent className="space-y-4 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h3 className="font-semibold">{profile?.display_name || profile?.full_name || account.company_name || 'Creator account'}</h3><p className="text-xs text-muted-foreground">{profile?.email || account.user_id}</p><div className="mt-2 flex flex-wrap gap-2"><Badge variant="outline">{displayTier(account.tier)}</Badge><Badge variant={account.status === 'approved' ? 'default' : 'secondary'}>{account.status}</Badge><Badge variant="outline">{account.verification_status}</Badge>{business && <Badge variant="secondary">Studio / Organisation</Badge>}</div></div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground"><span>Instant live</span><Badge variant={liveEnabled ? 'default' : 'outline'}>{liveEnabled ? 'Enabled' : 'Disabled'}</Badge></div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                    <div className="space-y-1"><Label htmlFor={`tier-${account.id}`}>Creator tier</Label><select id={`tier-${account.id}`} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={tiers[account.user_id] ?? displayTier(account.tier)} onChange={(event) => setTiers((current) => ({ ...current, [account.user_id]: event.target.value }))}>{TIERS.map((tier) => <option key={tier} value={tier}>{tier}</option>)}</select></div>
                    <div className="flex flex-wrap items-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => void manageCreator(account, 'update_tier')} disabled={working !== null || (tiers[account.user_id] ?? displayTier(account.tier)) === displayTier(account.tier)}><CheckCircle2 className="mr-1 h-4 w-4" />Save tier</Button>
                      {account.status === 'pending' || account.status === 'rejected' ? <><Button size="sm" onClick={() => void manageCreator(account, 'approve')} disabled={working !== null}><CheckCircle2 className="mr-1 h-4 w-4" />Approve</Button><Button size="sm" variant="destructive" onClick={() => void manageCreator(account, 'reject')} disabled={working !== null}><Ban className="mr-1 h-4 w-4" />Reject</Button></> : null}
                      {account.status === 'approved' && <><Button size="sm" variant="outline" onClick={() => void setLivePermission(account, !liveEnabled)} disabled={working !== null || account.tier === 'Viewer'}>{liveEnabled ? 'Disable live' : 'Enable live'}</Button><Button size="sm" variant="destructive" onClick={() => void manageCreator(account, 'suspend')} disabled={working !== null}><Ban className="mr-1 h-4 w-4" />Suspend</Button></>}
                    </div>
                  </div>
                  {business && !hasBusinessEvidence(account) && <p className="text-xs text-amber-600">Organisation tier changes are locked until Studio/KYB evidence is verified. Studio application decisions use the evidence-checking review_studio_account RPC.</p>}
                  {working?.startsWith(`${account.id}:`) && <p className="flex items-center text-xs text-muted-foreground"><Loader2 className="mr-1 h-3 w-3 animate-spin" />Applying audited action…</p>}
                </CardContent>
              </Card>;
            })}
            {!filteredAccounts.length && <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No creator accounts match this search.</CardContent></Card>}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredContent.map((item) => {
              const account = accounts.find((row) => row.user_id === item.creator_id);
              const profile = account ? profileByUser.get(account.user_id) : undefined;
              const lifecycle = String(item.lifecycle_state);
              const canFeature = item.status === 'published' && ['PUBLISHED', 'UPDATED'].includes(lifecycle);
              const canTakedown = ['published', 'scheduled'].includes(String(item.status)) && ['APPROVED', 'SCHEDULED', 'PUBLISHED', 'UPDATED'].includes(lifecycle);
              const canRestore = String(item.status) === 'archived' && lifecycle === 'WITHDRAWN';
              return <Card key={item.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0"><h3 className="truncate font-medium">{item.title || 'Untitled content'}</h3><p className="text-xs text-muted-foreground">{profile?.display_name || profile?.full_name || 'Creator'} · {String(item.status)} · {lifecycle}</p><div className="mt-1 flex gap-2">{item.is_featured && <Badge><Star className="mr-1 h-3 w-3" />Featured</Badge>}</div></div>
                <div className="flex flex-wrap gap-2">
                  {canFeature && <Button size="sm" variant="outline" onClick={() => void moderateContent(item, item.is_featured ? 'unfeature' : 'feature')} disabled={working !== null}>{item.is_featured ? 'Unfeature' : 'Feature'}</Button>}
                  {canTakedown && <Button size="sm" variant="destructive" onClick={() => void moderateContent(item, 'takedown')} disabled={working !== null}>Takedown</Button>}
                  {canRestore && <Button size="sm" variant="outline" onClick={() => void moderateContent(item, 'restore')} disabled={working !== null}><RotateCcw className="mr-1 h-4 w-4" />Restore to draft</Button>}
                </div>
              </CardContent></Card>;
            })}
            {!filteredContent.length && <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No creator content matches this search.</CardContent></Card>}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
