import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from "@/lib/routing/router-compat";
import Hls from 'hls.js';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, ShieldCheck, AlertCircle, Share2, Volume2, VolumeX, Scissors, RefreshCw } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { EventContribution } from '@/components/events/EventContribution';
import { EventContributionFeed } from '@/components/events/EventContributionFeed';
import { LiveGiftOverlay } from '@/components/events/LiveGiftOverlay';
import { LiveCommunityPanel } from '@/components/events/LiveCommunityPanel';
import { LiveReactions } from '@/components/video/LiveReactions';
import { resolveLiveStreamScreening } from '@/services/screeningCommunity';
import { z } from 'zod';
import { toast } from 'sonner';

const liveStreamSummarySchema = z.object({ id: z.string().uuid(), title: z.string(), description: z.string().nullable().optional(), thumbnail_url: z.string().nullable().optional(), viewer_count: z.number().nullable().optional(), lifecycle_status: z.string() }).passthrough();

const livePlaybackGrantSchema = z.object({
  success: z.literal(true),
  playbackUrl: z.string().url(),
  expiresAt: z.string().datetime({ offset: true }).optional(),
});

async function playbackDenialMessage(error: unknown): Promise<string> {
  let code: string | undefined;
  if (error && typeof error === 'object' && 'context' in error) {
    const context = (error as { context?: unknown }).context;
    if (context instanceof Response) {
      try {
        const payload: unknown = await context.clone().json();
        if (payload && typeof payload === 'object' && 'code' in payload && typeof payload.code === 'string') {
          code = payload.code;
        }
      } catch {
        // Preserve the generic denial when the gateway response is not JSON.
      }
    }
  }
  switch (code) {
    case 'PASS_REQUIRED': return 'A valid event pass is required. Open My Tickets or purchase admission.';
    case 'PASS_REVOKED': return 'This pass has been revoked. Playback is unavailable.';
    case 'PASS_EXPIRED': return 'This pass has expired. Playback is unavailable.';
    case 'PASS_INACTIVE': return 'This pass is no longer active. Playback is unavailable.';
    default:
      return error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
        ? error.message
        : 'Your ticket could not authorize playback.';
  }
}

