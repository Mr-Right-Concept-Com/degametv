import { useEffect, useState } from 'react';
import { Link, useParams } from "@/lib/routing/router-compat";
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, CalendarDays, Clock, Share2, Ticket, Film } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useBranding } from '@/components/branding/BrandingProvider';
import { z } from 'zod';
import { EventContribution } from '@/components/events/EventContribution';
import { EventContributionFeed } from '@/components/events/EventContributionFeed';
import { formatScreeningDate } from '@/lib/events/format-screening-date';

const publicContentSchema = z.object({
  id: z.string(), title: z.string(), description: z.string().nullable(), type: z.string(),
  poster_url: z.string().nullable(), trailer_url: z.string().nullable(), duration: z.number().nullable(),
  release_date: z.string().nullable(), genres: z.array(z.string()).nullable(),
});
const publicScreeningSchema = z.object({
  id: z.string(), title: z.string(), slug: z.string(), screening_date: z.string().nullable(), event_timezone: z.string().nullable(),
  live_price_ngn: z.number().nullable(), live_price_usd: z.number().nullable(),
  replay_price_ngn: z.number().nullable(), replay_price_usd: z.number().nullable(),
  live_replay_ready_at: z.string().nullable(), live_recording_status: z.string().nullable(),
});
const checkoutResponseSchema = z.object({
  success: z.boolean(),
  checkoutUrl: z.string().url().optional(),
  error: z.string().optional(),
});
const safeHttpsUrl = (value: string | null | undefined): string => {
  if (!value?.trim()) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
};

type PublicContent = z.infer<typeof publicContentSchema>;
type PublicScreening = z.infer<typeof publicScreeningSchema>;

async function fetchPublicView<T>(
  view: string,
  parameters: Record<string, string>,
  schema: z.ZodType<T>,
  signal: AbortSignal,
): Promise<T[]> {
  const baseUrl = import.meta.env.VITE_SUPABASE_URL;
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!baseUrl || !publishableKey) throw new Error('Public catalogue service is not configured.');
  const url = new URL('/rest/v1/' + view, baseUrl);
  Object.entries(parameters).forEach(([key, value]) => url.searchParams.set(key, value));
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const response = await fetch(url, {
    signal,
    headers: {
      apikey: publishableKey,
      Authorization: 'Bearer ' + (sessionData.session?.access_token ?? publishableKey),
      Accept: 'application/json',
    },
  });
  if (!response.ok) throw new Error('Public catalogue request failed (' + response.status + ').');
  const payload: unknown = await response.json();
  const parsed = z.array(schema).safeParse(payload);
  if (!parsed.success) throw new Error('Public catalogue response did not match its expected shape.');
  return parsed.data;
}

