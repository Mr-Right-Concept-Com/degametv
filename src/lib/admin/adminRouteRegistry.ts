import type { ComponentType } from "react";
import {
  BookOpen,
  Building2,
  CreditCard,
  ExternalLink,
  Film,
  LayoutDashboard,
  LifeBuoy,
  Palette,
  ShieldCheck,
  Tag,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";

export type AdminFeatureKey =
  | "admin.dashboard"
  | "admin.analytics"
  | "admin.live"
  | "admin.content_management"
  | "admin.marketing"
  | "admin.finance"
  | "admin.verification"
  | "admin.user_management"
  | "admin.developer"
  | "admin.marketplace"
  | "admin.providers"
  | "admin.branding"
  | "admin.xr";

export type AdminRouteGuard = "admin" | "inherited_admin" | "godmode" | "authenticated" | "public_redirect";
export type AdminNavigationItem = {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  external?: boolean;
  featureKey?: AdminFeatureKey | null;
};

type NavigationMetadata = AdminNavigationItem & { section: string };
export interface AdminRouteDefinition {
  id: string;
  path: string;
  routeFile: string;
  owner: string;
  guard: AdminRouteGuard;
  featureKey: AdminFeatureKey | null;
  permissionCheck?: "active_support_agent";
  lifecycle?: "active" | "legacy_alias" | "redirect";
  aliasOf?: string;
  navigation?: NavigationMetadata;
}

/** Canonical route, owner and permission inventory for the Admin control plane. */
export const ADMIN_ROUTE_REGISTRY: readonly AdminRouteDefinition[] = [
  { id: "admin-root", path: "/admin", routeFile: "src/routes/admin/route.tsx", owner: "Admin Shell", guard: "admin", featureKey: null },
  { id: "dashboard", path: "/admin/", routeFile: "src/routes/admin/index.tsx", owner: "Platform Operations", guard: "inherited_admin", featureKey: "admin.dashboard", navigation: { section: "Overview", label: "Dashboard", href: "/admin", icon: LayoutDashboard } },
  { id: "analytics", path: "/admin/analytics", routeFile: "src/routes/admin/analytics.tsx", owner: "Platform Analytics", guard: "inherited_admin", featureKey: "admin.analytics", navigation: { section: "Overview", label: "Analytics", href: "/admin/analytics", icon: TrendingUp } },
  { id: "live", path: "/admin/live", routeFile: "src/routes/admin/live.tsx", owner: "Live Operations", guard: "inherited_admin", featureKey: "admin.live", navigation: { section: "Live & Content", label: "Live Management", href: "/admin/live", icon: Film } },
  { id: "ott", path: "/admin/ott", routeFile: "src/routes/admin/ott.tsx", owner: "Content Operations", guard: "inherited_admin", featureKey: "admin.content_management", navigation: { section: "Live & Content", label: "OTT & Content", href: "/admin/ott", icon: Film } },
  { id: "screenings", path: "/admin/screenings", routeFile: "src/routes/admin/screenings.tsx", owner: "Content Operations", guard: "inherited_admin", featureKey: "admin.content_management", navigation: { section: "Live & Content", label: "Screenings", href: "/admin/screenings", icon: Film } },
  { id: "ticketing", path: "/admin/ticketing", routeFile: "src/routes/admin/ticketing.tsx", owner: "Commerce Operations", guard: "inherited_admin", featureKey: "admin.content_management", navigation: { section: "Live & Content", label: "Ticketing", href: "/admin/ticketing", icon: Ticket } },
  { id: "tickets", path: "/admin/tickets", routeFile: "src/routes/admin/tickets.tsx", owner: "Commerce Operations", guard: "inherited_admin", featureKey: "admin.content_management", navigation: { section: "Live & Content", label: "Tickets", href: "/admin/tickets", icon: Ticket } },
  { id: "promo-codes", path: "/admin/promo-codes", routeFile: "src/routes/admin/promo-codes.tsx", owner: "Marketing Operations", guard: "inherited_admin", featureKey: "admin.marketing", navigation: { section: "Commerce & Revenue", label: "Promo Codes", href: "/admin/promo-codes", icon: Tag } },
  { id: "gifts", path: "/admin/gifts", routeFile: "src/routes/admin/gifts.tsx", owner: "Commerce Operations", guard: "inherited_admin", featureKey: "admin.finance", navigation: { section: "Commerce & Revenue", label: "Gifts", href: "/admin/gifts", icon: Tag } },
  { id: "creators", path: "/admin/creators", routeFile: "src/routes/admin/creators.tsx", owner: "Creator Operations", guard: "inherited_admin", featureKey: "admin.verification", navigation: { section: "Creators & People", label: "Creator Management", href: "/admin/creators", icon: Users } },
  { id: "users", path: "/admin/users", routeFile: "src/routes/admin/users.tsx", owner: "Identity Operations", guard: "inherited_admin", featureKey: "admin.user_management", navigation: { section: "Creators & People", label: "Users", href: "/admin/users", icon: Users } },
  { id: "marketplace", path: "/admin/marketplace", routeFile: "src/routes/admin/marketplace.tsx", owner: "Commerce Operations", guard: "inherited_admin", featureKey: "admin.marketplace", navigation: { section: "Commerce & Revenue", label: "Marketplace Management", href: "/admin/marketplace", icon: Building2 } },
  { id: "monetization", path: "/admin/monetization", routeFile: "src/routes/admin/monetization.tsx", owner: "Finance Operations", guard: "inherited_admin", featureKey: "admin.finance", navigation: { section: "Commerce & Revenue", label: "Monetization", href: "/admin/monetization", icon: TrendingUp } },
  { id: "sales", path: "/admin/sales", routeFile: "src/routes/admin/sales.tsx", owner: "Finance Operations", guard: "inherited_admin", featureKey: "admin.finance", navigation: { section: "Commerce & Revenue", label: "Sales Dashboard", href: "/admin/sales", icon: TrendingUp } },
  { id: "payouts", path: "/admin/payouts", routeFile: "src/routes/admin/payouts.tsx", owner: "Finance Operations", guard: "inherited_admin", featureKey: "admin.finance", navigation: { section: "Commerce & Revenue", label: "Payouts & Tiers", href: "/admin/payouts", icon: CreditCard } },
  { id: "developer", path: "/admin/developer", routeFile: "src/routes/admin/developer.tsx", owner: "Developer Platform", guard: "inherited_admin", featureKey: "admin.developer", navigation: { section: "Platform", label: "Developer Platform", href: "/admin/developer", icon: ShieldCheck } },
  { id: "xr", path: "/admin/xr", routeFile: "src/routes/admin/xr.tsx", owner: "Platform Operations", guard: "inherited_admin", featureKey: "admin.xr", navigation: { section: "Platform", label: "XR Management", href: "/admin/xr", icon: Palette } },
  { id: "providers", path: "/admin/providers", routeFile: "src/routes/admin/providers.tsx", owner: "Provider Operations", guard: "inherited_admin", featureKey: "admin.providers", navigation: { section: "Platform", label: "Provider Control Plane", href: "/admin/providers", icon: CreditCard } },
  { id: "support-agent", path: "/support/agent", routeFile: "src/routes/support/agent.tsx", owner: "Customer Support", guard: "authenticated", featureKey: null, permissionCheck: "active_support_agent", navigation: { section: "Customer Support", label: "Support Inbox", href: "/support/agent", icon: LifeBuoy } },
  { id: "support-knowledgebase", path: "/admin/support/knowledgebase", routeFile: "src/routes/admin/support/knowledgebase.tsx", owner: "Customer Support", guard: "inherited_admin", featureKey: null, navigation: { section: "Customer Support", label: "Knowledgebase & Agents", href: "/admin/support/knowledgebase", icon: BookOpen } },
  { id: "settings-branding", path: "/admin/settings/branding", routeFile: "src/routes/admin/settings/branding.tsx", owner: "Brand Operations", guard: "inherited_admin", featureKey: "admin.branding", lifecycle: "legacy_alias", aliasOf: "settings-brand-profiles" },
  { id: "settings-brand-profiles", path: "/admin/settings/brand-profiles", routeFile: "src/routes/admin/settings/brand-profiles.tsx", owner: "Brand Operations", guard: "inherited_admin", featureKey: "admin.branding", navigation: { section: "Settings", label: "Branding & Brand Profiles", href: "/admin/settings/brand-profiles", icon: Palette } },
  { id: "settings-verification", path: "/admin/settings/verification", routeFile: "src/routes/admin/settings/verification.tsx", owner: "Platform Operations", guard: "inherited_admin", featureKey: "admin.branding", navigation: { section: "Settings", label: "Verification Environment", href: "/admin/settings/verification", icon: ShieldCheck } },
  { id: "filmmaker-applications", path: "/admin/filmmaker-applications", routeFile: "src/routes/admin/filmmaker-applications.tsx", owner: "Creator Operations", guard: "inherited_admin", featureKey: "admin.verification" },
  { id: "legacy-filmmaker", path: "/admin/filmmaker", routeFile: "src/routes/admin/filmmaker.tsx", owner: "Creator Operations", guard: "inherited_admin", featureKey: "admin.verification", lifecycle: "legacy_alias", aliasOf: "creators" },
  { id: "godmode", path: "/admin/godmode", routeFile: "src/routes/admin/godmode.tsx", owner: "Platform Governance", guard: "godmode", featureKey: null },
  { id: "admin-settings-route", path: "/admin/settings", routeFile: "src/routes/admin/settings/route.tsx", owner: "Admin Shell", guard: "inherited_admin", featureKey: null },
  { id: "admin-settings-index", path: "/admin/settings/", routeFile: "src/routes/admin/settings/index.tsx", owner: "Platform Settings", guard: "inherited_admin", featureKey: null },
  { id: "admin-settings-email", path: "/admin/settings/email", routeFile: "src/routes/admin/settings/email.tsx", owner: "Provider Operations", guard: "inherited_admin", featureKey: "admin.providers" },
  { id: "admin-settings-payment-gateways", path: "/admin/settings/payment-gateways", routeFile: "src/routes/admin/settings/payment-gateways.tsx", owner: "Provider Operations", guard: "inherited_admin", featureKey: null },
  { id: "studio-applications", path: "/admin/studio-applications", routeFile: "src/routes/admin/studio-applications.tsx", owner: "Creator Operations", guard: "inherited_admin", featureKey: "admin.verification", navigation: { section: "Creators & People", label: "Studio Applications", href: "/admin/studio-applications", icon: Building2 } },
  { id: "admin-support-route", path: "/admin/support", routeFile: "src/routes/admin/support/route.tsx", owner: "Admin Shell", guard: "inherited_admin", featureKey: null },
  { id: "admin-support-index", path: "/admin/support/", routeFile: "src/routes/admin/support/index.tsx", owner: "Customer Support", guard: "inherited_admin", featureKey: null },
  { id: "creator-portal-redirect", path: "/filmmaker", routeFile: "src/routes/filmmaker.tsx", owner: "Creator Experience", guard: "public_redirect", featureKey: null },
] as const;

export const ADMIN_EXTERNAL_LINKS: readonly AdminNavigationItem[] = [
  { label: "Creator Portal", href: "/filmmaker", icon: Film, external: true },
  { label: "View Site", href: "/", icon: ExternalLink, external: true },
];

const sectionOrder = ["Overview", "Live & Content", "Creators & People", "Commerce & Revenue", "Platform", "Customer Support", "Settings"] as const;
export const ADMIN_NAVIGATION_SECTIONS: { title: string; items: AdminNavigationItem[] }[] = [
  ...sectionOrder.map((title) => ({
    title,
    items: ADMIN_ROUTE_REGISTRY.filter((route) => route.navigation?.section === title).map(({ navigation, featureKey }) => ({
      label: navigation!.label,
      href: navigation!.href,
      icon: navigation!.icon,
      external: navigation!.external,
      featureKey,
    })),
  })).filter((section) => section.items.length > 0),
  { title: "Links", items: [...ADMIN_EXTERNAL_LINKS] },
];

/** Hide feature-gated Admin destinations unless their live runtime flag is explicitly enabled. */
export function getVisibleAdminNavigationSections(enabledFeatureKeys: ReadonlySet<string>) {
  return ADMIN_NAVIGATION_SECTIONS
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.featureKey || enabledFeatureKeys.has(item.featureKey)),
    }))
    .filter((section) => section.items.length > 0);
}

/** Matches a navigation target without false-positive sibling prefixes or trailing-slash drift. */
export function isAdminNavigationItemActive(pathname: string, href: string): boolean {
  const normalize = (value: string) => value.replace(/\/+$/, "") || "/";
  const current = normalize(pathname);
  const target = normalize(href);

  if (target === "/" || target === "/admin") return current === target;
  return current === target || current.startsWith(`${target}/`);
}
