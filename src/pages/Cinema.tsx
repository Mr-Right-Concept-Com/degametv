import { useState, useEffect } from 'react';
import { z } from 'zod';
import { PromoBanner } from '@/components/cinema/PromoBanner';
import { MainLayout } from '@/components/layout/MainLayout';
import { FeatureGate } from '@/components/auth/FeatureGate';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar, Clock, Search, Ticket, Film, Star } from 'lucide-react';
import { Link, useSearchParams } from "@/lib/routing/router-compat";
import { fetchCatalogRows } from '@/integrations/supabase/catalog';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';

const contentRowSchema = z.object({
  id: z.string(), title: z.string(), type: z.string(),
  description: z.string().nullable().optional(), poster_url: z.string().nullable().optional(),
  genres: z.array(z.string()).nullable().optional(), release_date: z.string().nullable().optional(),
}).passthrough();
type ContentRow = z.infer<typeof contentRowSchema>;

const screeningRowSchema = z.object({
  id: z.string(), content_id: z.string().nullable().optional(), event_type: z.string().nullable().optional(), lifecycle: z.string().nullable().optional(),
  title: z.string(), slug: z.string(), description: z.string().nullable().optional(),
  poster_url: z.string().nullable().optional(), banner_url: z.string().nullable().optional(),
  screening_date: z.string().nullable().optional(), duration: z.number().nullable().optional(),
  location_pricing: z.unknown().nullable().optional(), status: z.string(),
  star_rating: z.number().nullable().optional(), age_rating: z.string().nullable().optional(),
}).passthrough();
type ScreeningRow = z.infer<typeof screeningRowSchema>;

type CatalogueLifecycleStatus = "upcoming" | "live" | "ended" | "unknown";

const CATALOGUE_LIFECYCLE_STATUS: Readonly<Record<string, CatalogueLifecycleStatus>> = {
  scheduled: "upcoming",
  pre_show_lobby: "upcoming",
  waiting_for_encoder: "upcoming",
  encoder_connected: "upcoming",
  live: "live",
  live_open: "live",
  live_gated: "live",
  encoder_disconnected: "live",
  ending: "live",
  ended: "ended",
  processing_replay: "ended",
  vod_ready: "ended",
  replay_available: "ended",
  published_vod: "ended",
  archived: "ended",
  cancelled: "ended",
  provisioning_failed: "ended",
  replay_failed: "ended",
};

function normalizeCatalogueLifecycle(value: string | null | undefined): CatalogueLifecycleStatus {
  return CATALOGUE_LIFECYCLE_STATUS[(value ?? "").trim().toLowerCase()] ?? "unknown";
}

