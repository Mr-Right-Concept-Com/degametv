import { useEffect, useState } from 'react';
import { Link } from "@/lib/routing/router-compat";
import { StudioLayout } from '@/components/studio/StudioLayout';
import { LiveDevicePreflight } from '@/components/studio/LiveDevicePreflight';
import { LiveSessionWorkspace } from '@/components/studio/LiveSessionWorkspace';
import { setUpdateFlow } from '@/services/pwaUpdateGuards';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useRuntimeConfig } from '@/contexts/RuntimeConfigContext';
import { usePageTitle } from '@/hooks/usePageTitle';
import { toast } from 'sonner';
import { z } from 'zod';
import { Radio, Copy, ShieldCheck, Video } from 'lucide-react';

const provisionSchema = z.object({
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(2000).optional(),
});
const encoderProvisionResponseSchema = z.object({
  success: z.literal(true),
  alreadyProvisioned: z.boolean().optional(),
  streamId: z.string().min(1),
  ingestUrl: z.string().url(),
  streamKey: z.string().min(1).optional(),
  playbackUrl: z.string().url().nullable().optional(),
  ingestProtocol: z.string().min(1).optional(),
  provider: z.string().min(1).optional(),
  message: z.string().optional(),
  error: z.string().optional(),
});
type EncoderGrant = { streamId: string; ingestUrl: string; streamKey: string; playbackUrl?: string | null; ingestProtocol: string; provider: string };
type BroadcastLifecycle = {
  lifecycle_status: string;
  reconnect_grace_expires_at: string | null;
  actual_started_at: string | null;
  actual_ended_at: string | null;
};
const isBroadcastLifecycle = (value: unknown): value is BroadcastLifecycle => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return typeof row.lifecycle_status === 'string'
    && (row.reconnect_grace_expires_at === null || typeof row.reconnect_grace_expires_at === 'string')
    && (row.actual_started_at === null || typeof row.actual_started_at === 'string')
    && (row.actual_ended_at === null || typeof row.actual_ended_at === 'string');
};

const formatLifecycleTimestamp = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleString();
};

const lifecycleLabels: Record<string, string> = {
  DRAFT: 'Draft — not provisioned',
  SCHEDULED: 'Scheduled',
  WAITING_FOR_ENCODER: 'Provisioned — awaiting encoder ingest',
  ENCODER_CONNECTED: 'Encoder connected — waiting for live',
  LIVE: 'Live — provider confirmed',
  ENCODER_DISCONNECTED: 'Encoder disconnected',
  ENDING: 'Ending with provider',
  PROCESSING_REPLAY: 'Processing replay',
  REPLAY_AVAILABLE: 'Replay available',
  PUBLISHED_VOD: 'Published video on demand',
  ARCHIVED: 'Archived',
  PROVISIONING_FAILED: 'Provisioning failed',
  REPLAY_FAILED: 'Replay processing failed',
  CANCELLED: 'Cancelled',
};

const ACTIVE_BROADCAST_LIFECYCLE_STATES = new Set([
  'WAITING_FOR_ENCODER',
  'ENCODER_CONNECTED',
  'LIVE',
  'ENCODER_DISCONNECTED',
  'ENDING',
]);

