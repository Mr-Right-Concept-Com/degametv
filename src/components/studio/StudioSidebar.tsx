import { Link, useLocation } from "@/lib/routing/router-compat";
import { Film, LayoutDashboard, DollarSign, ExternalLink, BarChart3, Megaphone, Users, PlusCircle, CalendarDays, UserRound, Radio, Building2, CreditCard, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBranding } from "@/components/branding/BrandingProvider";

const navGroups = [
  { label: "Workspace", items: [
    { label: "Dashboard", href: "/studio", icon: LayoutDashboard },
    { label: "Creator Profile", href: "/studio/profile", icon: UserRound },
    { label: "Organization Page", href: "/studio/page", icon: Building2 },
  ]},
  { label: "Content", items: [
    { label: "Create", href: "/studio/create", icon: PlusCircle },
    { label: "My Catalogue", href: "/studio/movies", icon: Film },
    { label: "Events & Screenings", href: "/studio/screenings", icon: CalendarDays },
  ]},
  { label: "Live", items: [
    { label: "Live Control Room", href: "/studio/live/manage", icon: Radio },
    { label: "Live Destinations", href: "/studio/live/destinations", icon: Share2 },
    { label: "Destination Setup", href: "/studio/live/targets", icon: Radio },
  ]},
  { label: "Growth & Finance", items: [
    { label: "Team & Promotion", href: "/studio/team", icon: Users },
    { label: "Fan Blast", href: "/studio/fan-blast", icon: Megaphone },
    { label: "Analytics", href: "/studio/analytics", icon: BarChart3 },
    { label: "Wallet & Earnings", href: "/studio/earnings", icon: DollarSign },
    { label: "Membership & Plans", href: "/studio/membership", icon: CreditCard },
  ]},
];

interface StudioSidebarProps { onNavigate?: () => void; }

export function StudioSidebar({ onNavigate }: StudioSidebarProps) {
  const { pathname } = useLocation();
  const branding = useBranding();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex h-dvh min-h-0 w-64 flex-col overflow-hidden border-r border-border bg-card">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
        <Link to="/" aria-label={`${branding.platformName || "Platform"} home`}><img src={branding.logoUrl || branding.faviconUrl || "/brand/platform-icon.svg"} alt={branding.platformName || "Platform"} className="h-auto w-[172px] max-w-full object-contain" /></Link>
      </div>
      <nav aria-label="Creator Studio navigation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-gutter:stable] [touch-action:pan-y]">
        {navGroups.map(group => (
          <section key={group.label} className="mb-5">
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{group.label}</h2>
            <div className="space-y-1">
              {group.items.map(item => {
                const isActive = item.href === "/studio"
                  ? pathname === item.href || pathname === "/studio/"
                  : pathname === item.href || pathname.startsWith(item.href + "/") || (item.href === "/studio/create" && ["/studio/submit", "/studio/live"].includes(pathname));
                return <Link key={item.href} to={item.href} onClick={onNavigate} aria-current={isActive ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors", isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}><item.icon className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 truncate">{item.label}</span></Link>;
              })}
            </div>
          </section>
        ))}
      </nav>
      <div className="shrink-0 border-t border-border px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <Link to="/" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"><ExternalLink className="h-3.5 w-3.5" />Back to Site</Link>
      </div>
    </aside>
  );
}
