import { useCallback, useEffect, useRef, useState } from 'react';
import { StudioLayout } from '@/components/studio/StudioLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { usePageTitle } from '@/hooks/usePageTitle';
import { toast } from 'sonner';
import { invokeFn } from '@/lib/invokeFn';
import { z } from 'zod';
import { Trash2, UserPlus, Megaphone } from 'lucide-react';

const ROLES = { ADMIN: 'Administrator', PRODUCER: 'Producer', BROADCASTER: 'Broadcaster', FINANCE_VIEWER: 'Finance Viewer', MODERATOR: 'Moderator' } as const;
const canonicalRoleLabel = (role: string) => ({ OWNER: 'Owner', ADMIN: 'Admin', EDITOR: 'Editor', MEMBER: 'Member' } as Record<string, string>)[role] ?? ROLES[role as keyof typeof ROLES] ?? 'Member';
const inviteSchema = z.object({ email: z.string().trim().email('Enter a valid email').max(255), role: z.enum(['ADMIN', 'PRODUCER', 'BROADCASTER', 'FINANCE_VIEWER', 'MODERATOR']) });
type StudioAccount = { id: string; user_id: string; tier: string; company_name: string | null; rights_declared: boolean; seats: number; status: string; base_currency: string | null; role: string | null; isOwner: boolean };
type TeamMember = { id: string; user_id: string; role: string; revoked_at: string | null };
type TeamInvitation = { id: string; email: string; role: string };
type StudioEvent = { id: string; title: string; slug: string; banner_url: string | null };
type PromoBanner = { id: string; title: string; placement: string; is_active: boolean; status: string };
const bannerSchema = z.object({
  screeningId: z.string().uuid('Choose an event'),
  imageUrl: z.string().trim().url('Enter a valid image URL'),
  placement: z.enum(['home', 'cinema', 'all']),
});

