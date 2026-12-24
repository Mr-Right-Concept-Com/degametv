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
  return va¶»§q«^