import type { ComponentType } from 'react';
import { Link, useLocation } from "@/lib/routing/router-compat";
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Users, Film, Tag, TrendingUp, CreditCard, Building2,
  Palette, Upload, ExternalLink, LogOut, Ticket, LifeBuoy, BookOpen, ShieldCheck
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useBranding } from '@/components/branding/BrandingProvider';
import { Button } from '@/components/ui/button';

interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  external?: boolean;
}

const sections: { title: string; items: NavItem[] }[] = [
  { title: 'Overview', items: [{ label: 'Dashboard', href: '/admin', icon: LayoutDashboard }, { label: 'Analytics', href: '/admin/analytics', icon: TrendingUp }] },
  { title: 'Live & Content', items: [
    { label: 'Live Management', href: '/admin/live', icon: Film },
    { label: 'OTT & Content', href: '/admin/ott', icon: Film },
    { label: 'Screenings', href: '/admin/screenings', icon: Film },
    { label: 'Ticketing', href: '/admin/ticketing', icon: Ticket },
    { label: 'Tickets', href: '/admin/tickets', icon: Ticket },
    { label: 'Promo Codes', href: '/admin/promo-codes', icon: Tag },
    { label: 'Gifts', href: '/admin/gifts', icon: Tag },
  ] },
  { title: 'Creators & People', items: [
    { label: 'Creator Management', href: '/admin/creators', icon: Users },
    { label: 'Users', href: '/admin/users', icon: Users },
    { label: 'Filmmaker Applications', href: '/admin/filmmaker-applications', icon: Upload },
    { label: 'Studio Applications', href: '/admin/studio-applications', icon: Building2 },
    { label: 'Film Submissions', href: '/admin/filmmaker', icon: Film },
  ] },
  { title: 'Commerce & Revenue', items: [
    { label: 'Marketplace Management', href: '/admin/marketplace', icon: Building2 },
    { label: 'Monetization', href: '/admin/monetization', icon: TrendingUp },
    { label: 'Sales Dashboard', href: '/admin/sales', icon: TrendingUp },
    { label: 'Payouts & Tiers', href: '/admin/payouts', icon: CreditCard },
  ] },
  { title: 'Platform', items: [
    { label: 'Developer Platform', href: '/admin/developer', icon: ShieldCheck },
    { label: 'XR Management', href: '/admin/xr', icon: Palette },
    { label: 'Provider Control Plane', href: '/admin/providers', icon: CreditCard },
  ] },
  { title: 'Customer Support', items: [
    { label: 'Support Inbox', href: '/support/agent', icon: LifeBuoy },
    { label: 'Knowledgebase & Agents', href: '/admin/support/knowledgebase', icon: BookOpen },
  ] },
  { title: 'Settings', items: [
    { label: 'Branding', href: '/admin/settings/branding', icon: Palette },
    { label: 'Brand Profiles', href: '/admin/settings/brand-profiles', icon: Palette },
    { label: 'Verification Environment', href: '/admin/settings/verification', icon: ShieldCheck },
  ] },
  { title: 'Links', items: [
    { label: 'Filmmaker Portal', href: '/filmmaker', icon: Film, external: true },
    { label: 'View Site', href: '/', icon: ExternalLink, external: true },
  ] },
];

interface AdminSidebarProps {
  onNavigate?: () => void;
}

export function AdminSidebar({ onNavigate }: AdminSidebarProps) {
  const location = useLocation();
  const { signOut, user } = useAuth();
  const { platformName } = useBranding();

  const isActive = (href: string) => {
    if (href === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(href);
  };

  const handleSignOut = () => {
    void signOut().catch((error: unknown) => {
      console.error('Admin sign-out failed', error);
    });
  };

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 bg-sidebar border-r border-sidebar-border flex flex-col">
      <div className="flex h-16 items-center gap-3 px-4 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
          <span className="text-sm font-bold text-white">D</span>
        </div>
        <div className="flex flex-col">
          <span className="font-display font-semibold text-sidebar-foreground">{platformName}</span>
          <span className="text-xs text-muted-foreground">Admin</span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5" aria-label="Admin navigation">
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {section.title}
            </p>
            {section.items.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onNavigate} />
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-sidebar-accent/50">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
            <span className="text-sm font-medium text-primary">
              {user?.email?.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">
              {user?.email || 'User'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            onClick={handleSignOut}
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </aside>
  );
}

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;

  if (item.external) {
    return (
      <Link
        to={item.href}
        onClick={onNavigate}
        className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all"
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="flex-1">{item.label}</span>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </Link>
    );
  }

  return (
    <Link
      to={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all",
        active
          ? "bg-sidebar-accent text-sidebar-foreground"
          : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="flex-1">{item.label}</span>
    </Link>
  );
}