function CinemaContent() {
  const [searchParams] = useSearchParams();
  const isScheduleView = searchParams.get('view') === 'schedule';
  const contentFilter = searchParams.get('type');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get('status') || 'all');
  const [sortOrder, setSortOrder] = useState<'date-asc' | 'date-desc' | 'title' | 'rating'>('date-asc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;
  const [screenings, setScreenings] = useState<ScreeningRow[]>([]);
  const [titles, setTitles] = useState<ContentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const fetchScreenings = async () => {
      try {
        const [titleData, screeningData] = await Promise.all([
          fetchCatalogRows({ view: 'public_content_catalog', select: 'id,title,type,description,poster_url,genres,release_date', order: 'created_at.desc', signal: controller.signal }, contentRowSchema),
          fetchCatalogRows({ view: 'public_screenings_catalog', select: 'id,content_id,title,slug,description,poster_url,banner_url,screening_date,duration,location_pricing,status,event_type,lifecycle,star_rating,age_rating', filters: { status: 'eq.published' }, order: 'screening_date.asc', signal: controller.signal }, screeningRowSchema),
        ]);
        if (active) { setTitles(titleData); setScreenings(screeningData); }
      } catch (error) {
        if (active && !(error instanceof DOMException && error.name === 'AbortError')) {
          console.error('cinema_catalogue_load_failed', error);
          setLoadError('The cinema catalogue could not be loaded. Please try again later.');
        }
      } finally { if (active) setLoading(false); }
    };
    void fetchScreenings();
    return () => { active = false; controller.abort(); };
  }, [reloadKey]);

  const retryCatalogue = () => {
    setLoadError('');
    setTitles([]);
    setScreenings([]);
    setLoading(true);
    setReloadKey(key => key + 1);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  useEffect(() => { setCurrentPage(1); }, [normalizedQuery, selectedCategory, selectedStatus, contentFilter]);
  const titleById = new Map(titles.map(title => [title.id, title]));
  const categories = [...new Set(titles.flatMap(title => title.genres ?? []).map(genre => genre.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const filtered = screenings.filter(s => {
    const linkedTitle = s.content_id ? titleById.get(s.content_id) : undefined;
    const searchableText = [s.title, s.description ?? '', linkedTitle?.title ?? '', ...(linkedTitle?.genres ?? [])].join(' ').toLowerCase();
    const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);
    const lifecycle = normalizeCatalogueLifecycle(s.lifecycle);
    const isLiveEvent = (s.event_type ?? '').trim().toLowerCase() === 'live';
    const matchesLive = contentFilter !== 'live'
      || (isLiveEvent && lifecycle !== 'ended')
      || lifecycle === 'live';
    const matchesStatus = selectedStatus === 'all' || lifecycle === selectedStatus;
    const category = selectedCategory.toLowerCase();
    const matchesCategory = selectedCategory === 'all'
      || (s.event_type ?? '').toLowerCase() === category
      || (linkedTitle?.type ?? '').toLowerCase() === category
      || (linkedTitle?.genres ?? []).some(genre => genre.trim().toLowerCase() === category);
    return matchesQuery && matchesLive && matchesStatus && matchesCategory;
  });
  const sortedFiltered = [...filtered].sort((a, b) => {
    if (sortOrder === 'title') return a.title.localeCompare(b.title);
    if (sortOrder === 'rating') return (b.star_rating ?? 0) - (a.star_rating ?? 0) || a.title.localeCompare(b.title);
    const left = a.screening_date ? new Date(a.screening_date).getTime() : 0;
    const right = b.screening_date ? new Date(b.screening_date).getTime() : 0;
    return sortOrder === 'date-desc' ? right - left : left - right;
  });
  const pageCount = Math.max(1, Math.ceil(sortedFiltered.length / pageSize));
  const visibleScreenings = sortedFiltered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const filteredTitles = titles.filter(title => {
    const matchesQuery = !normalizedQuery || title.title.toLowerCase().includes(normalizedQuery) || (title.description ?? '').toLowerCase().includes(normalizedQuery) || (title.genres || []).some(genre => genre.toLowerCase().includes(normalizedQuery));
    const matchesCategory = selectedCategory === 'all' || (title.genres ?? []).some(genre => genre.toLowerCase() === selectedCategory.toLowerCase()) || title.type.toLowerCase() === selectedCategory.toLowerCase();
    return matchesQuery && matchesCategory;
  });

  const getPrice = (pricing: unknown) => {
    let value: unknown = pricing;
    if (typeof value === 'string') {
      try { value = JSON.parse(value) as unknown; } catch { return 'Price unavailable'; }
    }
    const parsed = z.object({ nigeria: z.union([z.number(), z.string()]).optional() }).passthrough().safeParse(value);
    return parsed.success && parsed.data.nigeria !== undefined
      ? `₦${Number(parsed.data.nigeria).toLocaleString()}`
      : 'Price unavailable';
  };

  return (
    <>
      <PromoBanner placement="cinema" />
      <div className="container mx-auto px-4 py-7 sm:px-5 sm:py-12">
        <div className="mb-7 rounded-[2rem] border border-border/60 bg-gradient-to-br from-card via-card to-primary/10 p-6 shadow-sm sm:mb-10 sm:p-10">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[.2em] text-primary">Explore DeGame</p><h1 className="mb-2 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">A world of entertainment, all in one place.</h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">Discover videos, shorts, films, series, live experiences, podcasts, events and creator Pages. Watch what you love, find what’s next, and connect with the people behind it.</p>
        </div>

        <div className="mb-5 flex flex-wrap gap-2" aria-label="Browse cinema">
          <Link to="/cinema" aria-current={!contentFilter && !isScheduleView ? "page" : undefined} className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${!contentFilter && !isScheduleView ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}>All</Link>
          <Link to="/cinema?type=live" aria-current={contentFilter === "live" ? "page" : undefined} className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${contentFilter === "live" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}>Live now & events</Link>
          <Link to="/cinema?view=schedule" aria-current={isScheduleView ? "page" : undefined} className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${isScheduleView ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}>Schedule</Link>
        </div>
        <div className="mb-6 space-y-3 sm:mb-10">
          <div className="relative sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              aria-label="Search content, creators and events"
              placeholder="Search content, creators, premieres and live events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 rounded-full bg-secondary border-0 focus-visible:ring-primary/30 h-10"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2" aria-label="Catalogue filters">
            <label className="sr-only" htmlFor="catalogue-category">Category</label>
            <select id="catalogue-category" value={selectedCategory} onChange={event => setSelectedCategory(event.target.value)} className="h-10 rounded-full border border-border bg-card px-4 text-sm text-foreground">
              <option value="all">All categories</option>
              {[...new Set([...categories, ...titles.map(title => title.type).filter(Boolean)])].sort((a, b) => a.localeCompare(b)).map(category => <option key={category} value={category}>{category}</option>)}
            </select>
            <label className="sr-only" htmlFor="catalogue-status">Event status</label>
            <select id="catalogue-status" value={selectedStatus} onChange={event => setSelectedStatus(event.target.value)} className="h-10 rounded-full border border-border bg-card px-4 text-sm text-foreground">
              <option value="all">All statuses</option>
              <option value="upcoming">Upcoming</option>
              <option value="live">Live</option>
              <option value="ended">Ended</option>
            </select>
            <label className="sr-only" htmlFor="catalogue-sort">Sort catalogue</label>
            <select id="catalogue-sort" aria-label="Sort catalogue" value={sortOrder} onChange={event => { setSortOrder(event.target.value as typeof sortOrder); setCurrentPage(1); }} className="h-10 rounded-full border border-border bg-card px-4 text-sm text-foreground">
              <option value="date-asc">Date: earliest first</option><option value="date-desc">Date: latest first</option><option value="title">Title: A–Z</option><option value="rating">Top rated</option>
            </select>
            {(selectedCategory !== 'all' || selectedStatus !== 'all' || searchQuery || sortOrder !== 'date-asc') && <Button type="button" size="sm" variant="ghost" onClick={() => { setSearchQuery(''); setSelectedCategory('all'); setSelectedStatus('all'); setSortOrder('date-asc'); setCurrentPage(1); }}>Clear filters</Button>}
          </div>
        </div>

        {loadError && <div role="alert" aria-live="assertive" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 p-4 text-sm text-destructive"><p>{loadError}</p><Button type="button" variant="outline" size="sm" onClick={retryCatalogue}>Try again</Button></div>}
        {!isScheduleView && contentFilter !== 'live' && !loading && (
          <section id="catalogue" className="mb-12">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div><h2 className="text-xl font-semibold">Explore content</h2><p className="text-sm text-muted-foreground">Videos, shorts, films, series, episodes, podcasts, replays and on-demand content from approved creators.</p></div>
              <span className="text-xs text-muted-foreground">{filteredTitles.length} titles</span>
            </div>
            {filteredTitles.length ? <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {filteredTitles.map(title => <Link key={title.id} to={`/content/${title.id}`} className="group overflow-hidden rounded-[1.4rem] border border-border/70 bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="aspect-[2/3] overflow-hidden bg-secondary">{title.poster_url ? <img src={title.poster_url} alt={title.title} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105"/> : <div className="flex h-full items-center justify-center"><Film className="h-10 w-10 text-muted-foreground/50"/></div>}</div>
                <div className="p-4"><Badge variant="secondary" className="mb-2 capitalize">{title.type}</Badge><h3 className="line-clamp-1 text-sm font-semibold">{title.title}</h3><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{title.description || (title.genres || []).join(' · ') || 'Explore this title'}</p></div>
              </Link>)}
            </div>  : loadError ? null : <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No published titles match this search.</p>}
          </section>
        )}
        <section>
          <div className="mb-5"><h2 className="text-xl font-semibold">{isScheduleView ? 'Upcoming schedule' : contentFilter === 'live' ? 'Live events' : 'Upcoming screenings and events'}</h2><p className="text-sm text-muted-foreground">{isScheduleView ? 'Browse published events in chronological order.' : contentFilter === 'live' ? 'Discover live events and enter the experience.' : 'Get access to upcoming screenings, premieres and live experiences.'}</p></div>
        {loading ? (
          <div role="status" aria-live="polite" aria-busy="true" className="flex min-h-40 flex-col items-center justify-center gap-3 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
            <span>Loading the published catalogue and event schedule…</span>
          </div>
        ) : (
          <div data-testid="screening-catalogue" className="flex flex-col gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
            {visibleScreenings.map((s) => (
              <Link
                key={s.id}
                to={s.event_type === 'live' && s.content_id ? `/content/${s.content_id}` : `/movie/${s.slug}`}
                className="monzo-card group flex flex-row gap-4 rounded-[1.5rem] p-4 sm:flex-col sm:gap-0 sm:p-5"
              >
                <div className="w-24 h-32 sm:w-full sm:h-auto sm:aspect-video flex-shrink-0 rounded-xl overflow-hidden bg-secondary sm:mb-4">
                  <img
                    src={s.poster_url || s.banner_url || '/placeholder.svg'}
                    alt={s.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h2 className="font-bold text-sm sm:text-base line-clamp-1 group-hover:text-primary transition-colors">
                      {s.title}
                    </h2>
                    <span className="text-xs sm:text-sm font-bold text-foreground whitespace-nowrap">
                      {getPrice(s.location_pricing)}
                    </span>
                  </div>

                  {s.description && (
                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 mb-3 sm:mb-4">
                      {s.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-[10px] sm:text-xs text-muted-foreground mb-3 sm:mb-4">
                    {s.screening_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        {new Date(s.screening_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                    {s.duration && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        {s.duration}min
                      </span>
                    )}
                    {(s.star_rating ?? 0) > 0 && (
                      <span className="flex items-center gap-1">
                        <Star className="w-3 h-3 fill-accent text-accent" />
                        {Number(s.star_rating).toFixed(1)}
                      </span>
                    )}
                    {s.age_rating && (
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-accent text-accent">
                        {s.age_rating}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center justify-end pt-3 border-t border-border">
                    <Button size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 gap-1 text-[10px] sm:text-xs h-7 sm:h-8 px-3 sm:px-4">
                      <Ticket className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      {s.event_type === 'live' ? 'View live event' : 'View Movie'}
                    </Button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {!loading && !loadError && sortedFiltered.length > 0 && pageCount > 1 && (
          <nav aria-label="Catalogue pagination" className="mt-7 flex items-center justify-center gap-3">
            <Button type="button" variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))}>Previous</Button>
            <span aria-live="polite" className="text-sm text-muted-foreground">Page {currentPage} of {pageCount} · {sortedFiltered.length} events</span>
            <Button type="button" variant="outline" size="sm" disabled={currentPage >= pageCount} onClick={() => setCurrentPage(page => Math.min(pageCount, page + 1))}>Next</Button>
          </nav>
        )}
        {!loading && !loadError && sortedFiltered.length === 0 && (
          <div role="status" aria-live="polite" className="text-center py-16 sm:py-20">
            <Film className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4 text-muted-foreground/40" />
            <h3 className="text-base sm:text-lg font-semibold mb-1">No matching events found</h3>
            <p className="text-xs sm:text-sm text-muted-foreground">Try another search or adjust the category and status filters to explore more events.</p>
            <Button type="button" variant="outline" className="mt-4" onClick={() => { setSearchQuery(''); setSelectedCategory('all'); setSelectedStatus('all'); setSortOrder('date-asc'); setCurrentPage(1); }}>Clear search and filters</Button>
          </div>
        )}
        </section>
      </div>
    </>
  );
}

 
export default function Cinema() {
  usePageTitle('Discover');
  return (
    <MainLayout>
      <FeatureGate
        featureKey="cinema.catalogue"
        fallback={(
          <section className="container mx-auto px-4 py-16" aria-labelledby="cinema-unavailable-heading">
            <h1 id="cinema-unavailable-heading" className="text-2xl font-bold tracking-tight">Discover is temporarily unavailable</h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">The DeGame cinema catalogue is being prepared. Please check back shortly.</p>
            <Link to="/" className="mt-5 inline-flex text-sm font-semibold text-primary underline-offset-4 hover:underline">Return to DeGame</Link>
          </section>
        )}
      >
        <CinemaContent />
      </FeatureGate>
    </MainLayout>
  );
}
