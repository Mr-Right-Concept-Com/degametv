import { CalendarDays, Compass, House, Ticket, UserRound } from "lucide-react";
import { Link, useLocation } from "@/lib/routing/router-compat";
import { useAuth } from "@/hooks/useAuth";

const items = [
  { label: "Home", href: "/", icon: House, match: (path: string) => path === "/" },
  { label: "Discover", href: "/cinema", icon: Compass, match: (path: string) => path === "/cinema" || path.startsWith("/movie/") || path.startsWith("/content/") || path.startsWith("/live/watch/") },
  { label: "Schedule", href: "/cinema?view=schedule", icon: CalendarDays, match: (path: string, search: string) => path === "/cinema" && new URLSearchParams(search).get("view") === "schedule" },
  { label: "Tickets", href: "/dashboard?tab=tickets", icon: Ticket, match: (path: string, search: string) => (path === "/dashboard" && new URLSearchParams(search).get("tab") === "tickets") || path.startsWith("/buy/") },
  { label: "You", href: "/dashboard", icon: UserRound, match: (path: string) => path === "/dashboard" || path.startsWith("/support") },
];

export function MobileViewerNav() {
  const location = useLocation();
  const { user } = useAuth();

  return (
    <nav aria-label="Primary mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#101113]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,.28)] backdrop-blur-xl md:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {items.map(({ label, href, icon: Icon, match }) => {
          const active = match(location.pathname, location.search);
          const destination = label === "You" && !user ? "/auth" : href;
          return (
            <Link
              key={label}
              to={destination}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors ${active ? "text-primary" : "text-white/55 hover:text-white"}`}
            >
              <Icon aria-hidden="true" className={`h-5 w-5 ${active ? "drop-shadow-[0_0_8px_hsl(var(--primary)/.45)]" : ""}`} />
              <span>{label}</span>
              {active && <span className="h-0.5 w-5 rounded-full bg-primary" aria-hidden="true" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
