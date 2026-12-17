import { ArrowRight, Clapperboard, Radio, CalendarDays, Building2, Compass, Ticket, UserRound, Sparkles } from "lucide-react";
import { Link } from "@/lib/routing/router-compat";
import { useAuth } from "@/hooks/useAuth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useBranding } from "@/components/branding/BrandingProvider";
import { Button } from "@/components/ui/button";

const paths = [
  { title: "Watch", description: "Discover films, premieres and live experiences. Follow creators and keep your tickets together.", detail: "Viewer", icon: Compass, href: "/cinema", action: "Explore cinema" },
  { title: "Make films", description: "Develop films and series, submit projects and build your creative catalogue.", detail: "Filmmaker", icon: Clapperboard, href: "/creator/onboarding?path=filmmaker", action: "Start creating" },
  { title: "Broadcast live", description: "Prepare a channel, plan a live session and work toward your first broadcast.", detail: "Broadcaster", icon: Radio, href: "/creator/onboarding?path=broadcaster", action: "Set up broadcasting" },
  { title: "Host events", description: "Bring audiences together around premieres, screenings and live events.", detail: "Event organizer", icon: CalendarDays, href: "/creator/onboarding?path=events", action: "Start organizing" },
  { title: "Build an organization", description: "Establish a production company or media organization and grow with a team.", detail: "Organization owner", icon: Building2, href: "/creator/onboarding?path=organization", action: "Set up an organization" },
];

export default function Start() {
  const { platformName } = useBranding();
  usePageTitle("Your " + platformName);
  const { user } = useAuth();
  const firstName = String(user?.user_metadata?.full_name ?? "").trim().split(/\s+/)[0];
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60">
        <div className="container mx-auto flex items-center justify-between px-5 py-5">
          <Link to="/" className="text-xl font-bold tracking-tight">{platformName}</Link>
          <Button asChild variant="ghost" size="sm"><Link to="/dashboard">My account <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
        </div>
      </header>
      <div className="container mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-primary"><Sparkles className="h-4 w-4" /> One identity. Every possibility.</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{firstName ? `Welcome to ${platformName}, ${firstName}.` : `Welcome to ${platformName}.`}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">Start by watching. Whenever you're ready, grow into creating, broadcasting, filmmaking, organizing events or running an organization. You keep the same account throughout.</p>
        </div>
        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Choose how to use DeGame">
          {paths.map(({ title, description, detail, icon: Icon, href, action }) => (
            <article key={title} className="flex min-h-[230px] flex-col rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{detail}</span>
                <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{description}</p>
              <Button asChild className="mt-6 w-full" variant={title === "Watch" ? "default" : "outline"}>
                <Link to={href}>{action}<ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </article>
          ))}
        </section>
        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border/70 bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3"><UserRound className="mt-1 h-5 w-5 text-muted-foreground" /><div><p className="font-medium">Just here to enjoy DeGame?</p><p className="text-sm text-muted-foreground">That's a complete way to belong. No creator application is needed to watch, explore or manage your tickets.</p></div></div>
          <Button asChild variant="ghost"><Link to="/dashboard"><Ticket className="mr-2 h-4 w-4" /> My tickets and account</Link></Button>
        </div>
      </div>
    </main>
  );
}
