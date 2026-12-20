import { useState, useEffect } from 'react';
import { z } from 'zod';
import { PromoBanner } from '@/components/cinema/PromoBanner';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Play, Ticket, Clock, Calendar, ArrowRight, Loader2, Film, Radio } from 'lucide-react';
import { Link } from "@/lib/routing/router-compat";
import { fetchCatalogRows } from '@/integrations/supabase/catalog';
import { usePageTitle } from '@/hooks/usePageTitle';
import { formatScreeningTime } from '@/lib/events/format-screening-date';

const screeningSchema = z.object({
  id: z.string(), title: z.string(), slug: z.string(),
  description: z.string().nullable().optional(), poster_url: z.string().nullable().optional(),
  banner_url: z.string().nullable().optional(), screening_date: z.string().nullable().optional(),
  event_timezone: z.string().nullable().optional(),
  duration: z.number().nullable().optional(), location_pricing: z.unknown().nullable().optional(),
  status: z.string(), lifecycle: z.string().nullable().optional(), event_type: z.string().nullable().optional(),
});
type Screening = Omit<z.infer<typeof screeningSchema>, 'location_pricing'> & { location_pricing: { nigeria?: number | string } | null };


function getTicketPriceLabel(screening: Screening): string | null {
  const rawPrice = screening.location_pricing?.nigeria;
  if (rawPrice === undefined || rawPrice === null || rawPrice === '') return null;
  const price = Number(rawPrice);
  if (!Number.isFinite(price) || price < 0) return null;
  return price === 0 ? 'Free' : `₦${price.toLocaleString()}`;
}

