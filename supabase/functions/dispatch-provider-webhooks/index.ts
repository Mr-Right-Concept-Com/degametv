import { createClient } from "npm:@supabase/supabase-js@2";
import { emailSuppressionHash } from "../_shared/email-suppression.ts";
import { emailEventStatus, emailSuppressionReason, pushEventStatus, safeProviderEventMetadata } from "../_shared/provider-event-handlers.ts";

type Row = Record<string, unknown>;
const isRecord = (value: unknown): value is Row => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, max = 255): string | null => typeof value === "string" && value.trim() && value.length <= max ? value.trim() : null;
const json = (status: number, body: Row) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const secureEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};
const safeCode = (value: unknown) => {
  const raw = value instanceof Error ? value.message : "provider_event_dispatch_failed";
  return raw.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80) || "provider_event_dispatch_failed";
};
const eventData = (payload: unknown): Row => isRecord(payload) && isRecord(payload.data) ? payload.data : {};
const recipients = (data: Row): string[] => {
  const raw = data.to ?? data.email ?? data.recipient;
  const values = Array.isArray(raw) ? raw : [raw];
  return values.filter((value): value is string => typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
};
const bounceType = (data: Row) => {
  const bounce = isRecord(data.bounce) ? data.bounce : {};
  return String(data.bounce_type ?? bounce.type ?? "").toLowerCase();
};
async function handleEmail(admin: ReturnType<typeof createClient>, event: Row, suppressionKey: string) {
  const data = eventData(event.event_payload);
  const eventType = String(event.event_type);
  const messageId = text(data.email_id ?? data.message_id ?? data.id);
  const recipientsList = recipients(data);
  const occurredAt = text(event.occurred_at) ?? new Date().toISOString();
  const nextStatus = emailEventStatus(eventType);
  if (!nextStatus) throw new Error("unsupported_email_event_type");

  if (messageId) {
    const { data: current, error: currentError } = await admin.from("email_delivery_messages")
      .select("id,recipient_hash,last_event_at")
      .eq("provider_key", event.provider_key).eq("provider_message_id", messageId).maybeSingle();
    if (currentError) throw new Error("email_delivery_message_lookup_failed");
    const recipientHash = current?.recipient_hash ?? (recipientsList[0] ? await emailSuppressionHash(recipientsList[0], suppressionKey) : null);
    if (!current && recipientHash) {
      const { error } = await admin.from("email_delivery_messages").insert({
        provider_binding_id: event.provider_binding_id,
        provider_key: event.provider_key,
        provider_message_id: messageId,
        recipient_hash: recipientHash,
        status: nextStatus,
        last_event_type: eventType,
        last_event_at: occurredAt,
        sent_at: occurredAt,
      });
      if (error && !String(error.code ?? "").includes("23505")) throw new Error("email_delivery_message_record_failed");
    } else if (current) {
      const newer = !current.last_event_at || Date.parse(occurredAt) >= Date.parse(String(current.last_event_at));
      if (newer) {
        const { error } = await admin.from("email_delivery_messages").update({
          status: nextStatus, last_event_type: eventType, last_event_at: occurredAt, updated_at: new Date().toISOString(),
        }).eq("id", current.id);
        if (error) throw new Error("email_delivery_message_update_failed");
      }
    }
  }

  if (messageId) {
    const { error: attemptUpdateError } = await admin.from("email_delivery_attempts").update({ status: nextStatus, updated_at: new Date().toISOString(), error_code: null }).eq("provider_key", event.provider_key).eq("provider_message_id", messageId);
    if (attemptUpdateError) throw new Error("email_delivery_attempt_status_update_failed");
  }

  const { error: eventError } = await admin.from("email_delivery_events").upsert({
    webhook_event_id: event.id,
    provider_key: event.provider_key,
    provider_message_id: messageId,
    event_type: eventType,
    occurred_at: occurredAt,
    metadata: { recipient_count: recipientsList.length, ...safeProviderEventMetadata(data) },
  }, { onConflict: "webhook_event_id", ignoreDuplicates: true });
  if (eventError) throw new Error("email_delivery_event_record_failed");

  const suppressionReason = emailSuppressionReason(eventType, bounceType(data));
  if (suppressionReason) {
    for (const recipient of recipientsList) {
      const emailHash = await emailSuppressionHash(recipient, suppressionKey);
      const { error } = await admin.from("email_delivery_suppressions").upsert({
        email_hash: emailHash,
        reason: suppressionReason,
        provider_key: event.provider_key,
        provider_event_id: event.provider_event_id,
      }, { onConflict: "email_hash" });
      if (error) throw new Error("email_suppression_record_failed");
    }
  }
}

async function handlePush(admin: ReturnType<typeof createClient>, event: Row) {
  const data = eventData(event.event_payload);
  const messageId = text(data.message_id ?? data.messageId ?? data.id);
  if (!messageId) throw new Error("push_provider_message_id_missing");
  const eventType = String(event.event_type).toLowerCase();
  const status = pushEventStatus(eventType);
  if (!status) throw new Error("unsupported_push_event_type");
  const update: Row = { status, updated_at: new Date().toISOString() };
  if (status === "delivered") update.last_error = null;
  if (status === "failed") update.last_error = text(data.reason_code ?? data.error_code, 100) ?? "provider_delivery_failed";
  const { data: rows, error } = await admin.from("push_delivery_attempts").update(update)
    .eq("provider_key", event.provider_key).eq("provider_message_id", messageId).select("id");
  if (error) throw new Error("push_delivery_attempt_update_failed");
  if (!rows?.length) throw new Error("push_delivery_attempt_not_found");
}

async function handleVerification(admin: ReturnType<typeof createClient>, event: Row, capability: "identity" | "bank_verification") {
  const data = eventData(event.event_payload);
  const reference = text(data.reference ?? data.verification_reference ?? data.identity_reference ?? data.id);
  if (!reference) throw new Error("verification_reference_missing");
  const eventSummary = {
    provider_event_id: event.provider_event_id,
    event_type: event.event_type,
    occurred_at: event.occurred_at,
    status: text(data.status ?? data.state ?? data.decision, 80),
    reason_code: text(data.reason_code ?? data.error_code, 80),
  };
  const table = capability === "identity" ? "identity_verifications" : "business_verifications";
  const refColumn = capability === "identity" ? "identity_reference" : "verification_reference";
  const providerColumn = capability === "identity" ? "identity_provider" : "verification_provider";
  const { data: row, error: lookupError } = await admin.from(table).select("id,provider_result")
    .eq(refColumn, reference).eq(providerColumn, event.provider_key).maybeSingle();
  if (lookupError) throw new Error("verification_record_lookup_failed");
  if (!row) throw new Error("verification_reference_not_found");
  const current = isRecord(row.provider_result) ? row.provider_result : {};
  const { error } = await admin.from(table).update({
    provider_result: { ...current, last_webhook_event: eventSummary },
    updated_at: new Date().toISOString(),
  }).eq("id", row.id);
  if (error) throw new Error("verification_provider_result_update_failed");
  // Provider callbacks enrich the evidence record; they never auto-approve KYC.
}

async function handleAnalytics(admin: ReturnType<typeof createClient>, event: Row) {
  const data = eventData(event.event_payload);
  const eventName = String(event.event_type).toLowerCase().replace(/[^a-z0-9_.-]/g, "_").slice(0, 120);
  const { error } = await admin.from("analytics_events").insert({
    event_type: "provider." + String(event.provider_key) + "." + eventName,
    event_data: {
      capability: event.capability,
      provider_key: event.provider_key,
      provider_event_id: event.provider_event_id,
      occurred_at: event.occurred_at,
      metadata: safeProviderEventMetadata(data),
    },
    created_at: new Date().toISOString(),
  });
  if (error) throw new Error("provider_analytics_event_insert_failed");
}

async function dispatchEvent(admin: ReturnType<typeof createClient>, event: Row, suppressionKey: string | null) {
  switch (event.capability) {
    case "email": if (!suppressionKey) throw new Error("email_suppression_key_unavailable"); return handleEmail(admin, event, suppressionKey);
    case "push": return handlePush(admin, event);
    case "identity": return handleVerification(admin, event, "identity");
    case "bank_verification": return handleVerification(admin, event, "bank_verification");
    case "analytics": return handleAnalytics(admin, event);
    default: throw new Error("unsupported_provider_webhook_capability");
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });
  const url = Deno.env.get("SUPABASE_URL"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return json(503, { error: "Provider event worker unavailable." });
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const supplied = req.headers.get("x-internal-worker-token") ?? "";
  const { data: expected } = await admin.rpc("get_event_notification_worker_secret");
  if (typeof expected !== "string" || supplied.length < 32 || !secureEqual(supplied, expected)) return json(403, { error: "Forbidden." });

  const body = await req.json().catch(() => ({}));
  const limit = Number.isInteger(body?.limit) ? Math.max(1, Math.min(100, body.limit)) : 50;
  const { data: events, error: claimError } = await admin.rpc("claim_provider_webhook_events", {
    p_limit: limit, p_lease_seconds: 120,
  });
  if (claimError || !Array.isArray(events)) return json(503, { error: "Provider events could not be claimed." });

  let suppressionKey: string | null = null;
  if ((events as Row[]).some(event => event.capability === "email")) {
    const { data, error } = await admin.rpc("get_email_suppression_hmac_key");
    if (!error && typeof data === "string" && data.length >= 32) suppressionKey = data;
  }
  let processed = 0, failed = 0;
  for (const event of events as Row[]) {
    try {
      await dispatchEvent(admin, event, suppressionKey);
      const { data: completed, error } = await admin.rpc("complete_provider_webhook_event", { p_event_id: event.id });
      if (error || completed !== true) throw new Error("provider_event_completion_lease_lost");
      processed += 1;
    } catch (error) {
      const { error: failError } = await admin.rpc("fail_provider_webhook_event", {
        p_event_id: event.id, p_error_code: safeCode(error),
      });
      if (failError) failed += 1;
      else failed += 1;
    }
  }

  const now = new Date().toISOString();
  await admin.from("provider_webhook_events").delete().lt("expires_at", now);
  await admin.from("email_delivery_events").delete().lt("created_at", new Date(Date.now() - 180 * 86400_000).toISOString());
  return json(200, { success: failed === 0, claimed: events.length, processed, failed });
});
