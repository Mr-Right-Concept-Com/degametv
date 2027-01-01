import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { hasPlatformAdminRole } from "../_shared/admin-studio-management.ts";
import {
  aggregatePlaybackAnalytics,
  getAnalyticsWindowStart,
  type AnalyticsRange,
  type PlaybackSessionRow,
  type ScreeningAnalyticsRow,
} from "../_shared/admin-analytics-overview.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const Body = z.object({ range: z.enum(["24h", "7d", "30d", "90d"]).default("7d") }).strict();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });

  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return json(401, { error: "Unauthorized." });
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json(503, { error: "Analytics service configuration is unavailable." });

  const caller = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } },
  });
  const { data: authData, error: authError } = await caller.auth.getUser();
  if (authError || !authData.user) return json(401, { error: "Unauthorized." });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: roles, error: roleError } = await admin.from("user_roles")
    .select("role").eq("user_id", authData.user.id).in("role", ["super_admin", "platform_admin"]).limit(2);
  if (roleError) return json(503, { error: "Administrator permissions could not be verified." });
  if (!hasPlatformAdminRole(roles ?? [])) return json(403, { error: "Platform administrator access required." });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json(400, { error: "Invalid analytics range." });
  const range: AnalyticsRange = parsed.data.range;
  const generatedAt = new Date();
  const generatedAtIso = generatedAt.toISOString();
  const windowStart = getAnalyticsWindowStart(range, generatedAt);

  const [accounts, paidScreeningTickets, livePasses, playbackResult, activeResult] = await Promise.all([
    admin.from("profiles").select("user_id", { count: "exact", head: true }).gte("created_at", windowStart),
    admin.from("screening_tickets").select("id", { count: "exact", head: true })
      .eq("payment_status", "completed").is("refunded_at", null).gte("created_at", windowStart),
    admin.from("tickets").select("id", { count: "exact", head: true })
      .in("ticket_type", ["live", "combo"]).gte("created_at", windowStart),
    admin.from("screening_playback_sessions")
      .select("screening_id,ticket_id,user_id,country_code,started_at,last_seen_at", { count: "exact" })
      .gte("started_at", windowStart).order("started_at", { ascending: false }).limit(1000),
    admin.from("screening_playback_sessions")
      .select("screening_id,ticket_id,user_id,country_code,started_at,last_seen_at", { count: "exact" })
      .is("revoked_at", null).gt("expires_at", generatedAtIso).limit(1000),
  ]);

  if (accounts.error || paidScreeningTickets.error || livePasses.error || playbackResult.error || activeResult.error) {
    return json(503, { error: "Analytics data could not be loaded." });
  }

  const windowSessions = (playbackResult.data ?? []) as PlaybackSessionRow[];
  const activeSessions = (activeResult.data ?? []) as PlaybackSessionRow[];
  const screeningIds = [...new Set([...windowSessions, ...activeSessions].map((session) => session.screening_id))];
  let screenings: ScreeningAnalyticsRow[] = [];
  if (screeningIds.length) {
    const { data, error } = await admin.from("screenings")
      .select("id,title,event_type,max_streams_per_ticket,max_concurrent_streams")
      .in("id", screeningIds.slice(0, 1000)).limit(1000);
    if (error) return json(503, { error: "Screening metadata could not be loaded." });
    screenings = (data ?? []) as ScreeningAnalyticsRow[];
  }

  const playback = aggregatePlaybackAnalytics(
    windowSessions,
    activeSessions,
    screenings,
    activeResult.count ?? activeSessions.length,
  );
  const sessionMinutes = windowSessions.map((session) => Math.max(0,
    (Date.parse(session.last_seen_at) - Date.parse(session.started_at)) / 60_000,
  )).filter(Number.isFinite);
  const meanSessionMinutes = sessionMinutes.length
    ? sessionMinutes.reduce((sum, value) => sum + value, 0) / sessionMinutes.length
    : null;
  const uniqueViewers = new Set(windowSessions.map((session) => session.user_id)).size;
  const truncated = playback.truncated
    || (playbackResult.count ?? windowSessions.length) > windowSessions.length
    || (activeResult.count ?? activeSessions.length) > activeSessions.length
    || screeningIds.length > screenings.length;

  return json(200, {
    range,
    generatedAt: generatedAtIso,
    windowStart,
    truncated,
    summary: {
      newAccounts: accounts.count ?? 0,
      paidScreeningTickets: paidScreeningTickets.count ?? 0,
      livePassesIssued: livePasses.count ?? 0,
      playbackStarts: playbackResult.count ?? windowSessions.length,
      uniqueViewers,
      activeSessions: activeResult.count ?? activeSessions.length,
      meanSessionMinutes,
    },
    contentPerformance: playback.contentPerformance,
    playbackIntegrity: playback.playbackIntegrity,
  });
});
