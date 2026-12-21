import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type PublicPage = {
  id: string;
  handle: string;
  display_name: string;
  page_type: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  verification: "verified" | "unverified" | "pending" | "suspended";
};

type PublicContent = { id: string; title: string; description: string | null; type: string | null; poster_url: string | null; duration: number | null; release_date: string | null };
type PublicStorefront = { legal_seller_name: string | null; contact_email: string | null; return_policy: string | null; terms_of_sale: string | null };

type PageState =
  | { status: "loading" }
  | { status: "not_found" }
  | { status: "unavailable"; reason: string }
  | { status: "connected"; data: PublicPage };

type FollowState = "checking" | "signed_out" | "following" | "not_following" | "unavailable";

const db = supabase as unknown as SupabaseClient;

export const Route = createFileRoute("/creator/$slug")({ component: CreatorStorefrontRoute });

function CreatorStorefrontRoute() {
  const { slug } = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const [page, setPage] = useState<PageState>({ status: "loading" });
  const [followState, setFollowState] = useState<FollowState>("checking");
  const [followBusy, setFollowBusy] = useState(false);
  const [followMessage, setFollowMessage] = useState("");
  const [followRevision, setFollowRevision] = useState(0);
  const [publishedContent, setPublishedContent] = useState<PublicContent[]>([]);
  const [storefront, setStorefront] = useState<PublicStorefront | null>(null);
  const [storefrontUnavailable, setStorefrontUnavailable] = useState(false);
  const [contentState, setContentState] = useState<"loading" | "ready" | "unavailable">("loading");

  const loadPage = useCallback(async () => {
    setPage({ status: "loading" });
    const { data, error } = await db
      .from("pages")
      .select("id,handle,display_name,page_type,description,logo_url,cover_url,verification")
      .eq("handle", slug)
      .in("visibility", ["public", "unlisted"])
      .is("archived_at", null)
      .neq("verification", "suspended")
      .maybeSingle();
    if (error) {
      setPage({ status: "unavailable", reason: "The public Page service could not be reached. No creator profile has been inferred or fabricated." });
      return;
    }
    if (!data) {
      setPage({ status: "not_found" });
      return;
    }
    setPage({ status: "connected", data: data as PublicPage });
  }, [slug]);

  useEffect(() => { void loadPage(); }, [loadPage]);

  useEffect(() => {
    let active = true;
    const loadPublishedContent = async () => {
      if (page.status !== "connected") {
        setPublishedContent([]);
        setContentState("loading");
        return;
      }
      setContentState("loading");
      const { data, error } = await db
        .from("public_content_catalog")
        .select("id,title,description,type,poster_url,duration,release_date")
        .eq("creator_page_id", page.data.id)
        .order("created_at", { ascending: false })
        .limit(24);
      if (!active) return;
      if (error) {
        setPublishedContent([]);
        setContentState("unavailable");
        return;
      }
      setPublishedContent((data ?? []) as PublicContent[]);
      setContentState("ready");
    };
    void loadPublishedContent();
    return () => { active = false; };
  }, [page]);

  useEffect(() => {
    let active = true;
    const loadStorefront = async () => {
      if (page.status !== "connected") {
        setStorefront(null);
        setStorefrontUnavailable(false);
        return;
      }
      const { data, error } = await db.from("page_storefronts")
        .select("legal_seller_name,contact_email,return_policy,terms_of_sale")
        .eq("page_id", page.data.id).eq("is_published", true).maybeSingle();
      if (!active) return;
      if (error) {
        setStorefront(null);
        setStorefrontUnavailable(true);
        return;
      }
      setStorefront(data as PublicStorefront | null);
      setStorefrontUnavailable(false);
    };
    void loadStorefront();
    return () => { active = false; };
  }, [page]);

  useEffect(() => {
    let active = true;
    const loadFollowState = async () => {
      if (page.status !== "connected") return;
      if (authLoading) { setFollowState("checking"); return; }
      if (!user?.id) { setFollowState("signed_out"); return; }
      const { data, error } = await db
        .from("follows")
        .select("id")
        .eq("page_id", page.data.id)
        .eq("follower_user_id", user.id)
        .maybeSingle();
      if (!active) return;
      setFollowState(error ? "unavailable" : data ? "following" : "not_following");
      if (error) setFollowMessage("Follow status could not be verified. Please retry.");
      else setFollowMessage("");
    };
    void loadFollowState();
    return () => { active = false; };
  }, [page, user?.id, authLoading, followRevision]);

  const retryFollowState = () => {
    setFollowState("checking");
    setFollowRevision((value) => value + 1);
  };

  const toggleFollow = async () => {
    if (page.status !== "connected" || !user?.id || followBusy) return;
    setFollowBusy(true);
    setFollowMessage("");
    try {
      if (followState === "following") {
        const { error } = await db.from("follows").delete()
          .eq("page_id", page.data.id)
          .eq("follower_user_id", user.id);
        if (error) throw error;
        setFollowState("not_following");
      } else if (followState === "not_following") {
        const { error } = await db.from("follows").insert({
          page_id: page.data.id,
          follower_user_id: user.id,
        });
        if (error) throw error;
        setFollowState("following");
      }
    } catch {
      setFollowMessage("Your follow change could not be saved. Your current follow state has not been changed on screen.");
      setFollowState("unavailable");
    } finally {
      setFollowBusy(false);
    }
  };

  const pageData = page.status === "connected" ? page.data : null;
  const verificationLabel = pageData?.verification === "verified"
    ? "Verified Page"
    : pageData?.verification === "pending"
      ? "Verification pending"
      : pageData?.verification === "suspended"
        ? "Page suspended"
        : "Unverified Page";

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <a href="/" className="text-lg font-bold tracking-tight">DeGame</a>
          <Button asChild variant="outline"><a href={"/auth?next=" + encodeURIComponent("/creator/" + slug)}>Sign in</a></Button>
        </div>
      </header>
      <section aria-labelledby="storefront-title" className="mx-auto max-w-6xl px-5 py-12 sm:py-20">
        <div className="overflow-hidden rounded-3xl border bg-card">
          {pageData?.cover_url
            ? <img src={pageData.cover_url} alt="" className="h-36 w-full object-cover sm:h-52" />
            : <div className="h-36 bg-gradient-to-r from-muted via-muted/60 to-primary/10 sm:h-52" aria-hidden="true" />}
          <div className="px-6 pb-8 sm:px-10">
            <div className="-mt-10 mb-5 grid h-20 w-20 place-items-center overflow-hidden rounded-2xl border-4 border-card bg-muted text-2xl font-semibold">
              {pageData?.logo_url ? <img src={pageData.logo_url} alt="" className="h-full w-full object-cover" /> : <span aria-hidden="true">{pageData?.display_name.slice(0, 1).toUpperCase() ?? "D"}</span>}
            </div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-primary">DeGame Page · {pageData?.page_type.replaceAll("_", " ") ?? "Creator storefront"}</p>
            <h1 id="storefront-title" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{pageData?.display_name ?? "Creator storefront"}</h1>
            <p className="mt-2 text-sm text-muted-foreground">@{slug}{pageData ? " · " + verificationLabel : ""}</p>
            {pageData?.description && <p className="mt-5 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{pageData.description}</p>}

            {page.status === "loading" && <div role="status" className="mt-8 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">Loading the canonical Page…</div>}
            {page.status === "not_found" && <div role="status" className="mt-8 rounded-2xl border border-dashed p-6"><h2 className="font-semibold">Page not found</h2><p className="mt-2 text-sm text-muted-foreground">This public Page does not exist, is not visible, or has been archived.</p></div>}
            {page.status === "unavailable" && <div role="alert" className="mt-8 rounded-2xl border border-destructive/30 p-6"><h2 className="font-semibold">Page temporarily unavailable</h2><p className="mt-2 text-sm text-muted-foreground">{page.reason}</p><Button className="mt-4" variant="outline" onClick={() => void loadPage()}>Retry</Button></div>}

            {pageData && <div className="mt-8 flex flex-wrap items-center gap-3">
              {followState === "signed_out"
                ? <Button asChild><a href={"/auth?next=" + encodeURIComponent("/creator/" + slug)}>Sign in to follow</a></Button>
                : <Button onClick={() => followState === "unavailable" ? retryFollowState() : void toggleFollow()} disabled={followBusy || followState === "checking"} variant={followState === "following" ? "outline" : "default"}>
                    {followBusy ? "Saving…" : followState === "following" ? "Following · Unfollow" : followState === "checking" ? "Checking…" : followState === "unavailable" ? "Retry follow status" : "Follow Page"}
                  </Button>}
              {followMessage && <p role="status" className="text-sm text-muted-foreground">{followMessage}</p>}
            </div>}

            {pageData && <div className="mt-8 grid gap-4 sm:grid-cols-2" aria-label="Page sections">
              <section className="rounded-xl border p-4"><h2 className="font-medium">About</h2><p className="mt-1 text-sm text-muted-foreground">{pageData.description || "This Page has not added a description yet."}</p></section>
              {storefront && <section className="rounded-xl border p-4 sm:col-span-2" aria-label="Verified seller disclosures">
                <h2 className="font-medium">Verified seller</h2>
                <p className="mt-2 text-sm font-semibold">{storefront.legal_seller_name}</p>
                {storefront.contact_email && <p className="mt-1 text-sm"><a className="underline" href={"mailto:" + storefront.contact_email}>{storefront.contact_email}</a></p>}
                {storefront.return_policy && <div className="mt-4"><h3 className="text-sm font-medium">Returns and cancellations</h3><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{storefront.return_policy}</p></div>}
                {storefront.terms_of_sale && <div className="mt-4"><h3 className="text-sm font-medium">Terms of sale</h3><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{storefront.terms_of_sale}</p></div>}
              </section>}
              {storefrontUnavailable && <p role="alert" className="text-sm text-muted-foreground">Seller disclosures are temporarily unavailable.</p>}
              <section className="rounded-xl border p-4 sm:col-span-2"><h2 className="font-medium">Published content</h2>
                {contentState === "loading" ? <p role="status" className="mt-2 text-sm text-muted-foreground">Loading published titles…</p>
                  : contentState === "unavailable" ? <p role="alert" className="mt-2 text-sm text-muted-foreground">Published titles could not be loaded. Page identity and follow state remain available.</p>
                  : publishedContent.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No published titles are available on this Page yet.</p>
                  : <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{publishedContent.map((item) => <a key={item.id} href={"/content/" + encodeURIComponent(item.id)} className="group overflow-hidden rounded-xl border transition-colors hover:border-primary/50">
                    {item.poster_url ? <img src={item.poster_url} alt="" loading="lazy" className="aspect-video w-full object-cover" /> : <div className="aspect-video bg-muted" aria-hidden="true" />}
                    <div className="p-3"><p className="font-medium group-hover:text-primary">{item.title}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{item.type?.replaceAll("_", " ") ?? "Published content"}{item.duration ? " · " + item.duration + " min" : ""}</p>{item.description && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>}</div>
                  </a>)}</div>}
              </section>
              <section className="rounded-xl border p-4"><h2 className="font-medium">Community</h2><p className="mt-1 text-sm text-muted-foreground">Follow this Page to keep it in your DeGame audience list.</p></section>
            </div>}
          </div>
        </div>
      </section>
    </main>
  );
}