export default function StudioTeam() {
  usePageTitle('Team & Promotion — Studio');
  const { user } = useAuth();
  const userId = user?.id;
  const [acct, setAcct] = useState<StudioAccount | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [pendingInvitations, setPendingInvitations] = useState<TeamInvitation[]>([]);
  const [myInvitations, setMyInvitations] = useState<TeamInvitation[]>([]);
  const [invite, setInvite] = useState({ email: '', role: 'PRODUCER' });
  const [events, setEvents] = useState<StudioEvent[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [req, setReq] = useState({ screeningId: '', imageUrl: '', placement: 'home' });
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [dataOwnerId, setDataOwnerId] = useState<string | null>(null);
  const loadGeneration = useRef(0);
  const previousUserId = useRef(userId);
  const currentUserIdRef = useRef(userId);
  currentUserIdRef.current = userId;

  const load = useCallback(async () => {
    const generation = ++loadGeneration.current;
    const isCurrent = () => generation === loadGeneration.current && currentUserIdRef.current === userId;
    if (currentUserIdRef.current !== userId) return;
    if (!userId) {
      setDataOwnerId(null);
      setAcct(null); setMembers([]); setPendingInvitations([]); setMyInvitations([]);
      setEvents([]); setBanners([]); setLoadErrors([]); setLoading(false);
      return;
    }
    setDataOwnerId(null);
    setLoading(true);
    setLoadErrors([]);
    const issues: string[] = [];
    try {
      const [studioResult, contentResult, bannerResult] = await Promise.all([
        invokeFn<{studios:StudioAccount[]}>('creator-onboarding',{action:'list_my_studios'}),
        supabase.from('content').select('id').eq('creator_id', userId),
        supabase.from('promo_banners').select('*').eq('owner_id', userId).order('created_at', { ascending: false }),
      ]);
      if (!isCurrent()) return;
      const a = studioResult.ok ? (studioResult.data?.studios ?? []).find(s => s.status === 'approved') ?? studioResult.data?.studios?.[0] ?? null : null;
      if (!studioResult.ok) issues.push('Studio access');
      setAcct(a);
      if (bannerResult.error) { issues.push('Banner requests'); setBanners([]); }
      else setBanners(bannerResult.data ?? []);
      if (contentResult.error) { issues.push('Event catalogue'); setEvents([]); }
      else {
        const ids = (contentResult.data ?? []).map(x => x.id);
        if (ids.length) {
          const { data: screeningRows, error: screeningError } = await supabase.from('screenings').select('id, title, slug, banner_url').in('content_id', ids);
          if (!isCurrent()) return;
          if (screeningError) { issues.push('Events'); setEvents([]); }
          else setEvents(screeningRows ?? []);
        } else setEvents([]);
      }
      const invitations = await invokeFn<{invitations:TeamInvitation[]}>('creator-onboarding',{action:'list_invitations'});
      if (!isCurrent()) return;
      if (invitations.ok) setMyInvitations(invitations.data?.invitations ?? []);
      else { issues.push('Invitations'); setMyInvitations([]); }
      if (a?.id && (a.isOwner || a.role === 'ADMIN')) {
        const team = await invokeFn<{members:TeamMember[];invitations:TeamInvitation[]}>('creator-onboarding',{action:'list_team',studioAccountId:a.id});
        if (!isCurrent()) return;
        if (team.ok) { setMembers(team.data?.members ?? []); setPendingInvitations(team.data?.invitations ?? []); }
        else { issues.push('Team roster'); setMembers([]); setPendingInvitations([]); }
      } else { setMembers([]); setPendingInvitations([]); }
    } catch (error) {
      if (!isCurrent()) return;
      console.error('studio_team_load_failed', error);
      issues.push('Team workspace');
      setAcct(null); setMembers([]); setPendingInvitations([]); setMyInvitations([]); setEvents([]); setBanners([]);
    } finally {
      if (isCurrent()) { setLoadErrors(issues); setLoading(false); setDataOwnerId(userId); }
    }
  }, [userId]);
  useEffect(() => {
    void load();
    return () => { loadGeneration.current += 1; };
  }, [load]);
  useEffect(() => {
    if (previousUserId.current !== userId) {
      previousUserId.current = userId;
      setInvite({ email: '', role: 'PRODUCER' });
      setReq({ screeningId: '', imageUrl: '', placement: 'home' });
    }
  }, [userId]);

  const hasCurrentTeamData = Boolean(userId && dataOwnerId === userId);
  if (!hasCurrentTeamData) {
    return <StudioLayout title="Team & Promotion" description="Manage team seats and request homepage banners">
      <div role="status" aria-label="Loading team workspace" className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading team workspace…</div>
    </StudioLayout>;
  }

  // Team access is an entitlement of an approved Studio account, not a legacy paid Business tier.
  const canManageTeam = acct?.status === 'approved' && (acct.isOwner || acct.role === 'ADMIN');
  const canGrantAdmin = acct?.isOwner === true;
  // Stored roles remain canonical; UI capabilities are derived without rewriting the membership role model.
  const active = members.filter(member => !member.revoked_at);
  const revoked = members.filter(member => Boolean(member.revoked_at));
  const usedSeats = active.length + pendingInvitations.length;

  const sendInvite = async () => {
    const p = inviteSchema.safeParse(invite);
    if (!p.success) { toast.error(p.error.errors[0].message); return; }
    if (!acct?.id) { toast.error('An approved Studio account is required.'); return; }
    const result = await invokeFn<{invitation:{acceptanceToken:string}}>('creator-onboarding',{action:'invite',studioAccountId:acct.id,email:p.data.email.toLowerCase(),role:p.data.role});
    if (currentUserIdRef.current !== userId) return;
    if (!result.ok) { toast.error(result.error ?? 'Invitation failed.'); return; }
    toast.success(`Invitation created for ${p.data.email}. Share this one-time token securely: ${result.data?.invitation?.acceptanceToken ?? 'token unavailable'}`);
    setInvite({ email: '', role: 'PRODUCER' }); load();
  };

  const updateRole = async (id: string, role: string) => {
    if (!window.confirm(`Change this member's role to ${canonicalRoleLabel(role)}? Their permissions may change immediately.`)) return;
    const result = await invokeFn('creator-onboarding',{action:'update_member_role',membershipId:id,role});
    if (currentUserIdRef.current !== userId) return;
    if (!result.ok) toast.error(result.error ?? 'Role update failed.'); else { toast.success('Role updated'); load(); }
  };
  const remove = async (id: string) => {
    if (!window.confirm('Revoke this member’s Studio access? They will lose access to this workspace.')) return;
    const result = await invokeFn('creator-onboarding',{action:'revoke_member',membershipId:id});
    if (currentUserIdRef.current !== userId) return;
    if (!result.ok) toast.error(result.error ?? 'Member revocation failed.'); else { toast.success('Studio access revoked'); load(); }
  };

  const requestBanner = async () => {
    const p = bannerSchema.safeParse(req);
    if (!p.success) { toast.error(p.error.errors[0].message); return; }
    const ev = events.find(e => e.id === p.data.screeningId)!;
    const { error } = await supabase.from('promo_banners').insert({
      owner_id: userId!, screening_id: ev.id, title: ev.title, image_url: p.data.imageUrl,
      link_url: `/movie/${ev.slug}`, placement: p.data.placement, is_active: false,
    } );
    if (currentUserIdRef.current !== userId) return;
    if (error) toast.error(error.message); else { toast.success('Banner request sent for admin approval'); setReq({ screeningId: '', imageUrl: '', placement: 'home' }); load(); }
  };

  return (
    <StudioLayout title="Team & Promotion" description="Manage team seats and request homepage banners">
      {loadErrors.length > 0 && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"><p className="text-destructive">Some team workspace data is unavailable ({loadErrors.join(', ')}). Seat and member totals are not assumed to be zero.</p><Button type="button" size="sm" variant="outline" onClick={() => void load()}>Retry</Button></div>}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Team seats</CardTitle>
            <CardDescription>{loading ? 'Loading seat allocation…' : loadErrors.includes('Studio access') ? 'Seat allocation unavailable' : acct && acct.status !== 'approved' ? 'Team access pending Studio approval' : acct ? usedSeats + ' of ' + (acct.seats ?? 0) + ' seats used' : 'No approved Studio account'}</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {!loading && acct && acct.status !== 'approved' && <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Team invitations and permission changes unlock after your Studio account is approved.</p>}
            {!loading && !acct && !loadErrors.includes('Studio access') && <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">An approved Studio account is required before team seats can be managed.</p>}
            {canManageTeam && (
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1"><Label htmlFor="inv-email" className="sr-only">Email</Label>
                  <Input id="inv-email" placeholder="colleague@company.com" value={invite.email} onChange={e => setInvite(v => ({ ...v, email: e.target.value }))} /></div>
                <Select value={invite.role} onValueChange={v => setInvite(x => ({ ...x, role: v }))}>
                  <SelectTrigger className="sm:w-40" aria-label="Role"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(ROLES).filter(([k]) => canGrantAdmin || k !== 'ADMIN').map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
                <Button className="rounded-full" disabled={usedSeats >= (acct.seats || 0)} onClick={sendInvite}><UserPlus className="w-4 h-4 mr-1" />Invite</Button>
              </div>
            )}
            {pendingInvitations.map((inv) => <div key={inv.id} className="flex items-center justify-between gap-2 rounded-xl border p-2"><div className="min-w-0 flex-1"><p className="truncate text-sm">{inv.email}</p><Badge variant="secondary">{inv.role} · pending</Badge></div><Button size="sm" variant="outline" onClick={async()=>{if(!window.confirm('Revoke this pending invitation? The invitee will no longer be able to accept it.'))return;const r=await invokeFn('creator-onboarding',{action:'revoke_invitation',invitationId:inv.id});if(!r.ok)toast.error(r.error??'Invitation revocation failed.');else{toast.success('Invitation revoked');load();}}}>Revoke invite</Button></div>)}
            {active.map(m => (
              <div key={m.id} className="flex items-center gap-2 border border-border rounded-xl p-2">
                <div className="flex-1 min-w-0"><p className="text-sm truncate">{m.user_id}</p>
                  <Badge variant="default" className="text-[10px]">{canonicalRoleLabel(m.role)}</Badge></div>
                {m.role === 'OWNER' ? <Badge>Owner</Badge> : canManageTeam ? <Select value={m.role} onValueChange={v => updateRole(m.id, v)}>
                  <SelectTrigger className="w-36 h-8" aria-label={`Role for ${m.user_id}`}><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(ROLES).filter(([k]) => canGrantAdmin || (k !== 'ADMIN' && m.role !== 'ADMIN')).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select> : <Badge variant="secondary">{canonicalRoleLabel(m.role)}</Badge>}
                {m.role !== 'OWNER' && canManageTeam && <Button size="icon" variant="ghost" aria-label={`Remove ${m.user_id}`} onClick={() => remove(m.id)}><Trash2 className="w-4 h-4" /></Button>}
              </div>
            ))}
            {revoked.length > 0 && <details className="rounded-lg border p-3">
              <summary className="cursor-pointer text-sm text-muted-foreground">Revoked access ({revoked.length})</summary>
              <div className="mt-3 space-y-2">{revoked.map(member => <div key={member.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{member.user_id}</span><Badge variant="destructive">Revoked</Badge>
              </div>)}</div>
            </details>}
            {myInvitations.length > 0 && <div className="space-y-2 rounded-lg border p-3"><h3 className="text-sm font-semibold">Invitations addressed to you</h3>{myInvitations.map((inv)=><div key={inv.id} className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs">{inv.email} · {inv.role}</span><div className="flex gap-2"><Button size="sm" onClick={async()=>{const r=await invokeFn('creator-onboarding',{action:'accept_invitation',invitationId:inv.id});if(!r.ok)toast.error(r.error??'Acceptance failed.');else{toast.success('Invitation accepted');load();}}}>Accept</Button><Button size="sm" variant="outline" onClick={async()=>{const r=await invokeFn('creator-onboarding',{action:'reject_invitation',invitationId:inv.id});if(!r.ok)toast.error(r.error??'Decline failed.');else{toast.success('Invitation declined');load();}}}>Decline</Button></div></div>)}</div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Request a banner placement</CardTitle>
            <CardDescription>Wide images (3:1) look best. An admin reviews every request.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <Select value={req.screeningId} onValueChange={v => setReq(r => ({ ...r, screeningId: v, imageUrl: r.imageUrl || events.find(e => e.id === v)?.banner_url || '' }))}>
              <SelectTrigger aria-label="Event"><SelectValue placeholder={events.length ? 'Choose event' : 'No events yet'} /></SelectTrigger>
              <SelectContent>{events.map(e => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
            </Select>
            <div><Label htmlFor="bn-img">Banner image URL</Label><Input id="bn-img" value={req.imageUrl} onChange={e => setReq(r => ({ ...r, imageUrl: e.target.value }))} /></div>
            <Select value={req.placement} onValueChange={v => setReq(r => ({ ...r, placement: v }))}>
              <SelectTrigger aria-label="Placement"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="home">Homepage</SelectItem><SelectItem value="cinema">Cinema lobby</SelectItem><SelectItem value="all">Both</SelectItem></SelectContent>
            </Select>
            <Button className="rounded-full w-full" onClick={requestBanner}><Megaphone className="w-4 h-4 mr-1" />Request placement</Button>
            {banners.map(b => (
              <div key={b.id} className="flex justify-between text-sm border border-border rounded-xl p-2">
                <span className="truncate">{b.title} · {b.placement}</span>
                <Badge variant={b.is_active ? 'default' : 'secondary'}>{b.is_active ? 'live' : (b.status || 'requested')}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </StudioLayout>
  );
}
