import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import {
  hasPlatformAdminRole,
  mapCreatorActionFailure,
  toCreatorAccountSummary,
  toStudioApplicationSummary,
  type CreatorAccountRecord,
  type StudioApplicationRecord,
} from "../_shared/admin-studio-management.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list_creator_accounts"), limit: z.number().int().min(1).max(250).optional() }).strict(),
  z.object({ action: z.literal("list_creator_content"), limit: z.number().int().min(1).max(250).optional(), creatorId: z.string().uuid().optional() }).strict(),
  z.object({ action: z.literal("list_live_operations"), streamLimit: z.number().int().min(1).max(1000).optional(), ticketLimit: z.number().int().min(1).max(10000).optional() }).strict(),
  z.object({ action: z.literal("list_studio_applications"), limit: z.number().int().min(1).max(250).optional(), status: z.enum(["pending", "rejected", "approved"]).optional() }).strict(),
  z.object({ action: z.literal("review_studio_application"), accountId: z.string().uuid(), decision: z.enum(["approved", "rejected"]), reason: z.string().trim().min(10).max(1000) }).strict(),
  z.object({ action: z.literal("manage_creator"), userId: z.string().uuid(), creatorAction: z.enum(["approve", "reject", "suspend", "update_tier"]), tier: z.enum(["Viewer", "Emerging Creator", "Professional Creator", "Entertainment Organisation"]).optional(), reason: z.string().trim().max(1000).optional() }).strict(),
  z.object({ action: z.literal("moderate_creator_content"), contentId: z.string().uuid(), contentAction: z.enum(["feature", "unfeature", "takedown", "restore"]), reason: z.string().trim().max(1000).optional() }).strict(),
  z.object({ action: z.literal("set_creator_live_permission"), userId: z.string().uuid(), enabled: z.boolean(), reason: z.string().trim().max(1000).optional() }).strict(),
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");
  if (!url || !anonKey || !serviceKey) return json(503, { error: "Admin service is not configured." });
  if (!authorization?.startsWith("Bearer ")) return json(401, { error: "Authentication required." });

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return json(401, { error: "Invalid session." });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json(400, { error: "Invalid request.", issues: parsed.error.issues.map(({ path, message }) => ({ path, message })) });
  if (parsed.data.action === "moderate_creator_content"
      && ["takedown", "restore"].includes(parsed.data.contentAction)
      && (parsed.data.reason?.trim().length ?? 0) < 10) {
    return json(400, { error: "CREATOR_ACTION_INVALID" });
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: roles, error: roleError } = await admin.from("user_roles")
    .select("role").eq("user_id", user.id).in("role", ["super_admin", "platform_admin"]).limit(2);
  if (roleError) return json(503, { error: "Administrator permissions could not be verified." });
  if (!hasPlatformAdminRole(roles ?? [])) return json(403, { error: "Platform administrator access required." });

  const action = parsed.data;
  if (action.action === "review_studio_application") {
    const { data, error } = await caller.rpc("review_studio_account", {
      p_account_id: action.accountId, p_decision: action.decision, p_reason: action.reason,
    });
    if (error) { const failure = mapCreatorActionFailure(error.message, error.code); return json(failure.status, { error: failure.code }); }
    return json(200, { ok: true, result: data });
  }
  if (action.action === "manage_creator") {
    const { data, error } = await caller.rpc("admin_manage_creator", {
      p_user_id: action.userId, p_action: action.creatorAction, p_tier: action.tier ?? null, p_reason: action.reason ?? null,
    });
    if (error) { const failure = mapCreatorActionFailure(error.message, error.code); return json(failure.status, { error: failure.code }); }
    return json(200, { ok: true, result: data });
  }
  if (action.action === "moderate_creator_content") {
    const { data, error } = await caller.rpc("admin_moderate_creator_content", {
      p_content_id: action.contentId, p_action: action.contentAction, p_reason: action.reason ?? null,
    });
    if (error) { const failure = mapCreatorActionFailure(error.message, error.code); return json(failure.status, { error: failure.code }); }
    return json(200, { ok: true, result: data });
  }
  if (action.action === "set_creator_live_permission") {
    const { data, error } = await caller.rpc("admin_set_creator_live_permission", {
      p_user_id: action.userId, p_action: action.enabled ? "enable" : "disable", p_reason: action.reason ?? null,
    });
    if (error) { const failure = mapCreatorActionFailure(error.message, error.code); return json(failure.status, { error: failure.code }); }
    return json(200, { ok: true, result: data });
  }

  if (action.action === "list_live_operations") {
    const streamLimit = action.streamLimit ?? 500;
    const ticketLimit = action.ticketLimit ?? 5000;
    const [streamsResult, ticketsResult] = await Promise.all([
      admin.from("live_streams")
        .select("id,title,description,thumbnail_url,banner_url,status,viewer_count,is_ticketed,ticket_price,currency,scheduled_start,recording_enabled,chat_enabled,lifecycle_status,actual_started_at,actual_ended_at,vod_replay_asset_url,provider_stream_id", { count: "exact" })
        .order("created_at", { ascending: false }).range(0, streamLimit - 1),
      admin.from("tickets").select("stream_id,price,currency", { count: "exact" })
        .not("stream_id", "is", null).is("revoked_at", null).range(0, ticketLimit - 1),
    ]);
    if (streamsResult.error || ticketsResult.error) return json(503, { error: "Live operations data could not be loaded." });
    const totalStreams = streamsResult.count ?? 0;
    const totalTickets = ticketsResult.count ?? 0;
    return json(200, {
      streams: streamsResult.data ?? [],
      ticketRows: ticketsResult.data ?? [],
      totals: { streams: totalStreams, tickets: totalTickets },
      truncated: totalStreams > streamLimit || totalTickets > ticketLimit,
    });
  }

  if (action.action === "list_creator_content") {
    let contentQuery = admin.from("content")
      .select("id,creator_id,title,status,lifecycle_state,is_featured,created_at")
      .order("created_at", { ascending: false }).limit(action.limit ?? 150);
    if (action.creatorId) contentQuery = contentQuery.eq("creator_id", action.creatorId);
    const { data: rows, error } = await contentQuery;
    if (error) return json(503, { error: "Creator content could not be loaded." });
    return json(200, { content: rows ?? [] });
  }

  if (action.action === "list_creator_accounts") {
    const { data: rows, error } = await admin.from("studio_accounts")
      .select("id,user_id,tier,status,verification_status,entity_type,company_name,rights_declared,cac_doc_path,instant_live_enabled,created_at")
      .order("created_at", { ascending: false }).limit(parsed.data.limit ?? 250);
    if (error) return json(503, { error: "Creator accounts could not be loaded." });
    const accounts = (rows ?? []).map((row) => toCreatorAccountSummary(row as CreatorAccountRecord));
    const userIds = [...new Set(accounts.map(({ user_id }) => user_id))];
    const { data: people, error: peopleError } = userIds.length
      ? await admin.from("profiles").select("user_id,full_name,display_name,email").in("user_id", userIds)
      : { data: [], error: null };
    if (peopleError) return json(503, { error: "Creator profile summaries could not be loaded." });
    return json(200, { accounts, profiles: people ?? [] });
  }

  const { data: rows, error } = await admin.from("studio_accounts")
    .select("id,user_id,tier,company_name,cac_number,tax_identifier_suffix,payout_bank_suffix,payout_account_name,base_currency,bank_name,cac_doc_path,rights_declared,seats,status,created_at,review_notes")
    .order("created_at", { ascending: false }).limit(parsed.data.limit ?? 250);
  if (error) return json(503, { error: "Studio applications could not be loaded." });
  const statusFilter = parsed.data.action === "list_studio_applications" ? parsed.data.status : undefined;
  const applications = (rows ?? []).filter((row) => !statusFilter || row.status === statusFilter) as StudioApplicationRecord[];
  const userIds = [...new Set(applications.map(({ user_id }) => user_id))];
  const { data: people, error: peopleError } = userIds.length
    ? await admin.from("profiles").select("user_id,full_name,email").in("user_id", userIds)
    : { data: [], error: null };
  if (peopleError) return json(503, { error: "Applicant summaries could not be loaded." });
  const peopleById = new Map((people ?? []).map((person) => [person.user_id, person]));
  const summaries = await Promise.all(applications.map(async (row) => {
    let documentUrl: string | null = null;
    if (row.cac_doc_path) {
      const { data } = await admin.storage.from("kyb-docs").createSignedUrl(row.cac_doc_path, 300);
      documentUrl = data?.signedUrl ?? null;
    }
    return toStudioApplicationSummary(row, peopleById.get(row.user_id) ?? null, documentUrl);
  }));
  return json(200, { applications: summaries });
});
