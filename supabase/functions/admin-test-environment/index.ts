import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.1";
import { z } from "https://esm.sh/zod@3.25.76";
import { defaultCorsHeaders as corsHeaders } from "../_shared/cors.ts";

const secretKeys = [
  "publishableKey", "databaseUrl", "creatorEmail", "creatorPassword",
  "adminEmail", "adminPassword", "identityVerificationId",
  "providerReference", "webhookSecret", "storefrontHost", "playbackReference", "playbackUrl",
] as const;
const configSchema = z.object({
  name: z.string().trim().min(2).max(120),
  repository: z.string().regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/),
  ref: z.string().trim().min(3).max(255),
  workflow: z.string().trim().min(3).max(512),
  oidcAudience: z.string().trim().regex(/^[A-Za-z0-9._:-]{3,128}$/),
  supabaseUrl: z.string().url().refine(value => value.startsWith("https://"), "HTTPS URL required"),
});
const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get") }),
  z.object({
    action: z.literal("save"),
    environmentId: z.string().uuid().optional(),
    expectedVersion: z.number().int().positive().optional(),
    config: configSchema,
    secrets: z.record(z.string(), z.string().max(12000)).refine(
      value => Object.keys(value).every(key => secretKeys.includes(key as typeof secretKeys[number])),
      "Unsupported secret field.",
    ),
  }),
]);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");
  if (!url || !anonKey || !serviceKey || !authorization?.startsWith("Bearer ")) {
    return json({ success: false, error: "Secure test-environment service unavailable." }, 503);
  }
  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await caller.auth.getUser();
  if (authError || !auth.user) return json({ success: false, error: "Authentication required." }, 401);
  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ success: false, error: "Invalid test-environment request.", details: parsed.error.flatten() }, 400);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: roles, error: rolesError } = await admin.from("user_roles")
    .select("role").eq("user_id", auth.user.id).in("role", ["platform_admin", "super_admin"]);
  if (rolesError || !roles?.length) return json({ success: false, error: "Platform administrator access required." }, 403);
  const { data: capability, error: capabilityError } = await admin.from("platform_capabilities")
    .select("id").eq("capability_key", "platform.ci_environment.manage").eq("is_active", true).maybeSingle();
  if (capabilityError || !capability) return json({ success: false, error: "CI environment capability registry is not ready." }, 503);
  let granted = false;
  for (const role of roles) {
    const { data: grant, error } = await admin.from("platform_role_capabilities")
      .select("id").eq("role", role.role).eq("capability_id", capability.id).maybeSingle();
    if (!error && grant) { granted = true; break; }
  }
  if (!granted) return json({ success: false, error: "The required platform capability has not been granted." }, 403);

  const input = parsed.data;
  if (input.action === "get") {
    const { data: row, error } = await admin.from("platform_test_environments")
      .select("id,name,repository,git_ref,workflow_ref,oidc_audience,supabase_url,secret_refs,version,is_active,updated_at")
      .order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (error) return json({ success: false, error: "Could not read secure test-environment status.", code: error.message }, 503);
    const environment = row ? {
      id: row.id,
      name: row.name,
      config: {
        repository: row.repository,
        ref: row.git_ref,
        workflow: row.workflow_ref,
        oidcAudience: row.oidc_audience,
        supabaseUrl: row.supabase_url,
      },
      configuredSecrets: Object.keys(row.secret_refs ?? {}),
      version: row.version,
      isActive: row.is_active,
      updatedAt: row.updated_at,
    } : null;
    return json({ success: true, environment });
  }
  const { data, error } = await admin.rpc("manage_platform_test_environment", {
    p_environment_id: input.environmentId ?? null,
    p_name: input.config.name,
    p_repository: input.config.repository,
    p_git_ref: input.config.ref,
    p_workflow_ref: input.config.workflow,
    p_oidc_audience: input.config.oidcAudience,
    p_supabase_url: input.config.supabaseUrl,
    p_secrets: input.secrets,
    p_expected_version: input.expectedVersion ?? null,
    p_actor_id: auth.user.id,
  });
  if (error) {
    const status = /version_conflict/i.test(error.message) ? 409
      : /capability_required/i.test(error.message) ? 403
      : /not_found/i.test(error.message) ? 404 : 400;
    return json({ success: false, error: "Secure test-environment update was rejected.", code: error.message }, status);
  }
  return json({ success: true, environmentId: data.id, version: data.version, configuredSecrets: data.configured_secrets ?? [] });
});
