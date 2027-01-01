import type { ComponentType } from 'react';
import { Link, useLocation } from "@/lib/routing/router-compat";
import { cn } from '@/lib/utils';
import { ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useBranding } from '@/components/branding/BrandingProvider';
import { useRuntimeConfig } from '@/contexts/RuntimeConfigContext';
import { Button } from '@/components/ui/button';

import { getVisibleAdminNavigationSections, ADMIN_NAVIGATION_SECTIONS, isAdminNavigationItemActive, type AdminNavigationItem } from "@/lib/admin/adminRouteRegistry";

interface AdminSidebarProps {
  onNavigate?: () => void;
}

export function AdminSidebar({ onNavigate }: AdminSidebarProps) {
  const location = useLocation();
  const { signOut, user } = useAuth();
  const { platformName, markUrl } = useBranding();
  const { config } = useRuntimeConfig();
  const enabledFeatureKeys = new Set(config?.features.filter((feature) => feature.enabled).map((feature) => feature.key) ?? []);
  const visibleNavigationSections = getVisibleAdminNavigationSections(enabledFeatureKeys);

  const isActive = (href: string) => isAdminNavigationItemActive(location.pathname, href);

  const handleSignOut = () => {
    void signOut().catch((error: unknown) => {
      console.error('Admin sign-out failed', error);
    });
  };

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 bg-sidebar border-r border-sidebar-border flex flex-col">
      <div className="flex h-16 items-center gap-3 px-4 border-b border-sidebar-border">
        <img src={markUrl} alt={platformName + " mark"} className="h-8 w-8 shrink-0 object-contain" />
        <div className="flex flex-col">
          <span className="font-display font-semibold text-sidebar-foreground">{platformName}</span>
          <span className="text-xs text-muted-foreground">Admin</span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5" aria-label="Admin navigation">
        {visibleNavigationSections.map((section) => (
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

function NavLink({ item, active, onNavigate }: { item: AdminNavigationItem; active: boolean; onNavigate?: () => void }) {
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
