import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { deferredCreatorPlatformService, type CanonicalPageOrganization, type ServiceResult } from "@/domains/creator-platform/contracts";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/creator/$slug")({ component: CreatorStorefrontRoute });

function CreatorStorefrontRoute() {
  const { slug } = Route.useParams();
  const [binding, setBinding] = useState<ServiceResult<CanonicalPageOrganization>>({
    status: "pending",
    reason: "The canonical public Page binding is awaiting migration 20261220010000_canonical_pages_and_follow_graph.sql and its certified read adapter.",
  });

  useEffect(() => {
    let active = true;
    void deferredCreatorPlatformService.getPublicPage(slug).then((result) => {
      if (active) setBinding(result);
    }).catch(() => {
      if (active) setBinding({ status: "unavailable", reason: "The public Page service could not be reached. No creator profile has been inferred or fabricated." });
    });
    return () => { active = false; };
  }, [slug]);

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
          <div className="h-36 bg-gradient-to-r from-muted via-muted/60 to-primary/10 sm:h-52" aria-hidden="true" />
          <div className="px-6 pb-8 sm:px-10">
            <div className="-mt-10 mb-5 grid h-20 w-20 place-items-center rounded-2xl border-4 border-card bg-muted text-2xl font-semibold" aria-hidden="true">D</div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-primary">Creator storefront</p>
            <h1 id="storefront-title" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Creator page</h1>
            <p className="mt-2 text-sm text-muted-foreground">Requested public handle: <span className="font-medium text-foreground">@{slug}</span></p>
            <div role="status" aria-live="polite" className="mt-8 rounded-2xl border border-dashed p-6 sm:p-8">
              <h2 className="text-lg font-semibold">{binding.status === "connected" ? binding.data.displayName : "This storefront is awaiting its canonical Page connection"}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{binding.status === "connected" ? "The canonical Page identity is connected. Public content and follow capabilities will appear as their certified services become available." : "The public Creator Storefront shell is ready, but no Page record is being displayed. Live Page binding awaits migration 20261220010000_canonical_pages_and_follow_graph.sql and a deployed, certified read adapter. This page does not create or guess creator, Page, follower or content records."}</p>
              {binding.status !== "connected" && <p className="mt-3 text-xs text-muted-foreground">Binding status: {binding.status} · {binding.reason}</p>}
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-3" aria-label="Storefront sections pending Page binding">
              {["About", "Published content", "Community"].map((label) => <section key={label} className="rounded-xl border p-4"><h3 className="font-medium">{label}</h3><p className="mt-1 text-sm text-muted-foreground">Available when the canonical Page service is connected.</p></section>)}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}