export default function ContentLanding() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const branding = useBranding();
  const [content, setContent] = useState<PublicContent | null>(null);
  const [screenings, setScreenings] = useState<PublicScreening[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [guestEmail, setGuestEmail] = useState('');
  const [currency, setCurrency] = useState<'NGN' | 'USD'>('NGN');
  const [supportCurrency, setSupportCurrency] = useState('NGN');
  const [checkoutBusy, setCheckoutBusy] = useState<string | null>(null);
  usePageTitle(content?.title ? content.title + ' — ' + branding.platformName : branding.platformName);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    const loadCurrencyPreference = async () => {
      try {
        const { data, error } = await supabase.from('profiles')
          .select('preferred_currency').eq('user_id', user.id).maybeSingle();
        if (error) throw error;
        if (active && data?.preferred_currency && /^[A-Z]{3}$/.test(data.preferred_currency)) {
          setSupportCurrency(data.preferred_currency);
        }
      } catch {
        if (active) toast.error('Your preferred support currency could not be loaded.');
      }
    };
    void loadCurrencyPreference();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const load = async () => {
      if (!id) {
        setContent(null);
        setScreenings([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError(false);
      try {
        const contentRows = await fetchPublicView(
          'public_content_catalog',
          { select: 'id,title,description,type,poster_url,trailer_url,duration,release_date,genres', id: 'eq.' + id, limit: '1' },
          publicContentSchema,
          controller.signal,
        );
        if (!active) return;
        const selectedContent = contentRows[0] ?? null;
        setContent(selectedContent);
        if (!selectedContent) {
          setScreenings([]);
          return;
        }
        const eventRows = await fetchPublicView(
          'public_screenings_catalog',
          {
            select: 'id,title,slug,screening_date,event_timezone,live_price_ngn,live_price_usd,replay_price_ngn,replay_price_usd,live_replay_ready_at,live_recording_status',
            content_id: 'eq.' + id,
            status: 'eq.published',
            order: 'screening_date.asc',
          },
          publicScreeningSchema,
          controller.signal,
        );
        if (active) setScreenings(eventRows);
      } catch {
        if (active && !controller.signal.aborted) {
          setLoadError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, reloadKey]);

  const purchase = async (event: PublicScreening, ticketType: 'live' | 'replay') => {
    if (!user && !/^\S+@\S+\.\S+$/.test(guestEmail.trim())) {
      toast.error('Enter a valid email address to receive your ticket and secure access link.');
      return;
    }
    setCheckoutBusy(event.id + ticketType);
    try {
      const { data, error } = await supabase.functions.invoke('process-live-payment', {
        body: { screeningId: event.id, ticketType, currency, ...(!user ? { email: guestEmail.trim() } : {}) },
      });
      if (error) {
        toast.error(error.message || 'Checkout could not be started.');
        return;
      }
      const parsed = checkoutResponseSchema.safeParse(data);
      if (!parsed.success || !parsed.data.success || !parsed.data.checkoutUrl) {
        toast.error(parsed.success ? parsed.data.error || 'Checkout could not be started.' : 'The checkout response was invalid.');
        return;
      }
      window.location.assign(parsed.data.checkoutUrl);
    } catch {
      toast.error('Checkout could not be started. Please try again.');
    } finally { setCheckoutBusy(null); }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: content?.title ?? branding.platformName, url });
      else { await navigator.clipboard.writeText(url); toast.success('Public page link copied.'); }
    } catch { toast.message('Copy this page address to share it.'); }
  };

  if (loading) return <MainLayout><div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-7 w-7 animate-spin" /></div></MainLayout>;
  if (loadError) return <MainLayout><div role="alert" className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center"><Film className="mb-4 h-12 w-12 text-muted-foreground" /><h1 className="text-xl font-bold">This title could not be loaded</h1><p className="mt-2 text-sm text-muted-foreground">The catalogue service did not return a usable response. Your link has not been treated as unpublished.</p><div className="mt-5 flex flex-wrap justify-center gap-3"><Button onClick={() => setReloadKey(key => key + 1)}>Try again</Button><Button asChild variant="outline"><Link to="/cinema">Browse cinema</Link></Button></div></div></MainLayout>;
  if (!content) return <MainLayout><div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center"><Film className="mb-4 h-12 w-12 text-muted-foreground" /><h1 className="text-xl font-bold">This title is not available</h1><p className="mt-2 text-sm text-muted-foreground">The page may be unpublished or the link may be incorrect.</p><Button asChild className="mt-5"><Link to="/cinema">Browse cinema</Link></Button></div></MainLayout>;

  const posterUrl = safeHttpsUrl(content.poster_url);
  const trailerUrl = safeHttpsUrl(content.trailer_url);
  const money = (amount: number | null) => amount == null || amount <= 0
    ? 'Unavailable'
    : currency === 'NGN' ? '₦' + amount.toLocaleString() : "$" + amount.toLocaleString();

  return <MainLayout>
    <article className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <div className="grid gap-6 rounded-[2rem] border border-border/70 bg-gradient-to-br from-card via-card to-primary/5 p-4 shadow-xl sm:gap-8 sm:p-7 md:grid-cols-[minmax(220px,320px)_1fr]">
        <div>{posterUrl ? <img src={posterUrl} alt={content.title + ' poster'} className="w-full rounded-[1.5rem] object-cover shadow-2xl" /> : <div className="flex aspect-[2/3] items-center justify-center rounded-2xl bg-secondary"><Film className="h-16 w-16 text-muted-foreground" /></div>}</div>
        <div className="flex flex-col justify-center">
          <Badge className="mb-3 w-fit capitalize">{content.type}</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{content.title}</h1>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
            {content.release_date && <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />{new Date(content.release_date).getFullYear()}</span>}
            {content.duration && <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{Math.round(content.duration)} min</span>}
          </div>
          {content.genres?.length ? <div className="mt-4 flex flex-wrap gap-2">{content.genres.map(genre => <Badge key={genre} variant="outline">{genre}</Badge>)}</div> : null}
          {content.description && <p className="mt-6 whitespace-pre-wrap leading-7 text-muted-foreground">{content.description}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            <Button onClick={share} variant="outline"><Share2 className="mr-2 h-4 w-4" />Share title</Button>
            {trailerUrl && <Button asChild variant="outline"><a href={trailerUrl} target="_blank" rel="noopener noreferrer">Watch trailer</a></Button>}
          </div>
        </div>
      </div>
      {content.type === 'live' && !user && <div className="mt-8 max-w-md space-y-2"><label htmlFor="live-ticket-email" className="text-sm font-medium">Email for ticket delivery</label><Input id="live-ticket-email" type="email" autoComplete="email" placeholder="you@example.com" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} /><p className="text-xs text-muted-foreground">Your secure ticket claim link will be sent after payment is confirmed.</p></div>}
      <section className="mt-8 space-y-4"><h2 className="text-xl font-semibold">Support this creator</h2><EventContribution contentId={content.id} currency={supportCurrency} /><EventContributionFeed contentId={content.id} /></section>
      <section className="mt-12 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Screenings & access</h2>
          {content.type === 'live' && <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">Currency</span><Button size="sm" variant={currency === 'NGN' ? 'default' : 'outline'} onClick={() => setCurrency('NGN')}>NGN ₦</Button><Button size="sm" variant={currency === 'USD' ? 'default' : 'outline'} onClick={() => setCurrency('USD')}>USD $</Button></div>}
        </div>
        {screenings.length === 0 ? <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">This title is published. No ticketed screenings are available yet.</CardContent></Card> :
          <div className="grid gap-3 sm:grid-cols-2">{screenings.map(event => <Card key={event.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="font-medium">{event.title}</p><p className="text-xs text-muted-foreground">{event.screening_date ? <time dateTime={event.screening_date}>{formatScreeningDate(event.screening_date, event.event_timezone) || 'Date to be announced'}</time> : 'Date to be announced'}</p></div>
            {content.type === 'live' ? <div className="flex flex-wrap items-center justify-end gap-2">
              <Button size="sm" disabled={checkoutBusy === event.id + 'live' || money(currency === 'NGN' ? event.live_price_ngn : event.live_price_usd) === 'Unavailable'} onClick={() => void purchase(event, 'live')}>
                {checkoutBusy === event.id + 'live' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Ticket className="mr-2 h-4 w-4" />}Live pass · {money(currency === 'NGN' ? event.live_price_ngn : event.live_price_usd)}
              </Button>
              {event.live_recording_status === 'ready' && event.live_replay_ready_at && <Button size="sm" variant="outline" disabled={checkoutBusy === event.id + 'replay' || money(currency === 'NGN' ? event.replay_price_ngn : event.replay_price_usd) === 'Unavailable'} onClick={() => void purchase(event, 'replay')}>
                {checkoutBusy === event.id + 'replay' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Replay · {money(currency === 'NGN' ? event.replay_price_ngn : event.replay_price_usd)}
              </Button>}
            </div> : <Button asChild size="sm"><Link to={'/buy/' + event.slug}><Ticket className="mr-2 h-4 w-4" />Get ticket</Link></Button>}
          </CardContent></Card>)}</div>}
      </section>
    </article>
  </MainLayout>;
} + amount.toLocaleString();

  return <MainLayout>
    <article className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <div className="grid gap-6 rounded-[2rem] border border-border/70 bg-gradient-to-br from-card via-card to-primary/5 p-4 shadow-xl sm:gap-8 sm:p-7 md:grid-cols-[minmax(220px,320px)_1fr]">
        <div>{posterUrl ? <img src={posterUrl} alt={content.title + ' poster'} className="w-full rounded-[1.5rem] object-cover shadow-2xl" /> : <div className="flex aspect-[2/3] items-center justify-center rounded-2xl bg-secondary"><Film className="h-16 w-16 text-muted-foreground" /></div>}</div>
        <div className="flex flex-col justify-center">
          <Badge className="mb-3 w-fit capitalize">{content.type}</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{content.title}</h1>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
            {content.release_date && <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />{new Date(content.release_date).getFullYear()}</span>}
            {content.duration && <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{Math.round(content.duration)} min</span>}
          </div>
          {content.genres?.length ? <div className="mt-4 flex flex-wrap gap-2">{content.genres.map(genre => <Badge key={genre} variant="outline">{genre}</Badge>)}</div> : null}
          {content.description && <p className="mt-6 whitespace-pre-wrap leading-7 text-muted-foreground">{content.description}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            <Button onClick={share} variant="outline"><Share2 className="mr-2 h-4 w-4" />Share title</Button>
            {trailerUrl && <Button asChild variant="outline"><a href={trailerUrl} target="_blank" rel="noopener noreferrer">Watch trailer</a></Button>}
          </div>
        </div>
      </div>
      {content.type === 'live' && !user && <div className="mt-8 max-w-md space-y-2"><label htmlFor="live-ticket-email" className="text-sm font-medium">Email for ticket delivery</label><Input id="live-ticket-email" type="email" autoComplete="email" placeholder="you@example.com" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} /><p className="text-xs text-muted-foreground">Your secure ticket claim link will be sent after payment is confirmed.</p></div>}
      <section className="mt-8 space-y-4"><h2 className="text-xl font-semibold">Support this creator</h2><EventContribution contentId={content.id} currency={supportCurrency} /><EventContributionFeed contentId={content.id} /></section>
      <section className="mt-12 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Screenings & access</h2>
          {content.type === 'live' && <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">Currency</span><Button size="sm" variant={currency === 'NGN' ? 'default' : 'outline'} onClick={() => setCurrency('NGN')}>NGN ₦</Button><Button size="sm" variant={currency === 'USD' ? 'default' : 'outline'} onClick={() => setCurrency('USD')}>USD $</Button></div>}
        </div>
        {screenings.length === 0 ? <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">This title is published. No ticketed screenings are available yet.</CardContent></Card> :
          <div className="grid gap-3 sm:grid-cols-2">{screenings.map(event => <Card key={event.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="font-medium">{event.title}</p><p className="text-xs text-muted-foreground">{event.screening_date ? <time dateTime={event.screening_date}>{formatScreeningDate(event.screening_date, event.event_timezone) || 'Date to be announced'}</time> : 'Date to be announced'}</p></div>
            {content.type === 'live' ? <div className="flex flex-wrap items-center justify-end gap-2">
              <Button size="sm" disabled={checkoutBusy === event.id + 'live' || money(currency === 'NGN' ? event.live_price_ngn : event.live_price_usd) === 'Unavailable'} onClick={() => void purchase(event, 'live')}>
                {checkoutBusy === event.id + 'live' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Ticket className="mr-2 h-4 w-4" />}Live pass · {money(currency === 'NGN' ? event.live_price_ngn : event.live_price_usd)}
              </Button>
              {event.live_recording_status === 'ready' && event.live_replay_ready_at && <Button size="sm" variant="outline" disabled={checkoutBusy === event.id + 'replay' || money(currency === 'NGN' ? event.replay_price_ngn : event.replay_price_usd) === 'Unavailable'} onClick={() => void purchase(event, 'replay')}>
                {checkoutBusy === event.id + 'replay' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Replay · {money(currency === 'NGN' ? event.replay_price_ngn : event.replay_price_usd)}
              </Button>}
            </div> : <Button asChild size="sm"><Link to={'/buy/' + event.slug}><Ticket className="mr-2 h-4 w-4" />Get ticket</Link></Button>}
          </CardContent></Card>)}</div>}
      </section>
    </article>
  </MainLayout>;
}