function formatStartsIn(target: Date, now: number): string {
  const totalMinutes = Math.max(0, Math.floor((target.getTime() - now) / 60_000));
  if (totalMinutes === 0) return 'Starting soon';
  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor((totalMinutes % 1_440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `Starts in ${days}d ${hours}h`;
  if (hours > 0) return `Starts in ${hours}h ${minutes}m`;
  return `Starts in ${minutes}m`;
}

function LiveNowSection({ screenings, loading, error, onRetry }: { screenings: Screening[]; loading: boolean; error: string; onRetry: () => void }) {
  return (
    <section className="border-b border-white/5 bg-background py-8 sm:py-10" aria-labelledby="live-now-heading">
      <div className="container mx-auto px-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[.2em] text-white/80">Happening now</p>
            <h2 id="live-now-heading" className="text-xl font-bold tracking-tight text-white sm:text-2xl">Live Now</h2>
          </div>
          <Link to="/cinema?type=live" className="inline-flex items-center gap-1 text-xs font-semibold text-white/90 hover:text-white">Explore live events <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        {loading ? (
          <div className="flex items-center gap-2 py-5 text-sm text-white/55"><Loader2 className="h-4 w-4 animate-spin" />Checking live events…</div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-6 text-sm text-white/70">
            Live events could not be verified. Please retry before assuming nothing is live.
            <Button onClick={onRetry} size="sm" variant="outline" className="ml-3">Retry</Button>
          </div>
        ) : screenings.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-5 py-6 text-sm text-white/55">No events are live right now. Browse the upcoming premieres below.</div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {screenings.map((screening) => (
              <article key={screening.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">
                <Link to={`/movie/${screening.slug}`} className="group flex min-h-[112px] gap-4 p-3 transition-colors hover:bg-white/[0.035]">
                  {screening.poster_url ? <img src={screening.poster_url} alt="" loading="lazy" className="h-24 w-16 shrink-0 rounded-lg object-cover" /> : <div aria-hidden="true" className="grid h-24 w-16 shrink-0 place-items-center rounded-lg bg-white/5"><Film className="h-6 w-6 text-white/35" /></div>}
                  <div className="min-w-0 flex-1 py-1">
                    <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-destructive"><Radio className="h-3 w-3" />Live now</span>
                    <h3 className="line-clamp-2 text-sm font-semibold text-white group-hover:text-primary">{screening.title}</h3>
                    <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">View live event <ArrowRight className="h-3 w-3" /></p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function PremiereWeekStrip({ screenings, loading, error, onRetry }: { screenings: Screening[]; loading: boolean; error: string; onRetry: () => void }) {
  const now = Date.now();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const premieres = screenings
    .flatMap(screening => {
      if (!screening.screening_date) return [];
      const date = new Date(screening.screening_date);
      return Number.isFinite(date.getTime()) && date.getTime() >= now && date < weekEnd
        ? [{ screening, date }]
        : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    const items = premieres.filter(item => item.date.toDateString() === date.toDateString());
    return { date, items };
  });

  return (
    <section className="border-y border-white/5 bg-background py-9 sm:py-12" aria-labelledby="premieres-week-heading">
      <div className="container mx-auto px-5">
        <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.22em] text-primary">The next seven days</p>
            <h2 id="premieres-week-heading" className="text-xl font-bold tracking-tight text-white sm:text-2xl md:text-3xl">Premieres this week</h2>
            <p className="mt-1 text-sm text-white/55">Choose your night. Your seat is waiting.</p>
          </div>
          <Link to="/cinema" className="hidden items-center gap-1 text-sm font-semibold text-primary transition-colors hover:text-primary/80 sm:inline-flex">
            Full schedule <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div role="status" aria-live="polite" className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-7 text-center text-sm text-white/55">Loading the premiere schedule…</div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-7 text-center sm:px-8">
            <p className="font-semibold text-white">The premiere schedule could not be verified.</p>
            <p className="mt-1 text-sm text-white/55">Retry to check the live catalogue. We will not report an empty schedule when the service is unavailable.</p>
            <Button onClick={onRetry} size="sm" variant="outline" className="mt-4">Retry schedule</Button>
          </div>
        ) : premieres.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-7 text-center sm:px-8">
            <Calendar className="mx-auto mb-3 h-7 w-7 text-primary/70" />
            <p className="font-semibold text-white">No premieres scheduled for the next seven days.</p>
            <p className="mt-1 text-sm text-white/55">Explore the cinema for other available titles and upcoming dates.</p>
            <Link to="/cinema" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-white underline underline-offset-4 hover:text-white/90">
              Explore DeGame <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div role="list" aria-label="Premiere schedule for the next seven days" className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 scrollbar-hide">
            {days.map((day, index) => (
              <div key={day.date.toISOString()} role="listitem" className="w-[230px] flex-shrink-0 snap-start rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:w-[250px]">
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-primary">{index === 0 ? 'Today' : day.date.toLocaleDateString(undefined, { weekday: 'short' })}</p>
                    <p className="mt-0.5 text-lg font-bold text-white">{day.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</p>
                  </div>
                  <Calendar className="h-4 w-4 text-white/35" />
                </div>

                {day.items.length === 0 ? (
                  <p className="py-3 text-xs text-white/35">No premiere scheduled</p>
                ) : (
                  <div className="space-y-4">
                    {day.items.slice(0, 2).map(({ screening, date }) => (
                      <article key={screening.id}>
                        <Link to={`/movie/${screening.slug}`} className="line-clamp-2 text-sm font-semibold text-white transition-colors hover:text-primary/80">
                          {screening.title}
                        </Link>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-white/55">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatScreeningTime(screening.screening_date ?? date.toISOString(), screening.event_timezone) || 'Time to be announced'}
                          </span>
                          <span className="font-semibold text-primary">
                            {getTicketPriceLabel(screening) || 'View details'}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-medium text-white/45">{formatStartsIn(date, now)}</span>
                          <Link to={getTicketPriceLabel(screening) ? `/buy/${screening.slug}` : `/movie/${screening.slug}`} className="inline-flex items-center gap-1 text-[11px] font-semibold text-white hover:text-primary/80">
                            {getTicketPriceLabel(screening) ? 'Get ticket' : 'Details'} <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </article>
                    ))}
                    {day.items.length > 2 && <p className="border-t border-white/10 pt-2 text-[11px] text-white/45">+ {day.items.length - 2} more premieres</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <Link to="/cinema" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary/80 sm:hidden">
          Full schedule <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

export default function Index() {
  usePageTitle('DeGame — Home');
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const fetchData = async () => {
      try {
        const rows = await fetchCatalogRows({
          view: 'public_screenings_catalog',
          select: 'id,title,slug,description,poster_url,banner_url,screening_date,event_timezone,duration,location_pricing,status,lifecycle,event_type',
          filters: { status: 'eq.published' }, order: 'screening_date.asc', signal: controller.signal,
        }, screeningSchema);
        const normalized = rows.map(row => {
          let pricing: unknown = row.location_pricing;
          if (typeof pricing === 'string') { try { pricing = JSON.parse(pricing) as unknown; } catch { pricing = null; } }
          const parsedPricing = z.object({ nigeria: z.union([z.number(), z.string()]).optional() }).passthrough().safeParse(pricing);
          return { ...row, location_pricing: parsedPricing.success ? parsedPricing.data : null };
        });
        if (active) setScreenings(normalized);
      } catch (error) {
        if (active && !(error instanceof DOMException && error.name === 'AbortError')) {
          console.error('featured_screenings_load_failed', error);
          setLoadError('Featured screenings are temporarily unavailable.');
        }
      } finally { if (active) setLoading(false); }
    };
    void fetchData();
    return () => { active = false; controller.abort(); };
  }, [reloadKey]);

  const retryFeatured = () => {
    setScreenings([]);
    setLoadError('');
    setLoading(true);
    setReloadKey(key => key + 1);
  };

  const now = Date.now();
  const upcomingScreenings = screenings.filter(screening => {
    const lifecycle = screening.lifecycle?.toLowerCase();
    if (lifecycle && lifecycle !== 'upcoming') return false;
    if (!screening.screening_date) return false;
    const date = new Date(screening.screening_date).getTime();
    return Number.isFinite(date) && date >= now;
  });
  const featuredScreening = upcomingScreenings[0] || null;
  // The public catalogue's lifecycle projection is authoritative; do not infer LIVE from a clock or client-side stream status.
  const liveScreenings = screenings.filter(screening => screening.lifecycle?.toLowerCase() === 'live');

  // Countdown
  const targetDate = featuredScreening?.screening_date
    ? new Date(featuredScreening.screening_date).getTime()
    : 0;

  useEffect(() => {
    const zero = { days: 0, hours: 0, mins: 0, secs: 0 };
    if (!Number.isFinite(targetDate) || targetDate <= Date.now()) { setCountdown(zero); return; }
    let timer: ReturnType<typeof setInterval> | undefined;
    const updateCountdown = () => {
      const diff = targetDate - Date.now();
      if (diff <= 0) {
        setCountdown(zero);
        if (timer) clearInterval(timer);
        return;
      }
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        mins: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        secs: Math.floor((diff % (1000 * 60)) / 1000),
      });
    };
    updateCountdown();
    if (targetDate > Date.now()) timer = setInterval(updateCountdown, 1000);
    return () => { if (timer) clearInterval(timer); };
  }, [targetDate]);

  return (
    <MainLayout>
      <PromoBanner placement="home" />
      {/* Hero */}
      <section className="relative isolate min-h-[560px] overflow-hidden bg-background animate-fade-in sm:min-h-[620px]">
        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-20 bg-gradient-to-br from-card via-background to-background ${featuredScreening?.banner_url || featuredScreening?.poster_url ? 'bg-cover bg-center opacity-55' : ''}`}
          style={featuredScreening?.banner_url || featuredScreening?.poster_url
            ? { backgroundImage: `url(${featuredScreening.banner_url || featuredScreening.poster_url})` }
            : undefined}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/85 to-background/35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-transparent to-background/20" />
        <div className="container relative z-10 mx-auto flex min-h-[560px] flex-col items-start justify-center px-5 py-16 sm:min-h-[620px] sm:py-20">
          <Badge className="mb-5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[10px] font-semibold tracking-[.18em] text-white backdrop-blur sm:mb-7 sm:text-xs">
            FEATURED ON DEGAME
          </Badge>

          {loading ? (
            <div className="py-12"><Loader2 className="w-8 h-8 animate-spin text-primary-foreground mx-auto" /></div>
          ) : loadError ? (
            <div className="max-w-xl py-8" role="alert">
              <h1 className="mb-3 text-3xl font-extrabold text-white sm:text-4xl">Featured experiences are unavailable.</h1>
              <p className="mb-6 text-sm text-white/70">We could not load the live catalogue. Your connection or the catalogue service may be temporarily unavailable.</p>
              <Button onClick={retryFeatured} size="lg" className="rounded-full">Try again</Button>
            </div>
          ) : featuredScreening ? (
            <>
              <h1 className="mb-4 max-w-4xl text-left text-4xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-5xl md:text-7xl lg:text-8xl">
                {featuredScreening.title}
              </h1>
              <p className="mb-7 max-w-xl text-left text-sm leading-relaxed text-white/75 sm:text-base md:text-lg">
                {featuredScreening.description}
              </p>

              {/* Countdown */}
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.2em] text-primary">Starts in</p>
              <div className="mb-7 inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur sm:gap-3 sm:px-6">
                {[
                  { val: countdown.days, label: 'd' },
                  { val: countdown.hours, label: 'h' },
                  { val: countdown.mins, label: 'm' },
                  { val: countdown.secs, label: 's' },
                ].map((unit, i) => (
                  <span key={i} className="flex items-baseline gap-0.5">
                    <span className="text-xl sm:text-2xl md:text-3xl font-bold text-primary-foreground tabular-nums">{unit.val}</span>
                    <span className="text-[10px] sm:text-xs text-primary-foreground/85 font-medium">{unit.label}</span>
                  </span>
                ))}
              </div>

              <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
                <Button size="lg" className="h-12 w-full gap-2 rounded-full bg-primary px-7 font-semibold text-white shadow-xl shadow-primary/20 hover:bg-primary/90 tap-scale sm:w-auto" asChild>
                  <Link to={getTicketPriceLabel(featuredScreening) ? `/buy/${featuredScreening.slug}` : `/movie/${featuredScreening.slug}`}>
                    <Ticket className="w-5 h-5" />
                    {getTicketPriceLabel(featuredScreening) ? (getTicketPriceLabel(featuredScreening) === 'Free' ? 'Get Free Ticket' : `Get Ticket — ${getTicketPriceLabel(featuredScreening)}`) : 'View Details'}
                  </Link>
                </Button>
                <Button size="lg" variant="ghost" className="h-12 w-full gap-2 rounded-full border border-white/20 bg-white/10 font-semibold text-white hover:bg-white/15 tap-scale sm:w-auto" asChild>
                  <Link to={`/movie/${featuredScreening.slug}`}>
                    <Play className="w-5 h-5" />
                    Watch Trailer
                  </Link>
                </Button>
              </div>

              {featuredScreening.screening_date && (
                <div className="mt-7 flex items-center justify-start gap-4 text-xs text-white/70 sm:text-sm">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    {new Date(featuredScreening.screening_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="py-8">
              <Film className="w-16 h-16 text-primary-foreground/50 mx-auto mb-4" />
              <h1 className="text-3xl sm:text-4xl font-extrabold text-primary-foreground mb-3">Coming Soon</h1>
              <p className="text-primary-foreground/90">No upcoming premieres scheduled yet. Check back soon!</p>
            </div>
          )}
        </div>
      </section>

      <LiveNowSection screenings={liveScreenings} loading={loading} error={loadError} onRetry={retryFeatured} />
      <PremiereWeekStrip screenings={upcomingScreenings} loading={loading} error={loadError} onRetry={retryFeatured} />

      {/* Featured / Coming Up */}
      <section className="py-10 sm:py-16">
        <div className="container mx-auto px-5">
          <div className="flex items-end justify-between mb-6 sm:mb-8">
            <div>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight">Coming Up</h2>
              <p className="text-muted-foreground text-sm mt-0.5 sm:mt-1">Your next nights at the cinema</p>
            </div>
            <Button variant="ghost" size="sm" className="rounded-full text-primary font-semibold gap-1 text-xs sm:text-sm hidden sm:flex" asChild>
              <Link to="/cinema">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
            </Button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : loadError ? (
            <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-7 text-center text-sm text-muted-foreground">
              Coming-up events could not be verified.
              <Button onClick={retryFeatured} size="sm" variant="outline" className="ml-3">Retry</Button>
            </div>
          ) : upcomingScreenings.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Film className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No upcoming screenings available yet</p>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide scroll-momentum sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:gap-4 sm:overflow-visible sm:pb-0">
              {upcomingScreenings.slice(0, 6).map((s, i) => (
                <Link
                  key={s.id}
                  to={`/movie/${s.slug}`}
                  className="group flex-shrink-0 w-[140px] sm:w-auto snap-start snap-card tap-scale animate-fade-in"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <div className="aspect-[2/3] relative rounded-2xl overflow-hidden bg-secondary mb-2 sm:mb-3">
                    <img src={s.poster_url || ''} alt={s.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                    <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 bg-primary text-primary-foreground text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full">
                      {getTicketPriceLabel(s) || 'View details'}
                    </div>
                    <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/10 transition-colors flex items-center justify-center">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-primary-foreground/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="w-4 h-4 sm:w-5 sm:h-5 text-primary fill-primary ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <h3 className="font-semibold text-xs sm:text-sm line-clamp-1 group-hover:text-primary transition-colors">{s.title}</h3>
                  {s.screening_date && (
                    <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <Calendar className="w-2.5 h-2.5" />
                      {new Date(s.screening_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}

          <Button variant="ghost" size="sm" className="rounded-full text-primary font-semibold gap-1 text-xs mt-4 w-full sm:hidden tap-scale" asChild>
            <Link to="/cinema">View all screenings <ArrowRight className="w-3.5 h-3.5" /></Link>
          </Button>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-10 sm:py-16">
        <div className="container mx-auto px-5 max-w-3xl">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-center mb-8 sm:mb-12">How It Works</h2>
          <div className="grid grid-cols-3 gap-4 sm:gap-8">
            {[
              { icon: Ticket, title: 'Buy ticket', desc: 'Grab your ticket in seconds.', step: '1' },
              { icon: Clock, title: 'Join showtime', desc: 'Access the virtual cinema.', step: '2' },
              { icon: Play, title: 'Enjoy', desc: 'Watch during your ticket’s access window.', step: '3' },
            ].map((item, i) => (
              <div key={item.step} className="text-center animate-fade-in" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3 sm:mb-4">
                  <item.icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                </div>
                <h3 className="font-bold text-xs sm:text-base mb-1">{item.title}</h3>
                <p className="text-[10px] sm:text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Install CTA for PWA */}
      <section className="py-8 sm:py-12 bg-primary/5">
        <div className="container mx-auto px-5 text-center max-w-md">
          <h3 className="text-lg sm:text-xl font-bold mb-2">Install DeGame</h3>
          <p className="text-sm text-muted-foreground mb-4">Add DeGame to your home screen for quick access to premieres and live experiences.</p>
          <p className="text-xs text-muted-foreground">
            📱 <strong>iPhone:</strong> Tap Share → Add to Home Screen<br />
            🤖 <strong>Android:</strong> Tap Menu → Install App
          </p>
        </div>
      </section>
    </MainLayout>
  );
}
