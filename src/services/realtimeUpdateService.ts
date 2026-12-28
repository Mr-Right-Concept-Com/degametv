import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Bidirectional, payload-free cache invalidation for creator, commerce and admin workflows. */
export function startRealtimeUpdateService(queryClient: QueryClient, userId: string | null, isAdmin: boolean) {
  const channel = supabase.channel(`degame-updates:${userId ?? "anonymous"}:${isAdmin ? "admin" : "user"}`);
  const invalidate = (...keys: ReadonlyArray<unknown>[]) => {
    for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
  };
  const bind = (table: string, keys: ReadonlyArray<unknown>[], filter?: string) => {
    channel.on("postgres_changes", { event: "*", schema: "public", table, ...(filter ? { filter } : {}) }, () => invalidate(...keys));
  };
  const sharedKeys: ReadonlyArray<unknown>[] = [["creator"], ["creator-management"], ["creator-applications"], ["filmmaker-applications"], ["studio-applications"], ["content"], ["submissions"], ["live"], ["live-events"], ["events"], ["screenings"], ["tickets"], ["wallet"], ["payouts"], ["admin"], ["admin-dashboard"], ["analytics"], ["discover"]];
  if (userId) {
    for (const table of ["profiles", "studio_accounts", "notifications", "messages", "conversation_messages", "creator_onboarding_drafts", "creator_applications", "pages", "wallet_transactions", "wallets", "payout_requests", "payouts", "screening_tickets", "tickets", "live_sessions", "filmmaker_submissions", "content", "posts"]) {
      bind(table, [...sharedKeys, ["profile"], ["user-profile"], ["session"], ["notifications"], ["inbox"]], table === "profiles" ? `id=eq.${userId}` : table === "studio_accounts" ? `user_id=eq.${userId}` : undefined);
    }
  }
  // Admin listeners receive creator activity and commerce changes immediately.
  if (isAdmin) {
    for (const table of ["creator_onboarding_drafts", "creator_applications", "studio_accounts", "pages", "filmmaker_submissions", "content", "posts", "live_sessions", "screenings", "screening_tickets", "tickets", "payout_requests", "payouts", "wallet_transactions", "profiles", "user_roles"]) bind(table, sharedKeys);
  }
  // Everyone's UI responds to moderation, role, live-state and platform changes.
  for (const table of ["platform_settings", "feature_flags", "provider_registry", "providers", "user_roles", "content_moderation", "moderation_actions", "live_sessions", "screenings", "events", "pages", "creator_applications"]) bind(table, [...sharedKeys, ["platform-settings"], ["admin-config"], ["feature-flags"], ["providers"], ["profile"], ["user-profile"]]);
  channel.subscribe();
  return () => { void supabase.removeChannel(channel); };
}

/** Invoke the same cache keys used by the realtime update channel after audited admin RPCs. */
export function invalidateCreatorAdminQueries(queryClient: QueryClient) {
  const keys: ReadonlyArray<unknown>[] = [
    ["creator"], ["creator-management"], ["creator-applications"],
    ["filmmaker-applications"], ["studio-applications"], ["content"],
    ["submissions"], ["live"], ["live-events"], ["admin"],
    ["admin-dashboard"], ["analytics"], ["discover"],
  ];
  for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
}
