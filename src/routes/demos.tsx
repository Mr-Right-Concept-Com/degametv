import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/lib/routing/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { fetchCatalogRows } from "@/integrations/supabase/catalog";
import { usePageTitle } from "@/hooks/usePageTitle";
import { ArrowRight, CalendarDays, Clapperboard, Compass, Film, Radio, Users, Video, CirclePlay, Ticket, Loader2, RefreshCw, MonitorPlay } from "lucide-react";

const contentSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  description: z.string().nullable().optional(),
  poster_url: z.string().nullable().optional(),
  trailer_url: z.string().nullable().optional(),
  creator_page_handle: z.string().nullable().optional(),
  creator_display_name: z.string().nullable().optional(),
}).passthrough();

const screeningSchema = z.object({
  id: z.string(),
  content_id: z.string().nullable().optional(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  poster_url: z.string().nullable().optional(),
  screening_date: z.string().nullable().optional(),
  event_type: z.string().nullable().optional(),
  lifecycle: z.string().nullable().optional(),
  status: z.string(),
}).passthrough();

const pageSchema = z.object({
  id: z.string(),
  handle: z.string(),
  display_name: z.string(),
  page_type: z.string(),
  description: z.string().nullable().optional(),
  logo_url: z.string().nullable().optional(),
  cover_url: z.string().nullable().optional(),
  verification: z.string().nullable().optional(),
}).passthrough();

type DemoContent = z.infer<typeof contentSchema>;
type DemoScreening = z.infer<typeof screeningSchema>;
type DemoCreator = z.infer<typeof pageSchema>;

const CONTENT_TYPES = [
  { key: "movie", label: "Films", detail: "Feature films and premieres", icon: Film },
  { key: "series", label: "Series", detail: "Multi-season stories", icon: Clapperboard },
  { key: "episode", label: "Episodes", detail: "Individual series episodes", icon: MonitorPlay },
  { key: "trailer", label: "Trailers", detail: "Promotional previews", icon: Video },
  { key: "short", label: "Shorts", detail: "Short-form video", icon: CirclePlay },
  { key: "live", label: "Live events", detail: "Broadcasts and live screenings", icon: Radio },
  { key: "vod", label: "Video on demand", detail: "On-demand playback", icon: MonitorPlay },
  { key: "channel", label: "Channels", detail: "Creator-led destinations", icon: Users },
] as const;

export function DemoCenter() {
  usePageTitle("Demo Centre");
  const [content, setContent] = useState<DemoContent[]>([]);
  const [screenings, setScreenings] = useState<DemoScreening[]>([]);
  const [creators, setCreators] = useState<DemoCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");

    void Promise.all([
      fetchCatalogRows({
        view: "public_content_catalog",
        select: "id,title,type,description,poster_url,trailer_url,creator_page_handle,creator_display_name",
        order: "created_at.desc",
        signal: controller.signal,
      }, contentSchema),
      fetchCatalogRows({
        view: "public_screenings_catalog",
        select: "id,content_id,title,slug,description,poster_url,screening_date,event_type,lifecycle,status",
        filters: { status: "eq.published" },
        order: "screening_date.asc",
        signal: controller.signal,
      }, screeningSchema),
      supabase.from("pages")
        .select("id,handle,display_name,page_type,description,logo_url,cover_url,verification")
        .eq("visibility", "public")
        .is("archived_at", null)
        .like("display_name", "[DEMO]%")
        .order("created_at", { ascending: false }),
    ]).then(([contentRows, screeningRows, pageResult]) => {
      if (!active) return;
      if (pageResult.error) throw pageResult.error;
      const parsedPages = z.array(pageSchema).safeParse(pageResult.data ?? []);
      if (!parsedPages.success) throw new Error("Creator demo records did not match the public Page contract.");
      setContent(contentRows.filter(row => row.title.startsWith("[DEMO]")));
      setScreenings(screeningRows.filter(row => row.title.startsWith("[DEMO]")));
      setCreators(parsedPages.data);
    }).catch((cause: unknown) => {
      if (!active || (cause instanceof DOMException && cause.name === "AbortError")) return;
      console.error("demo_centre_load_failed", cause);
      setError(cause instanceof Error ? cause.message : "Demo records could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retry]);

  const contentByType = useMemo(() => {
    const grouped = new Map<string, DemoContent[]>();
    for (const item of content) grouped.set(item.type, [...(grouped.get(item.type) ?? []), item]);
    return grouped;
  }, [content]);

  const screeningByContent = useMemo(() => {
    const grouped = new Map<string, DemoScreening[]>();
    for (const item of screenings) {
      if (!item.content_id) continue;
      grouped.set(item.content_id, [...(grouped.get(item.content_id) ?? []), item]);
    }
    return grouped;
  }, [screenings]);

  return (
    <MainLayout>
      <main className="mx-auto w-full max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
        <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-card via-card to-primary/10 p-6 sm:p-10">
          <Badge className="mb-4">Product test gallery</Badge>
          <div className="max-w-3xl">
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Explore DeGame demos.</h1>
            <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
              These examples are loaded from DeGame’s published demo records and public creator Pages.
              Use them to inspect the viewer, event, creator and live-event journeys without confusing
              demonstration content with production releases.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild><Link to="/cinema">Explore the cinema <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              <Button asChild variant="outline"><Link to="/auth">Sign in to test account flows</Link></Button>
            </div>
          </div>
        </section>

        <section aria-labelledby="demo-flows">
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">End-to-end journeys</p>
            <h2 id="demo-flows" className="mt-1 text-2xl font-bold">Choose a flow to test</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Discover & watch", description: "Browse the catalogue and open a content detail page.", href: "/cinema", icon: Compass },
              { title: "Tickets & admission", description: "Inspect event pricing, checkout and your ticket wallet.", href: "/dashboard?tab=tickets", icon: Ticket },
              { title: "Creator Pages", description: "Visit a public creator or studio storefront.", href: "/creator/demo-ada-creator", icon: Users },
              { title: "Create & publish", description: "Enter the unified Studio creation workflow.", href: "/studio/create", icon: Clapperboard },
              { title: "Broadcast live", description: "Open the live production workspace and device preflight.", href: "/studio/live", icon: Radio },
              { title: "My account", description: "Review profile, tickets, watch history and wallet.", href: "/dashboard", icon: Users },
              { title: "Live events", description: "Browse scheduled and currently live event listings.", href: "/cinema?type=live", icon: CalendarDays },
              { title: "Studio organization", description: "Inspect the organization Page workspace.", href: "/studio/page", icon: MonitorPlay },
            ].map(flow => (
              <Card key={flow.title} className="border-white/10 bg-card/70">
                <CardContent className="flex h-full flex-col p-5">
                  <flow.icon className="mb-3 h-5 w-5 text-primary" />
                  <h3 className="font-semibold">{flow.title}</h3>
                  <p className="mt-1 flex-1 text-sm text-muted-foreground">{flow.description}</p>
                  <Button asChild variant="ghost" className="mt-4 justify-start px-0">
                    <Link to={flow.href}>Open flow <ArrowRight className="ml-2 h-4 w-4" /></Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="demo-content">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Content formats</p>
            <h2 id="demo-content" className="mt-1 text-2xl font-bold">All eight content types</h2>
            <p className="mt-1 text-sm text-muted-foreground">Counts below reflect published demo records currently present in the database.</p>
          </div>
          {loading ? (
            <div role="status" className="flex items-center gap-2 rounded-2xl border border-white/10 p-6 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading published demos…</div>
          ) : error ? (
            <div role="alert" className="rounded-2xl border border-destructive/30 p-6 text-sm">
              <p className="font-semibold">Demo catalogue unavailable</p>
              <p className="mt-1 text-muted-foreground">{error}</p>
              <Button className="mt-4" size="sm" variant="outline" onClick={() => setRetry(value => value + 1)}><RefreshCw className="mr-2 h-4 w-4" />Retry</Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CONTENT_TYPES.map(type => {
                const rows = contentByType.get(type.key) ?? [];
                const TypeIcon = type.icon;
                return (
                  <Card key={type.key} className="border-white/10 bg-card/60">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <TypeIcon className="h-5 w-5 text-primary" />
                        <Badge variant={rows.length ? "default" : "outline"}>{rows.length} demos</Badge>
                      </div>
                      <h3 className="mt-4 font-semibold">{type.label}</h3>
                      <p className="mt-1 min-h-10 text-xs text-muted-foreground">{type.detail}</p>
                      {rows.length > 0 ? (
                        <div className="mt-3 space-y-2">
                          {rows.slice(0, 3).map(row => {
                            const event = screeningByContent.get(row.id)?.[0];
                            return (
                              <Link key={row.id} to={event ? `/movie/${event.slug}` : `/content/${row.id}`} className="block rounded-lg border border-white/10 p-3 text-sm transition-colors hover:border-primary/50">
                                <span className="font-medium">{row.title.replace(/^\[DEMO\]\s*/, "")}</span>
                                <span className="mt-1 block text-xs text-muted-foreground">{event ? "Open event details" : "Open content details"}</span>
                              </Link>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="mt-3 space-y-3">
                          <p className="rounded-lg bg-white/[.03] p-3 text-xs text-muted-foreground">No published demo record exists for this format yet. Create one through Studio to test its metadata and publishing workflow.</p>
                          <Button asChild size="sm" variant="outline" className="w-full">
                            <Link to="/studio/create">Create {type.label.toLowerCase()} demo</Link>
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="demo-creators">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Creator experiences</p>
            <h2 id="demo-creators" className="mt-1 text-2xl font-bold">Creator & studio Pages</h2>
          </div>
          {loading ? <div className="rounded-2xl border border-white/10 p-6 text-sm text-muted-foreground">Loading creator demos…</div> :
            creators.length === 0 ? <div className="rounded-2xl border border-white/10 p-6 text-sm text-muted-foreground">No public creator demo Pages are available.</div> :
            <div className="grid gap-4 sm:grid-cols-2">
              {creators.map(creator => (
                <Card key={creator.id} className="overflow-hidden border-white/10 bg-card/70">
                  {creator.cover_url && <img src={creator.cover_url} alt="" loading="lazy" className="h-32 w-full object-cover" />}
                  <CardContent className="flex items-center gap-4 p-5">
                    {creator.logo_url ? <img src={creator.logo_url} alt="" loading="lazy" className="h-14 w-14 rounded-xl object-cover" /> : <div className="grid h-14 w-14 place-items-center rounded-xl bg-white/5"><Users className="h-6 w-6" /></div>}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{creator.display_name.replace(/^\[DEMO\]\s*/, "")}</h3>
                      <p className="text-xs capitalize text-muted-foreground">{creator.page_type} · @{creator.handle}</p>
                      <Button asChild variant="link" className="h-auto px-0 pt-2">
                        <Link to={`/creator/${creator.handle}`}>Visit Page <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          }
        </section>

        <section aria-labelledby="demo-live">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Live production</p>
            <h2 id="demo-live" className="mt-1 text-2xl font-bold">Scheduled live demos</h2>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              These are real scheduled demo event records. A viewer can inspect the event and admission flow now.
              Live playback becomes available only after a creator starts a real provider-backed broadcast and the viewer has valid admission.
            </p>
          </div>
          {loading ? <div className="rounded-2xl border border-white/10 p-6 text-sm text-muted-foreground">Loading live events…</div> :
            screenings.filter(item => item.event_type === "live").length === 0 ?
              <div className="rounded-2xl border border-white/10 p-6 text-sm text-muted-foreground">No published live demo events are available.</div> :
              <div className="grid gap-4 md:grid-cols-2">
                {screenings.filter(item => item.event_type === "live").map(event => (
                  <Card key={event.id} className="border-white/10 bg-card/70">
                    <CardContent className="p-5">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <Badge variant="outline">LIVE DEMO</Badge>
                        <Badge variant={event.lifecycle?.toLowerCase() === "live" ? "destructive" : "secondary"}>{event.lifecycle || "Scheduled"}</Badge>
                      </div>
                      <h3 className="text-lg font-semibold">{event.title.replace(/^\[DEMO\]\s*/, "")}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{event.description || "A DeGame live event test experience."}</p>
                      {event.screening_date && <p className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays className="h-4 w-4" />{new Date(event.screening_date).toLocaleString()}</p>}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button asChild><Link to={`/movie/${event.slug}`}>Open event & admission <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
                        <Button asChild variant="outline"><Link to="/cinema?type=live">Browse live events</Link></Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
          }
        </section>

        <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-7">
          <h2 className="text-xl font-bold">Test safely</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
            Demo records are labelled and remain separate from real creator submissions. Do not treat a scheduled demo as a live broadcast.
            Payments, ticket entitlements, creator permissions and playback authorization continue to use the same production security rules.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild variant="outline"><Link to="/studio">Open Creator Studio</Link></Button>
            <Button asChild variant="outline"><Link to="/dashboard">Open viewer dashboard</Link></Button>
            <Button asChild variant="ghost"><Link to="/support">Get support</Link></Button>
          </div>
        </section>
      </main>
    </MainLayout>
  );
}


export const Route = createFileRoute("/demos")({
  component: DemoCenter,
});
