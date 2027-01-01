import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { corsHeaders } from "../_shared/cors.ts";
import { aggregatePlaybackAnalytics, resolveAnalyticsAccessScope, type PlaybackSessionRow, type ScreeningAnalyticsRow } from "../_shared/admin-analytics.ts";
const RangeSchema = z.enum(["24h", "7d", "30d", "90d"]);
const RequestSchema = z.object({ range: RangeSchema }).strict();
const SESSION_COLUMNS = "screening_id,ticket_id,user_id,country_code,started_at,last_seen_at,expires_at,revoked_at";
const PAGE_SIZE = 1_000;
const MAX_SESSION_ROWS = 50_000;
const MAX_TENANT_ROLE_ROWS = 50_000;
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
  const { data: roles, error: roleError } = await admin.from("user_roles").select("role,tenant_id")
    .eq("user_id", user.id).in("role", ["super_admin", "platform_admin"]);
  if (roleError) return json(503, { error: "Administrator permissions could not be verified." });
  const accessScope = resolveAnalyticsAccessScope(roles ?? []);
  if (accessScope.kind === "denied") return json(403, { error: "Administrator access with an authorized tenant scope is required." });
  const platformWide = accessScope.kind === "platform";
  const allowedTenantIds = accessScope.tenantIds;
  const body = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: "A supported analytics range is required." });
  const now = new Date();
  const nowIso = now.toISOString();
  const hoursByRange = { "24h": 24, "7d": 168, "30d": 720, "90d": 2160 };
  const windowStart = new Date(now.getTime() - hoursByRange[parsed.data.range] * 60 * 60 * 1_000).toISOString();
  try {
    let paidTicketsQuery = admin.from("screening_tickets").select("id", { count: "exact", head: true })
      .eq("payment_status", "completed").is("refunded_at", null).gte("created_at", windowStart);
    let livePassesQuery = admin.from("tickets").select("id", { count: "exact", head: true })
      .in("ticket_type", ["live", "combo"]).is("revoked_at", null).gte("created_at", windowStart);
    let dashboardTicketsQuery = admin.from("screening_tickets")
      .select("id,email,price,currency,payment_status,screening:screenings(title)")
      .order("created_at", { ascending: false }).limit(5);
    let dashboardScreeningsQuery = admin.from("screenings").select("id", { count: "exact", head: true });
    let dashboardSubmissionsQuery = admin.from("filmmaker_submissions")
      .select("id,project_title,submitter_name,status,created_at").order("created_at", { ascending: false }).limit(5);
    let totalTicketsQuery = admin.from("screening_tickets").select("id", { count: "exact", head: true });
    let completedTicketsQuery = admin.from("screening_tickets").select("id", { count: "exact", head: true })
      .eq("payment_status", "completed").is("refunded_at", null);
    let tenantUserIds: string[] = [];
    if (!platformWide) {
      const tenantUserIdSet = new Set<string>();
      for (let offset = 0; offset < MAX_TENANT_ROLE_ROWS; offset += PAGE_SIZE) {
        const { data: tenantUsers, error: tenantUsersError } = await admin.from("user_roles")
          .select("id,user_id").in("tenant_id", allowedTenantIds).order("id", { ascending: true })
          .range(offset, offset + PAGE_SIZE - 1);
        if (tenantUsersError) return json(503, { error: "Tenant account scope could not be verified." });
        for (const row of tenantUsers ?? []) tenantUserIdSet.add(row.user_id as string);
        if ((tenantUsers ?? []).length < PAGE_SIZE) break;
        if (offset + PAGE_SIZE >= MAX_TENANT_ROLE_ROWS) {
          return json(503, { error: "Tenant analytics scope exceeds the supported account limit." });
        }
      }
      tenantUserIds = [...tenantUserIdSet];
      paidTicketsQuery = paidTicketsQuery.in("tenant_id", allowedTenantIds);
      livePassesQuery = livePassesQuery.in("tenant_id", allowedTenantIds);
      dashboardTicketsQuery = dashboardTicketsQuery.in("tenant_id", allowedTenantIds);
      dashboardScreeningsQuery = dashboardScreeningsQuery.in("tenant_id", allowedTenantIds);
      dashboardSubmissionsQuery = dashboardSubmissionsQuery.in("tenant_id", allowedTenantIds);
      totalTicketsQuery = totalTicketsQuery.in("tenant_id", allowedTenantIds);
      completedTicketsQuery = completedTicketsQuery.in("tenant_id", allowedTenantIds);
    }
    const loadRevenueTickets = async () => {
      const rows: Array<{ price: number | string | null; currency: string | null }> = [];
      for (let offset = 0; offset < MAX_SESSION_ROWS; offset += PAGE_SIZE) {
        let query = admin.from("screening_tickets").select("price,currency")
          .eq("payment_status", "completed").is("refunded_at", null);
        if (!platformWide) query = query.in("tenant_id", allowedTenantIds);
        const { data, error } = await query.range(offset, offset + PAGE_SIZE - 1);
        if (error) throw error;
        const batch = (data ?? []) as Array<{ price: number | string | null; currency: string | null }>;
        rows.push(...batch);
        if (batch.length < PAGE_SIZE) return { rows, truncated: false };
      }
      return { rows, truncated: true };
    };
    const loadAccounts = async () => {
      if (platformWide) {
        return admin.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", windowStart);
      }
      let count = 0;
      for (let offset = 0; offset < tenantUserIds.length; offset += 500) {
        const { count: batchCount, error } = await admin.from("profiles")
          .select("id", { count: "exact", head: true }).gte("created_at", windowStart)
          .in("user_id", tenantUserIds.slice(offset, offset + 500));
        if (error) return { count: null, error };
        count += batchCount ?? 0;
      }
      return { count, error: null };
    };
    const [accounts, paidTickets, livePasses, dashboardTickets, dashboardScreenings, dashboardSubmissions, totalTickets, completedTicketCount, revenueTickets] = await Promise.all([
      loadAccounts(), paidTicketsQuery, livePassesQuery, dashboardTicketsQuery, dashboardScreeningsQuery,
      dashboardSubmissionsQuery, totalTicketsQuery, completedTicketsQuery, loadRevenueTickets(),
    ]);
    if (accounts.error || paidTickets.error || livePasses.error || dashboardTickets.error || dashboardScreenings.error
        || dashboardSubmissions.error || totalTickets.error || completedTicketCount.error) {
      return json(503, { error: "Analytics summary could not be loaded." });
    }
    const revenueByCurrency = revenueTickets.truncated ? {} : revenueTickets.rows.reduce((totals, ticket) => {
      const currency = String(ticket.currency ?? "").toUpperCase();
      if (/^[A-Z]{3}$/.test(currency)) totals[currency] = (totals[currency] ?? 0) + (Number(ticket.price) || 0);
      return totals;
    }, {} as Record<string, number>);
    const loadSessions = async (activeOnly: boolean) => {
      const rows: PlaybackSessionRow[] = [];
      for (let offset = 0; offset < MAX_SESSION_ROWS; offset += PAGE_SIZE) {
        let query = activeOnly
          ? admin.from("screening_playback_sessions").select(sessionColumns).is("revoked_at", null).gt("expires_at", nowIso).order("started_at", { ascending: false })
          : admin.from("screening_playback_sessions").select(sessionColumns).gte("started_at", windowStart).order("started_at", { ascending: false });
        if (!platformWide) query = query.in("tenant_id", allowedTenantIds);
        const { data, error } = await query.range(offset, offset + PAGE_SIZE - 1);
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
      let query = admin.from("screenings")
        .select("id,title,event_type,max_streams_per_ticket,max_concurrent_streams").in("id", screeningIds.slice(offset, offset + 500));
      if (!platformWide) query = query.in("tenant_id", allowedTenantIds);
      const { data, error } = await query;
      if (error) throw error;
      screeningRows.push(...((data ?? []) as ScreeningAnalyticsRow[]));
    }
    const authorizedScreeningIds = new Set(screeningRows.map((screening) => screening.id));
    const scopedPlaybackRows = platformWide ? playback.rows : playback.rows.filter((row) => authorizedScreeningIds.has(row.screening_id));
    const scopedActiveRows = platformWide ? active.rows : active.rows.filter((row) => authorizedScreeningIds.has(row.screening_id));
    const aggregate = aggregatePlaybackAnalytics(scopedPlaybackRows, scopedActiveRows, screeningRows, now.getTime());
    return json(200, {
      range: parsed.data.range, generatedAt: nowIso, windowStart,
      truncated: playback.truncated || active.truncated || revenueTickets.truncated,
      scope: platformWide ? "platform" : "tenant",
      summary: { newAccounts: accounts.count ?? 0, paidScreeningTickets: paidTickets.count ?? 0, livePassesIssued: livePasses.count ?? 0, playbackStarts: aggregate.playbackStarts, uniqueViewers: aggregate.uniqueViewers, activeSessions: aggregate.activeSessions, meanSessionMinutes: aggregate.meanSessionMinutes },
      dashboard: { revenueByCurrency, totalTickets: totalTickets.count ?? 0, completedTickets: completedTicketCount.count ?? 0, totalScreenings: dashboardScreenings.count ?? 0, recentTickets: dashboardTickets.data ?? [], recentSubmissions: dashboardSubmissions.data ?? [], truncated: revenueTickets.truncated },
      contentPerformance: aggregate.contentPerformance, playbackIntegrity: aggregate.playbackIntegrity,
    });
  } catch (error) {
    console.error("admin_analytics_overview_failed", error);
    return json(503, { error: "Analytics could not be loaded from the canonical platform records." });
  }
});
