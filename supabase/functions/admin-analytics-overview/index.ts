import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { z } from "npm:zod@3.23.8";
import { aggregatePlaybackAnalytics, type PlaybackSessionRow, type ScreeningAnalyticsRow } from "../_shared/admin-analytics.ts";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const RangeSchema = z.enum(["24h", "7d", "30d", "90d"]);
const RequestSchema = z.object({ range: RangeSchema }).strict();
const SESSION_COLUMNS = "screening_id,ticket_id,user_id,country_code,started_at,last_seen_at,expires_at,revoked_at";
const PAGE_SIZE = 1_000;
const MAX_SESSION_ROWS = 50_000;
function json(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });
  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json(401, { error: "Authentication required." });
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return json(500, { error: "Analytics service configuration is incomplete." });
  const caller = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const accessToken = authorization.slice("Bearer ".length);
  const { data: { user }, error: authError } = await caller.auth.getUser(accessToken);
  if (authError || !user) return json(401, { error: "A valid authenticated session is required." });
  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: roles, error: roleError } = await admin.from("user_roles").select("role")
    .eq("user_id", user.id).in("role", ["super_admin", "platform_admin"]).limit(1);
  if (roleError) return json(503, { error: "Administrator permissions could not be verified." });
  if (!roles?.length) return json(403, { error: "Platform administrator access is required." });
  const body = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: "A supported analytics range is required." });
  const now = new Date();
  const nowIso = now.toISOString();
  const hoursByRange = { "24h": 24, "7d": 168, "30d": 720, "90d": 2160 };
  const windowStart = new Date(now.getTime() - hoursByRange[parsed.data.range] * 60 * 60 * 1_000).toISOString();
  try {
    const [accounts, paidTickets, livePasses] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", windowStart),
      admin.from("screening_tickets").select("id", { count: "exact", head: true }).eq("payment_status", "completed").gte("created_at", windowStart),
      admin.from("tickets").select("id", { count: "exact", head: true }).eq("ticket_type", "live").is("revoked_at", null).gte("created_at", windowStart),
    ]);
    if (accounts.error || paidTickets.error || livePasses.error) return json(503, { error: "Analytics summary could not be loaded." });
    const loadSessions = async (activeOnly: boolean) => {
      const rows: PlaybackSessionRow[] = [];
      for (let offset = 0; offset < MAX_SESSION_ROWS; offset += PAGE_SIZE) {
        const query = activeOnly
          ? admin.from("screening_playback_sessions").select(SESSION_COLUMNS).is("revoked_at", null).gt("expires_at", nowIso).order("started_at", { ascending: false }).range(offset, offset + PAGE_SIZE - 1)
          : admin.from("screening_playback_sessions").select(SESSION_COLUMNS).gte("started_at", windowStart).order("started_at", { ascending: false }).range(offset, offset + PAGE_SIZE - 1);
        const { data, error } = await query;
        if (error) throw error;
        const batch = (data ?? []) as PlaybackSessionRow[];
        rows.push(...batch);
        if (batch.length < PAGE_SIZE) return { rows, truncated: false };
      }
      return { rows, truncated: true };
    };
    const [playback, active] = await Promise.all([loadSessions(false), loadSessions(true)]);
    const screeningIds = [...new Set([...playback.rows, ...active.rows].map((row) => row.screening_id))];
    const screeningRows: ScreeningAnalyticsRow[] = [];
    for (let offset = 0; offset < screeningIds.length; offset += 500) {
      const { data, error } = await admin.from("screenings")
        .select("id,title,event_type,max_streams_per_ticket,max_concurrent_streams").in("id", screeningIds.slice(offset, offset + 500));
      if (error) throw error;
      screeningRows.push(...((data ?? []) as ScreeningAnalyticsRow[]));
    }
    const aggregate = aggregatePlaybackAnalytics(playback.rows, active.rows, screeningRows, now.getTime());
    return json(200, {
      range: parsed.data.range, generatedAt: nowIso, windowStart,
      truncated: playback.truncated || active.truncated,
      summary: {
        newAccounts: accounts.count ?? 0, paidScreeningTickets: paidTickets.count ?? 0,
        livePassesIssued: livePasses.count ?? 0, playbackStarts: aggregate.playbackStarts,
        uniqueViewers: aggregate.uniqueViewers, activeSessions: aggregate.activeSessions,
        meanSessionMinutes: aggregate.meanSessionMinutes,
      },
      contentPerformance: aggregate.contentPerformance, playbackIntegrity: aggregate.playbackIntegrity,
    });
  } catch (error) {
    console.error("admin_analytics_overview_failed", error);
    return json(503, { error: "Analytics could not be loaded from the canonical platform records." });
  }
});