export default function StudioLive() {
  usePageTitle('Go Live — Studio');
  const { user } = useAuth();
  const runtime = useRuntimeConfig();
  const [events, setEvents] = useState<{ id: string; title: string; lifecycle: string; base_price: number | null; base_currency: string | null; replay_base_price: number | null; live_price_ngn: number | null; live_price_usd: number | null; replay_price_ngn: number | null; replay_price_usd: number | null; replay_access_hours: number }[]>([]);
  const [screeningId, setScreeningId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [grant, setGrant] = useState<EncoderGrant | null>(null);
  const [provisioningNotice,setProvisioningNotice]=useState<string|null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'idle' | 'scheduled' | 'ended'>('idle');
  const [broadcastLifecycle, setBroadcastLifecycle] = useState<BroadcastLifecycle | null>(null);
  const [replayDraftId, setReplayDraftId] = useState<string | null>(null);
  const [basePrice, setBasePrice] = useState('');
  const [replayBasePrice, setReplayBasePrice] = useState('');
  const [liveNgn, setLiveNgn] = useState('');
  const [liveUsd, setLiveUsd] = useState('');
  const [replayNgn, setReplayNgn] = useState('');
  const [replayUsd, setReplayUsd] = useState('');
  const [replayHours, setReplayHours] = useState('48');
  const userId = user?.id;
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [eventsReloadKey, setEventsReloadKey] = useState(0);
  const [lifecycleLoading, setLifecycleLoading] = useState(false);
  const [lifecycleError, setLifecycleError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) { setEvents([]); setEventsLoading(false); return; }
    let active = true;
    const loadEvents = async () => {
      setEventsLoading(true);
      setEventsError(null);
      try {
        const { data: content, error: contentError } = await supabase.from('content').select('id,title').eq('creator_id', userId);
        if (contentError) throw new Error('Your creator event list could not be loaded.');
        const ids = (content ?? []).map(item => item.id);
        if (!ids.length) { if (active) setEvents([]); return; }
        const { data, error } = await supabase.from('screenings').select('id,title,lifecycle,base_price,base_currency,replay_base_price,live_price_ngn,live_price_usd,replay_price_ngn,replay_price_usd,replay_access_hours').in('content_id', ids);
        if (error) throw new Error('Your scheduled event details could not be loaded.');
        if (active) setEvents(data ?? []);
      } catch (error) {
        if (active) {
          console.error('studio_live_events_load_failed', error);
          setEvents([]);
          setEventsError(error instanceof Error ? error.message : 'Your events could not be loaded.');
        }
      } finally {
        if (active) setEventsLoading(false);
      }
    };
    void loadEvents();
    return () => { active = false; };
  }, [userId, eventsReloadKey]);

  const retryEvents = () => {
    setEventsError(null);
    setEventsLoading(true);
    setEventsReloadKey(key => key + 1);
  };

  useEffect(() => {
    const event = events.find(item => item.id === screeningId);
    if (event) { setTitle(event.title); setBasePrice(event.base_price == null ? '' : String(event.base_price)); setReplayBasePrice(event.replay_base_price == null ? '' : String(event.replay_base_price)); setLiveNgn(event.live_price_ngn == null ? '' : String(event.live_price_ngn)); setLiveUsd(event.live_price_usd == null ? '' : String(event.live_price_usd)); setReplayNgn(event.replay_price_ngn == null ? '' : String(event.replay_price_ngn)); setReplayUsd(event.replay_price_usd == null ? '' : String(event.replay_price_usd)); setReplayHours(String(event.replay_access_hours || 48)); }
  }, [events, screeningId]);

  useEffect(() => {
    if (!userId || !screeningId) {
      setBroadcastLifecycle(null);
      setLifecycleError(null);
      setLifecycleLoading(false);
      return;
    }
    let active = true;
    let requestInFlight = false;
    const refreshLifecycle = async () => {
      if (!active || requestInFlight) return;
      requestInFlight = true;
      try {
        const { data, error } = await supabase.rpc('get_my_live_stream_lifecycle', { p_screening_id: screeningId });
        if (!active) return;
        if (error) throw new Error('The provider-controlled stream lifecycle could not be verified.');
        const row: unknown = Array.isArray(data) ? data[0] : data;
        if (!isBroadcastLifecycle(row)) throw new Error('The stream lifecycle response was invalid.');
        setBroadcastLifecycle(row);
        setLifecycleError(null);
      } catch (error) {
        if (active) {
          setBroadcastLifecycle(null);
          setLifecycleError(error instanceof Error ? error.message : 'Stream lifecycle unavailable.');
        }
      } finally {
        requestInFlight = false;
        if (active) setLifecycleLoading(false);
      }
    };
    setLifecycleLoading(true);
    setLifecycleError(null);
    void refreshLifecycle();
    const timer = window.setInterval(refreshLifecycle, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [screeningId, userId]);

  const hasActiveBroadcast = Boolean(
    broadcastLifecycle && ACTIVE_BROADCAST_LIFECYCLE_STATES.has(broadcastLifecycle.lifecycle_status),
  );

  useEffect(() => {
    setUpdateFlow('broadcast', hasActiveBroadcast);
    return () => setUpdateFlow('broadcast', false);
  }, [hasActiveBroadcast]);

  const savePricing = async () => {
    const hours = Number(replayHours);
    const event = events.find(item => item.id === screeningId);
    if (!Number.isInteger(hours) || hours < 1 || hours > 8760 || !screeningId || !event) { toast.error('Choose an event and a replay access duration from 1 to 8760 hours.'); return; }
    const baseMode = event.base_price !== null;
    const base = basePrice.trim() === '' ? null : Number(basePrice);
    const replay = replayBasePrice.trim() === '' ? null : Number(replayBasePrice);
    const legacy = [liveNgn, liveUsd, replayNgn, replayUsd].map(value => value.trim() === '' ? null : Number(value));
    if (baseMode ? base === null || !Number.isFinite(base) || base < 0 || (replay !== null && (!Number.isFinite(replay) || replay < 0)) : legacy.some(value => value !== null && (!Number.isFinite(value) || value < 0))) {
      toast.error('Prices must be valid non-negative amounts.'); return;
    }
    if (baseMode && !event.base_currency) { toast.error('This event has no retained base currency. Contact platform support before editing its price.'); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-live-pricing', { body: baseMode ? {
        screeningId, basePrice: base, baseCurrency: event.base_currency, replayBasePrice: replay, replayAccessHours: hours,
      } : {
        screeningId, livePriceNgn: legacy[0], livePriceUsd: legacy[1], replayPriceNgn: legacy[2], replayPriceUsd: legacy[3], replayAccessHours: hours,
      }});
      if (error || !data?.success) { toast.error(data?.error || 'Pricing could not be saved.'); return; }
      setEvents(current => current.map(item => item.id !== screeningId ? item : baseMode
        ? { ...item, base_price: base, replay_base_price: replay, replay_access_hours: hours }
        : { ...item, live_price_ngn: legacy[0], live_price_usd: legacy[1], replay_price_ngn: legacy[2], replay_price_usd: legacy[3], replay_access_hours: hours }));
      toast.success('Live admission and replay pricing saved.');
    } catch (error) {
      console.error('studio_live_pricing_save_failed', error);
      toast.error('Live pricing could not be confirmed. Refresh event details before retrying.');
    } finally { setBusy(false); }
  };

  const provision = async () => {
    if (!userId || !screeningId || busy || lifecycleLoading || lifecycleError || hasActiveBroadcast) {
      toast.error('Verify your signed-in creator access and the selected event lifecycle before provisioning.');
      return;
    }
    const parsed = provisionSchema.safeParse({ title, description });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message || 'Check the event details.'); return; }
    setBusy(true);
    try {
      const { data: { user: authenticatedUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !authenticatedUser || authenticatedUser.id !== userId) {
        throw new Error('Your creator session could not be verified. Sign in again before provisioning.');
      }
      const storageKey = 'degametv-live-provision:' + screeningId;
      let idempotencyKey = window.localStorage.getItem(storageKey);
      if (!idempotencyKey) { idempotencyKey = crypto.randomUUID(); window.localStorage.setItem(storageKey,idempotencyKey); }
      const { data, error } = await supabase.functions.invoke('media-provider-control', {
        body: { action: 'create_live', screeningId, title: parsed.data.title, description: parsed.data.description, recordingEnabled: true, idempotencyKey },
      });
      const response = encoderProvisionResponseSchema.safeParse(data as unknown);
      if (error || !response.success || (!response.data.alreadyProvisioned && !response.data.streamKey)) {
        toast.error(response.success ? response.data.error || 'A configured streaming provider is required before an encoder can be provisioned.' : 'The encoder provider returned an incomplete or invalid provisioning response.');
        return;
      }
      setGrant({ streamId: response.data.streamId, ingestUrl: response.data.ingestUrl, streamKey: response.data.streamKey ?? '', playbackUrl: response.data.playbackUrl, ingestProtocol: response.data.ingestProtocol || 'configured protocol', provider: response.data.provider || 'configured provider' });
      setProvisioningNotice(response.data.alreadyProvisioned ? (response.data.message || 'Stream already provisioned. The one-time stream key cannot be re-issued.') : null);
      setStatus('scheduled');
      if (response.data.alreadyProvisioned) toast.message('This stream was already provisioned. Its one-time stream key cannot be re-issued; use the existing encoder credentials or end the stream.');
      else toast.success('Encoder credentials issued. Copy and store the stream key securely; it is shown only once.');
    } catch (error) {
      console.error('studio_live_encoder_provision_failed', error);
      toast.error('Encoder provisioning could not be confirmed. Refresh provider status before retrying; the original request key is retained.');
    } finally { setBusy(false); }
  };

  const endStream = async () => {
    if (!screeningId) return;
    setBusy(true);
    try {
      const stopRequest = grant ? { action: 'stop_live', streamId: grant.streamId } : { action: 'stop_live', screeningId };
      const { data, error } = await supabase.functions.invoke('media-provider-control', { body: stopRequest });
      if (error || !data?.success || data.status !== 'ended') {
        toast.error(data?.error || 'The provider did not confirm stream termination. The event remains unchanged.');
        return;
      }
      setStatus('ended');
      window.localStorage.removeItem('degametv-live-provision:' + screeningId);
      setProvisioningNotice(null);
      setReplayDraftId(data.replayDraft?.contentId || null);
      setGrant(null);
      if (data.replayDraft?.contentId) toast.success(data.replayDraft.recordingStatus === 'ready' ? 'Live ended. A replay draft is ready in your catalogue.' : 'Live ended. A replay draft was added to your catalogue; recording is processing.');
      else toast.success(data.message || 'Live ended. The replay draft could not be reconciled automatically.');
    } catch (error) {
      console.error('studio_live_end_request_failed', error);
      toast.error('Stream termination could not be confirmed. Refresh provider status before retrying.');
    } finally { setBusy(false); }
  };

  const copy = async (value: string, label: string) => {
    try { await navigator.clipboard.writeText(value); toast.success(label + ' copied.'); }
    catch { toast.error('Clipboard access is unavailable. Select and copy the value manually.'); }
  };

  return (
    <StudioLayout title="Go Live" description="Prepare your broadcast and check your devices. Public broadcasting remains unavailable until DeGame first-party media plane is deployed.">
      <LiveDevicePreflight />
      <LiveSessionWorkspace screeningId={screeningId || undefined} title={title} description={description} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Video className="h-5 w-5" /> Broadcast control</CardTitle>
              <CardDescription>DeGame reports LIVE only after the first-party media plane confirms publisher connectivity. Local preview never starts a broadcast.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              {eventsError && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 p-3 text-sm"><span className="text-destructive">{eventsError}</span><Button size="sm" variant="outline" onClick={retryEvents}>Retry events</Button></div>}
              {lifecycleError && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{lifecycleError} Provisioning is disabled until the lifecycle can be verified.</p>}
              <div className="flex items-center gap-2" role="status" aria-live="polite" aria-atomic="true" aria-label="Broadcast lifecycle status">
                {lifecycleLoading ? <Badge variant="outline">Checking provider status…</Badge> : lifecycleError ? <Badge variant="destructive">Status unavailable</Badge> : broadcastLifecycle ? <Badge variant={broadcastLifecycle.lifecycle_status === 'LIVE' ? 'destructive' : ['ARCHIVED', 'CANCELLED'].includes(broadcastLifecycle.lifecycle_status) ? 'secondary' : 'outline'}>{lifecycleLabels[broadcastLifecycle.lifecycle_status] ?? broadcastLifecycle.lifecycle_status.replace(/_/g, ' ')}</Badge> : <Badge variant={status === 'ended' ? 'secondary' : status === 'scheduled' ? 'default' : 'outline'}>{status === 'scheduled' ? 'Provisioned — awaiting encoder ingest' : status === 'ended' ? 'Provider confirmed ended' : 'Not provisioned'}</Badge>}
              </div>
              {broadcastLifecycle?.lifecycle_status === 'ENCODER_DISCONNECTED' && <div role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                <p className="font-medium">Encoder disconnected — broadcast is not confirmed live.</p>
                <p className="mt-1 text-muted-foreground">Reconnect your encoder using the securely stored stream credentials before the provider reconnect window expires. Keep this room open and use the refreshed provider status; do not create a second stream while this lifecycle is active.</p>
              </div>}
              {broadcastLifecycle && (broadcastLifecycle.actual_started_at || broadcastLifecycle.actual_ended_at || (broadcastLifecycle.lifecycle_status === 'ENCODER_DISCONNECTED' && broadcastLifecycle.reconnect_grace_expires_at)) && <div className="space-y-1 text-xs text-muted-foreground" aria-label="Stream timing details">
                {broadcastLifecycle.actual_started_at && formatLifecycleTimestamp(broadcastLifecycle.actual_started_at) && <p>Started <time dateTime={broadcastLifecycle.actual_started_at}>{formatLifecycleTimestamp(broadcastLifecycle.actual_started_at)}</time></p>}
                {broadcastLifecycle.actual_ended_at && formatLifecycleTimestamp(broadcastLifecycle.actual_ended_at) && <p>Ended <time dateTime={broadcastLifecycle.actual_ended_at}>{formatLifecycleTimestamp(broadcastLifecycle.actual_ended_at)}</time></p>}
                {broadcastLifecycle.lifecycle_status === 'ENCODER_DISCONNECTED' && broadcastLifecycle.reconnect_grace_expires_at && formatLifecycleTimestamp(broadcastLifecycle.reconnect_grace_expires_at) && <p>Reconnect window ends <time dateTime={broadcastLifecycle.reconnect_grace_expires_at}>{formatLifecycleTimestamp(broadcastLifecycle.reconnect_grace_expires_at)}</time></p>}
              </div>}
              {replayDraftId && <Button asChild variant="outline"><Link to="/studio/movies">Open replay draft in catalogue</Link></Button>}
              {provisioningNotice && <p role="status" className="rounded-lg border p-3 text-sm text-muted-foreground">{provisioningNotice}</p>}
              {grant ? <div className="space-y-3 rounded-xl border p-4">
                <p role="note" className="text-xs text-amber-600">Treat the stream key as a secret. It is issued once, masked on screen and must never be shared publicly or placed in client-side logs.</p>
                <div className="flex items-center justify-between"><Label htmlFor="encoder-server-url">Encoder server URL</Label><Button size="sm" variant="outline" onClick={() => copy(grant.ingestUrl, 'Server URL')}><Copy className="mr-1 h-4 w-4" />Copy</Button></div>
                <Input id="encoder-server-url" readOnly value={grant.ingestUrl} />
                {grant.streamKey ? <><div className="flex items-center justify-between"><Label htmlFor="encoder-stream-key">One-time stream key</Label><Button size="sm" variant="outline" onClick={() => copy(grant.streamKey, 'Stream key')}><Copy className="mr-1 h-4 w-4" />Copy</Button></div><Input id="encoder-stream-key" readOnly type="password" value={grant.streamKey} /></> : <p className="text-sm text-amber-600">The stream was already provisioned for this request. Its one-time key was issued previously and is not recoverable here. Stop this stream before requesting a new one.</p>}
                <p className="text-sm text-muted-foreground">Add these values to OBS or vMix as a custom RTMP/RTMPS destination. The stream key is not saved in your editable stream settings. Keep it private.</p>
                <Button variant="destructive" disabled={busy} onClick={endStream}><Radio className="mr-2 h-4 w-4" />End stream with provider</Button>
              </div> : hasActiveBroadcast ? <div className="space-y-3 rounded-xl border border-amber-500/30 p-4">
                <p className="text-sm text-muted-foreground">This event has an active provider-managed stream. Encoder credentials are not recoverable after this page is refreshed, but you can still request a provider-confirmed stop.</p>
                <Button variant="destructive" className="w-full" disabled={busy || lifecycleLoading || !!lifecycleError} onClick={endStream}><Radio className="mr-2 h-4 w-4" />End stream with provider</Button>
              </div> : <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground"><ShieldCheck className="mx-auto mb-2 h-8 w-8" />Provisioning requires an active, validated live-streaming provider binding. No credentials are fabricated or stored in browser configuration.</div>}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader><CardTitle className="text-base">Prepare DeGame Live session</CardTitle><CardDescription>Choose the creator event and configure access. Session provisioning remains disabled until the first-party media plane is deployed.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <div><Label htmlFor="live-screening">Creator event</Label><Select value={screeningId} onValueChange={value => { setBroadcastLifecycle(null); setLifecycleError(null); setLifecycleLoading(true); setStatus('idle'); setReplayDraftId(null); setProvisioningNotice(null); setScreeningId(value); }}><SelectTrigger id="live-screening" disabled={eventsLoading || !!eventsError || !!grant || busy || lifecycleLoading || !!lifecycleError || hasActiveBroadcast}><SelectValue placeholder={eventsLoading ? 'Loading events…' : eventsError ? 'Events unavailable' : events.length ? 'Choose event' : 'No events available'} /></SelectTrigger><SelectContent>{events.map(event => <SelectItem key={event.id} value={event.id}>{event.title}</SelectItem>)}</SelectContent></Select></div>
            {screeningId && (lifecycleLoading || lifecycleError || hasActiveBroadcast) && <p role="status" className="text-xs text-muted-foreground">{lifecycleLoading ? 'Checking provider status before allowing event changes…' : lifecycleError ? 'Event switching is locked until provider status can be verified.' : 'End the provider-managed stream before switching to another event.'}</p>}
            <div><Label htmlFor="live-title">Stream title</Label><Input id="live-title" value={title} maxLength={180} onChange={event => setTitle(event.target.value)} /></div>
            <div><Label htmlFor="live-description">Description</Label><Input id="live-description" value={description} maxLength={2000} onChange={event => setDescription(event.target.value)} /></div>
            <div className="border-t pt-4 space-y-3">
              <div><p className="font-medium text-sm">Paid access</p><p className="text-xs text-muted-foreground">Live admission and replay are priced separately.</p></div>
              {events.find(event => event.id === screeningId)?.base_price !== null && events.find(event => event.id === screeningId)?.base_price !== undefined ? <div className="space-y-3">
                <div><Label htmlFor="live-base">Admission price ({events.find(event => event.id === screeningId)?.base_currency || runtime.config?.baseCurrency || 'base currency'})</Label><Input id="live-base" inputMode="decimal" value={basePrice} onChange={e => setBasePrice(e.target.value)} placeholder="0 = free"/></div>
                <div><Label htmlFor="replay-base">Separate replay price ({events.find(event => event.id === screeningId)?.base_currency || runtime.config?.baseCurrency || 'base currency'})</Label><Input id="replay-base" inputMode="decimal" value={replayBasePrice} onChange={e => setReplayBasePrice(e.target.value)} placeholder="Leave blank when included or free"/></div>
                <p className="text-xs text-muted-foreground">Creator prices remain in the event's immutable base currency. Viewer checkout converts using the active FX provider and their selected country currency.</p>
              </div> : <div className="space-y-2">
                <p className="text-xs text-amber-600">Legacy regional pricing. Existing NGN/USD prices are retained for this event; new events use the configurable platform base currency.</p>
                <div className="grid grid-cols-2 gap-2">
                  <div><Label htmlFor="live-ngn">Legacy live price (NGN)</Label><Input id="live-ngn" inputMode="decimal" value={liveNgn} onChange={e => setLiveNgn(e.target.value)} placeholder="0 = free" /></div>
                  <div><Label htmlFor="live-usd">Legacy live price (USD)</Label><Input id="live-usd" inputMode="decimal" value={liveUsd} onChange={e => setLiveUsd(e.target.value)} placeholder="0 = free" /></div>
                  <div><Label htmlFor="replay-ngn">Legacy replay price (NGN)</Label><Input id="replay-ngn" inputMode="decimal" value={replayNgn} onChange={e => setReplayNgn(e.target.value)} placeholder="Not available" /></div>
                  <div><Label htmlFor="replay-usd">Legacy replay price (USD)</Label><Input id="replay-usd" inputMode="decimal" value={replayUsd} onChange={e => setReplayUsd(e.target.value)} placeholder="Not available" /></div>
                </div>
              </div>}
              <div><Label htmlFor="replay-hours">Replay access duration (hours)</Label><Input id="replay-hours" type="number" min="1" max="8760" value={replayHours} onChange={e => setReplayHours(e.target.value)} /></div>
              <Button className="w-full" variant="outline" disabled={busy || !screeningId} onClick={savePricing}>Save access pricing</Button>
            </div>
            <Button className="w-full" disabled onClick={provision}>First-party broadcast engine not deployed</Button>
            <p className="text-xs text-muted-foreground">Supports standard RTMP/RTMPS encoder output. Browser WHIP publishing is intentionally unavailable until a provider-backed WHIP contract is configured.</p>
          </CardContent>
        </Card>
      </div>
    </StudioLayout>
  );

}