export default function LiveWatch() {
  usePageTitle('Watch Live Event');
  const { streamId } = useParams<{ streamId: string }>();
  const [params] = useSearchParams();
  const mode = params.get('mode') === 'replay' ? 'replay' : 'live';
  const { user } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [error, setError] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [currency, setCurrency] = useState('NGN');
  const [muted, setMuted] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [streamSummary, setStreamSummary] = useState<z.infer<typeof liveStreamSummarySchema> | null>(null);
  const [communityScreeningId, setCommunityScreeningId] = useState<string | null>(null);
  const [communityHost, setCommunityHost] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    void (async()=>{
      try {
        const {data,error:profileError}=await supabase.from('profiles').select('preferred_currency').eq('user_id',user.id).maybeSingle();
        if(active&&!profileError&&data?.preferred_currency)setCurrency(data.preferred_currency);
      } catch { /* Keep the default currency when the profile lookup fails. */ }
    })();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    setStreamSummary(null);
    if (!streamId) return;
    let active = true;
    void supabase.from('live_streams').select('id,title,description,thumbnail_url,viewer_count,lifecycle_status').eq('id', streamId).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      const parsed = liveStreamSummarySchema.safeParse(data as unknown);
      if (!error && parsed.success) setStreamSummary(parsed.data);
    });
    return () => { active = false; };
  }, [streamId]);

  useEffect(() => {
    setCommunityScreeningId(null);
    setCommunityHost(false);
    if (!streamId) return;
    let active = true;
    void (async () => {
      try {
        const { data: auth } = await supabase.auth.getUser();
        const resolved = await resolveLiveStreamScreening(streamId, auth.user?.id);
        if (!active) return;
        setCommunityScreeningId(resolved.screeningId);
        setCommunityHost(resolved.isHost);
      } catch {
        if (active) { setCommunityScreeningId(null); setCommunityHost(false); }
      }
    })();
    return () => { active = false; };
  }, [streamId, user?.id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const authorize = async () => {
      if (!user?.id) { setError('Sign in to access your purchased event.'); setLoading(false); return; }
      if (!streamId) { setError('The event link is invalid.'); setLoading(false); return; }
      try {
        const { data, error: invokeError } = await supabase.functions.invoke('authorize-live-playback', { body: { streamId, mode } });
        if (!active) return;
        const grant = livePlaybackGrantSchema.safeParse(data as unknown);
        if (invokeError || !grant.success) {
          setError(invokeError ? await playbackDenialMessage(invokeError) : 'The playback service returned an invalid authorization response.');
          setLoading(false);
          return;
        }
      const video = videoRef.current;
      if (!video) { setError('Video player is unavailable.'); setLoading(false); return; }
      setExpiresAt(grant.data.expiresAt ?? '');
      if (Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true, lowLatencyMode: mode === 'live' });
        hlsRef.current = hls;
        hls.loadSource(grant.data.playbackUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_event, detail) => {
          if (detail.fatal && active) {
            hls.destroy();
            if (hlsRef.current === hls) hlsRef.current = null;
            setError('The secure stream could not be loaded. Please refresh and try again.');
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = grant.data.playbackUrl;
      } else {
        setError('This browser does not support secure HLS playback.');
      }
      setLoading(false);
      } catch {
        if (active) {
          setError('Playback authorization could not be completed. Please retry.');
          setLoading(false);
        }
      }
    };
    void authorize();
    return () => {
      active = false;
      hlsRef.current?.destroy();
      hlsRef.current = null;
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [streamId, mode, user?.id, retryCount]);


  const shareEvent = async () => {
    if (!streamId || sharing) return;
    setSharing(true);
    const shareUrl = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: streamSummary?.title || 'DeGame live event', url: shareUrl });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Event link copied.');
      } else {
        toast.error('Sharing is unavailable in this browser. Copy the page address to share.');
      }
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name !== 'AbortError') {
        toast.error('The event link could not be shared. Copy the page address instead.');
      }
    } finally {
      setSharing(false);
    }
  };

  const toggleAudio = () => {
    const video = videoRef.current;
    if (!video) {
      toast.error('The playback audio control is not available yet.');
      return;
    }
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setMuted(nextMuted);
  };

  return <MainLayout>
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-5 sm:px-4 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-primary">{mode === 'live' ? 'Live screening room' : 'On-demand replay'}</p><h1 className="text-2xl font-bold">{streamSummary?.title || (mode === 'live' ? 'Live event' : 'Event replay')}</h1>{streamSummary?.description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{streamSummary.description}</p>}</div>{mode === 'live' && streamSummary && <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs"><span className="h-2 w-2 rounded-full bg-destructive" aria-hidden="true"/><span className="font-semibold">LIVE</span>{typeof streamSummary.viewer_count === 'number' && <span className="text-muted-foreground">{streamSummary.viewer_count.toLocaleString()} watching</span>}</div>}</div>
      {error ? <Card><CardContent className="p-8 text-center space-y-3"><AlertCircle className="mx-auto h-10 w-10 text-destructive"/><p className="font-medium">{error}</p><div className="flex flex-wrap justify-center gap-2"><Button onClick={() => { setError(''); setLoading(true); setRetryCount(count => count + 1); }}>Retry secure playback</Button><Button variant="outline" asChild><Link to="/dashboard?tab=tickets">Return to My Tickets</Link></Button></div></CardContent></Card> :
        <div className="overflow-hidden rounded-2xl bg-black aspect-video relative">
          <video ref={videoRef} controls playsInline autoPlay muted={muted} onVolumeChange={(event) => setMuted(event.currentTarget.muted)} className="h-full w-full" />
          {mode === "live" && communityScreeningId && <LiveReactions screeningId={communityScreeningId} canSend={Boolean(user?.id)} />}
          {mode === "live" && streamId && <LiveGiftOverlay streamId={streamId} />}
          {mode === "live" && streamId && <EventContribution liveStreamId={streamId} currency={currency} overlay />}
          {loading && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black text-white"><Loader2 className="h-8 w-8 animate-spin"/><span className="text-sm">Checking ticket and authorizing playback…</span></div>}
        </div>}

      {!error && !loading && streamId && <section aria-label="Live room actions" className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
        <Button type="button" size="sm" variant="outline" onClick={shareEvent} disabled={sharing}><Share2 className="mr-2 h-4 w-4"/>{sharing ? 'Sharing…' : 'Share event'}</Button>
        <Button type="button" size="sm" variant="outline" onClick={toggleAudio}><span className="sr-only">{muted ? 'Unmute playback' : 'Mute playback'}</span>{muted ? <VolumeX className="h-4 w-4"/> : <Volume2 className="h-4 w-4"/>}<span className="ml-2">{muted ? 'Unmute' : 'Mute'}</span></Button>
        <Button type="button" size="sm" variant="outline" disabled title="Clipping is unavailable because no DVR/clip capability is currently configured for this stream."><Scissors className="mr-2 h-4 w-4"/>Clip unavailable</Button>
        <Button type="button" size="sm" variant="outline" onClick={() => { setError(''); setLoading(true); setRetryCount(count => count + 1); }}><RefreshCw className="mr-2 h-4 w-4"/>Recover playback</Button>
        <p className="basis-full text-xs text-muted-foreground">Chat, polls, reactions and seating use the screening community linked to this broadcast.</p>
      </section>}
      {!error && !loading && streamId && <div className="space-y-4">
        {communityScreeningId ? <LiveCommunityPanel screeningId={communityScreeningId} host={communityHost}/> : <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">This stream is not linked to a screening record. Chat, polls and seat inventory are unavailable for this broadcast.</p>}
        <EventContributionFeed liveStreamId={streamId}/>
        <div className="rounded-xl border border-border bg-card p-4"><h2 className="mb-2 text-sm font-semibold">Event information</h2><p className="text-sm text-muted-foreground">{streamSummary?.description || 'Event details will appear here when provided by the organiser.'}</p></div>
      </div>}
      {!error && !loading && <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-green-600"/> Playback is protected by your ticket. This temporary playback grant expires {expiresAt ? new Date(expiresAt).toLocaleTimeString() : 'soon'}.</p>}
      <Button variant="outline" asChild><Link to="/dashboard?tab=tickets">Back to My Tickets</Link></Button>
    </div>
  </MainLayout>;
}