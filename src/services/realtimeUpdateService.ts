import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Central, user-scoped Realtime invalidation. No row payload is copied into the cache. */
export function startRealtimeUpdateService(queryClient: QueryClient, userId: string | null, isAdmin: boolean) {
  const channel = supabase.channel(`degame-updates:${userId ?? "anonymous"}:${isAdmin ? "admin" : "user"}`);
  const invalidate = (...keys: readonly unknown[][]) => {
    for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
  };
  const userTables = [
    { table: "profiles", keys: [["profile"], ["user-profile"], ["session"]] },
    { table: "notifications", keys: [["notifications"], ["notification"], ["inbox"]] },
    { table: "messages", keys: [["messages"], ["inbox"], ["conversations"]] },
    { table: "conversation_messages", keys: [["messages"], ["inbox"], ["conversations"]] },
  ];
  if (userId) {
    for (const item of userTables) {
      channel.on("postgres_changes", { event: "*", schema: "public", table: item.table, filter: `user_id=eq.${userId}` }, () => invalidate(...item.keys));
    }
    channel.on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, () => invalidate(["profile"], ["user-profile"], ["session"]));
  }
  if (isAdmin) {
    const adminTables = [
      { table: "platform_settings", keys: [["platform-settings"], ["admin-config"], ["feature-flags"]] },
      { table: "feature_flags", keys: [["feature-flags"], ["admin-config"]] },
      { table: "provider_registry", keys: [["providers"], ["provider-registry"], ["admin-config"]] },
      { table: "providers", keys: [["providers"], ["provider-registry"]] },
    ];
    for (const item of adminTables) channel.on("postgres_changes", { event: "*", schema: "public", table: item.table }, () => invalidate(...item.keys));
  }
  const liveTables = ["live_sessions", "screenings", "events"];
  for (const table of liveTables) {
    channel.on("postgres_changes", { event: "*", schema: "public", table }, () => invalidate(["live"], ["live-events"], ["events"], ["screenings"], ["discover"]));
  }
  channel.subscribe();
  return () => { void supabase.removeChannel(channel); };
}
