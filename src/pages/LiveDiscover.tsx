import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/routing/router-compat";
import { Radio, CalendarClock, RefreshCw, Search, Video, AlertCircle } from "lucide-react";
import { z } from "zod";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { fetchCatalogRows } from "@/integrations/supabase/catalog";
import { usePageTitle } from "@/hooks/usePageTitle";

const liveEventSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  poster_url: z.string().nullable().optional(),
  banner_url: z.string().nullable().optional(),
  screening_date: z.string().nullable().optional(),
  duration: z.number().nullable().optional(),
  status: z.string(),
  event_type: z.string().nullable().optional(),
  lifecycle: z.string().nullable().optional(),
  live_started_at: z.string().nullable().optional(),
  live_ended_at: z.string().nullable().optional(),
  organizer_display_name: z.string().nullable().optional(),
  organizer_logo_url: z.string().nullable().optional(),
}).passthrough();

type LiveEvent = z.infer<typeof liveEventSchema>;
type View = "live" | "upcoming";

function isLive(event: LiveEvent) {
  return Boolean(event.live_started_at && !event.live_ended_at)
    || (event.lifecycle ?? "").toLowerCase() === "live";
}

function isUpcomingLive(event: LiveEvent) {
  const lifecycle = (event.lifecycle ?? "").toLowerCase();
  return (event.event_type ?? "").toLowerCase() === "live"
    && !isLive(event)
    && !["ended", "cancelled", "archived", "replay_available", "published_vod"].includes(lifecycle);
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Time to be announced";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Time to be announced"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function LiveDiscover() {
  usePageTitle("Live — DeGame");
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState<View>("live");
  const [search, setSearch] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const rows = await fetchCatalogRows({
          view: "public_screenings_catalog",
          select: "id,title,slug,description,poster_url,banner_url,screening_date,duration,status,event_type,lifecycle,live_started_at,live_ended_at,organizer_display_name,organizer_logo_url",
          filters: { status: "eq.published" },
          order: "screening_date.asc",
          signal: controller.signal,
        }, liveEventSchema);
        if (active) setEvents(rows);
      } catch (cause) {
        if (active && !(cause instanceof DOMException && cause.name === "AbortError")) {
          setEvents([]);
          setError("Live experiences could not be loaded. Please try again.");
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
  }, [reload]);

  const visibleEvents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return events
      .filter((event) => view === "live" ? isLive(event) : isUpcomingLive(event))
      .filter((event) => !query || [event.title, event.description ?? "", event.organizer_display_name ?? ""]
        .join(" ").toLocaleLowerCase().includes(query));
  }, [events, search, view]);

  const liveCount = events.filter(isLive).length;
  const upcomingCount = events.filter(isUpcomingLive).length;

  return (
    <MainLayout>
      <main className="min-h-[70vh] bg-background">
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                <Radio className="h-4 w-4" /> DeGame Live
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Happening live. Together.</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                Discover live experiences, join the conversation and find what is coming next.
              </p>
            </div>
            <Button asChild>
              <Link to="/studio/live"><Video className="mr-2 h-4 w-4" /> Open creator studio</Link>
            </Button>
          </div>

          <div className="mb-6 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2" role="tablist" aria-label="Live experiences">
              <Button type="button" size="sm" variant={view === "live" ? "default" : "outline"} role="tab" aria-selected={view === "live"} onClick={() => setView("live")}>
                <Radio className="mr-2 h-4 w-4" /> Live now <span className="ml-2 tabular-nums">{liveCount}</span>
              </Button>
              <Button type="button" size="sm" variant={view === "upcoming" ? "default" : "outline"} role="tab" aria-selected={view === "upcoming"} onClick={() => setView("upcoming")}>
                <CalendarClock className="mr-2 h-4 w-4" /> Upcoming <span className="ml-2 tabular-nums">{upcomingCount}</span>
              </Button>
            </div>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1 sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search live experiences" aria-label="Search live experiences" className="pl-9" />
              </div>
              <Button type="button" variant="outline" size="icon" aria-label="Refresh live experiences" onClick={() => setReload((value) => value + 1)} disabled={loading}>
                <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              </Button>
            </div>
          </div>

          {error && (
            <div role="alert" className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
              <span className="flex items-center gap-2 text-foreground"><AlertCircle className="h-4 w-4 text-destructive" />{error}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => setReload((value) => value + 1)}>Retry</Button>
            </div>
          )}

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading live experiences">
              {[0, 1, 2].map((item) => <div key={item} className="aspect-video animate-pulse rounded-2xl bg-muted" />)}
            </div>
          ) : visibleEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
              <Radio className="mx-auto mb-4 h-8 w-8 text-muted-foreground" />
              <h2 className="text-lg font-semibold text-foreground">{view === "live" ? "Nothing is live right now" : "No upcoming live experiences"}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                {view === "live" ? "Check upcoming events or come back when a creator goes live." : "New live experiences will appear here when creators publish their schedule."}
              </p>
              {view === "live" && <Button className="mt-5" variant="outline" onClick={() => setView("upcoming")}>Explore upcoming</Button>}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEvents.map((event) => {
                const live = isLive(event);
                const image = event.banner_url || event.poster_url;
                return (
                  <Link key={event.id} to={`/movie/${encodeURIComponent(event.slug)}`} className="group overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <div className="relative aspect-video overflow-hidden bg-muted">
                      {image ? <img src={image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : <div className="grid h-full place-items-center text-muted-foreground"><Radio className="h-8 w-8" /></div>}
                      <div className="absolute left-3 top-3">
                        <Badge variant={live ? "destructive" : "secondary"}>{live ? "LIVE NOW" : "UPCOMING"}</Badge>
                      </div>
                    </div>
                    <div className="space-y-2 p-4">
                      <h2 className="line-clamp-2 font-semibold text-foreground group-hover:text-primary">{event.title}</h2>
                      <p className="text-sm text-muted-foreground">{event.organizer_display_name || "Creator"}</p>
                      <p className="text-xs text-muted-foreground">{live ? "On air now" : formatDate(event.screening_date)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </MainLayout>
  );
}
