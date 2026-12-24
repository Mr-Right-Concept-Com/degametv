import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/routing/router-compat";
import { Search, Users, Globe, AlertCircle, RefreshCw } from "lucide-react";
import { z } from "zod";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { usePageTitle } from "@/hooks/usePageTitle";

const pageSchema = z.object({
  id: z.string().uuid(),
  handle: z.string(),
  display_name: z.string(),
  page_type: z.string(),
  description: z.string().nullable(),
  logo_url: z.string().nullable(),
  cover_url: z.string().nullable(),
  verification: z.string(),
});

type CreatorPage = z.infer<typeof pageSchema>;

export default function CreatorDirectory() {
  usePageTitle("Creators — DeGame");
  const [pages, setPages] = useState<CreatorPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      const { data, error: queryError } = await supabase
        .from("pages")
        .select("id,handle,display_name,page_type,description,logo_url,cover_url,verification")
        .eq("visibility", "public")
        .is("archived_at", null)
        .neq("verification", "suspended")
        .order("display_name", { ascending: true })
        .limit(100);
      if (!active) return;
      if (queryError) {
        setPages([]);
        setError("Creator Pages could not be loaded. Please retry.");
      } else {
        const parsed = z.array(pageSchema).safeParse(data ?? []);
        if (!parsed.success) {
          setPages([]);
          setError("The Creator directory returned an unexpected response.");
        } else {
          setPages(parsed.data);
        }
      }
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [reload]);

  const visiblePages = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return pages;
    return pages.filter((page) =>
      [page.display_name, page.handle, page.page_type, page.description ?? ""]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query)
    );
  }, [pages, search]);

  return (
    <MainLayout>
      <main className="min-h-[70vh] bg-background">
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary"><Users className="h-4 w-4" /> Creator network</p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Meet the people behind the work.</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">Discover creators, studios, organisations and the communities they build on DeGame.</p>
            </div>
            <Button asChild><Link to="/creator/onboarding">Create your Page</Link></Button>
          </div>

          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search creators and organisations" aria-label="Search creators and organisations" className="pl-9" />
            </div>
            <p className="text-xs text-muted-foreground">{loading ? "Loading Pages…" : `${visiblePages.length} public ${visiblePages.length === 1 ? "Page" : "Pages"}`}</p>
          </div>

          {error && <div role="alert" className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"><span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 text-destructive" />{error}</span><Button type="button" size="sm" variant="outline" onClick={() => setReload((value) => value + 1)}><RefreshCw className="mr-2 h-4 w-4" />Retry</Button></div>}

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading creators">
              {[0, 1, 2].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-muted" />)}
            </div>
          ) : visiblePages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
              <Users className="mx-auto mb-4 h-8 w-8 text-muted-foreground" />
              <h2 className="text-lg font-semibold text-foreground">{search.trim() ? "No matching Pages" : "The creator network is just getting started"}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{search.trim() ? "Try another name, handle or category." : "Public creator and organisation Pages will appear here when they are published."}</p>
              {!search.trim() && <Button asChild className="mt-5" variant="outline"><Link to="/creator/onboarding">Create the first Page</Link></Button>}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visiblePages.map((page) => (
                <Link key={page.id} to={`/creator/${encodeURIComponent(page.handle)}`} className="group overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="relative h-28 overflow-hidden bg-muted">
                    {page.cover_url ? <img src={page.cover_url} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="h-full bg-gradient-to-r from-muted via-muted/60 to-primary/10" />}
                    <div className="absolute -bottom-7 left-4 grid h-16 w-16 place-items-center overflow-hidden rounded-2xl border-4 border-card bg-background text-xl font-semibold">
                      {page.logo_url ? <img src={page.logo_url} alt="" loading="lazy" className="h-full w-full object-cover" /> : page.display_name.slice(0, 1).toUpperCase()}
                    </div>
                  </div>
                  <div className="p-4 pt-10">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{page.page_type.replaceAll("_", " ")}</Badge>
                      {page.verification === "verified" && <Badge variant="outline">Verified</Badge>}
                    </div>
                    <h2 className="font-semibold text-foreground group-hover:text-primary">{page.display_name}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">@{page.handle}</p>
                    <p className="mt-3 line-clamp-3 min-h-[3.75rem] text-sm text-muted-foreground">{page.description || "Explore this Page and its published work."}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-primary"><Globe className="h-3.5 w-3.5" /> Visit Page</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </MainLayout>
  );
}
