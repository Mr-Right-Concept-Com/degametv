import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { buildEmailDeliveryRequest, parseEmailDeliveryResponse } from "../_shared/email-delivery-adapter.ts";
import { allowsTestPaymentProviders } from "../_shared/payment-provider-mode.js";
import { resolveServiceProviderCandidates, type ServiceProviderRuntimeConfig } from "../_shared/service-provider-fabric.ts";
import { emailSuppressionHash } from "../_shared/email-suppression.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const Message = z.object({
  to: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(200),
  html: z.string().min(1).max(200_000),
  text: z.string().max(50_000).optional(),
  idempotencyKey: z.string().max(128).optional(),
});
const Body = z.object({ messages: z.array(Message).min(1).max(2000) }).strict();
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: cors });
const allowTestProviders = allowsTestPaymentProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT"),
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS"),
  runtimeUrl: Deno.env.get("SUPABASE_URL"),
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"),
});

¶»§q«^