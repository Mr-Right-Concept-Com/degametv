import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createServiceClient, createUserClient } from "../_shared/supabase.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

if (import.meta.main) serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const authorization = req.headers.get("Authorization") ?? "";
  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishableKey || !serviceRoleKey || !authorization.startsWith("Bearer ")) {
    return json(401, { error: "Authentication required" });
  }

  const body = await req.json().catch(() => null);
  const streamId = typeof body?.streamId === "string" ? body.streamId : "";
  if (!uuid.test(streamId)) return json(400, { error: "A valid stream ID is required" });

  const userClient = createUserClient(url, publishableKey, authorization);
  const { data: authData, error: authError } = await userClient.auth.getUser();
  const user = authData.user;
  if (authError || !user) return json(401, { error: "Authentication required" });

  const admin = createServiceClient(url, serviceRoleKey);
  const { data: stream, error: streamError } = await admin
    .from("live_streams")
    .select("id,tenant_id,creator_id,screening_id")
    .eq("id", streamId)
    .maybeSingle();
  if (streamError) {
    console.error("resolve-live-stream-screening: stream lookup failed", streamError);
    return json(503, { error: "Live room could not be resolved" });
  }
  if (!stream) return json(404, { error: "Live stream not found" });
  if (!stream.screening_id) return json(200, { screeningId: null, isHost: false, reason: "unlinked" });

  const { data: screening, error: screeningError } = await admin
    .from("screenings")
    .select("id,tenant_id,content_id")
    .eq("id", stream.screening_id)
    .eq("tenant_id", stream.tenant_id)
    .maybeSingle();
  if (screeningError) {
    console.error("resolve-live-stream-screening: screening lookup failed", screeningError);
    return json(503, { error: "Live room could not be resolved" });
  }
  if (!screening) return json(200, { screeningId: null, isHost: false, reason: "screening_missing" });

  const { data: content, error: contentError } = await admin
    .from("content")
    .select("creator_id")
    .eq("id", screening.content_id)
    .maybeSingle();
  if (contentError) {
    console.error("resolve-live-stream-screening: content lookup failed", contentError);
    return json(503, { error: "Live room could not be resolved" });
  }
  if (!content?.creator_id || content.creator_id !== stream.creator_id) {
    return json(200, { screeningId: null, isHost: false, reason: "ownership_mismatch" });
  }

  const isHost = user.id === content.creator_id;
  if (!isHost) {
    // The security-invoker view scopes rows to auth.uid(); is_active excludes unpaid,
    // refunded, revoked and expired entitlements. Never query live_streams from the client.
    const { data: entitlement, error: entitlementError } = await userClient
      .from("user_ticket_entitlements")
      .select("entitlement_id,entitlement_status,is_active,valid_until")
      .eq("stream_id", stream.id)
      .order("valid_until", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();
    if (entitlementError) {
      console.error("resolve-live-stream-screening: entitlement lookup failed", entitlementError);
      return json(503, { error: "Live room access could not be checked" });
    }

    // RLS scopes this lookup to auth.uid(). An absent row is an unentitled viewer;
    // an inactive row is retained only to return a precise denial, never to grant access.
    if (!entitlement) {
      return json(403, { error: "A valid ticket is required to enter this live room", code: "PASS_REQUIRED" });
    }
    if (entitlement.entitlement_status === "revoked") {
      return json(403, { error: "This pass has been revoked", code: "PASS_REVOKED" });
    }
    if (
      entitlement.entitlement_status === "expired" ||
      (entitlement.valid_until && Date.parse(entitlement.valid_until) <= Date.now())
    ) {
      return json(403, { error: "This pass has expired", code: "PASS_EXPIRED" });
    }
    if (
      entitlement.entitlement_status === "refunded" ||
      entitlement.is_active !== true
    ) {
      return json(403, { error: "This pass is not valid for live-room access", code: "PASS_INACTIVE" });
    }
  }

  return json(200, { screeningId: screening.id, isHost });
});
