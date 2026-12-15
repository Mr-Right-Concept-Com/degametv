import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { defaultCorsHeaders as corsHeaders } from "../_shared/cors.ts";

const brandKey = z.string().regex(/^[a-z][a-z0-9._-]{1,95}$/);
const brandConfig = z.record(z.string(), z.unknown()).superRefine((value, ctx) => {
  const name = value.platformName;
  if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 80) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["platformName"], message: "Platform name must be 1–80 characters." });
  }
  for (const key of ["customDomain", "controlDomain", "releaseDomain"]) {
    const domain = value[key];
    if (domain !== undefined && domain !== "" && (typeof domain !== "string" ||
      !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(domain))) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: "Enter a valid hostname without scheme or path." });
    }
  }
});
const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("create"), brandKey, brandConfig, isPublic: z.boolean().default(false), reason: z.string().trim().min(3).max(500) }),
  z.object({ action: z.literal("update"), brandKey, brandConfig, isPublic: z.boolean(), expectedVersion: z.number().int().nonnegative(), reason: z.string().trim().min(3).max(500) }),
  z.object({ action: z.literal("delete"), brandKey, expectedVersion: z.number().int().nonnegative(), reason: z.string().trim().min(3).max(500) }),
]);

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");
  if (!url || !anonKey || !serviceKey || !authorization?.startsWith("Bearer ")) {
    return json({ error: "Platform branding service unavailable." }, 503);
  }

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await caller.auth.getUser();
  if (authError || !auth.user) return json({ error: "Authentication required." }, 401);

  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid platform branding request.", details: parsed.error.flatten() }, 400);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: roles, error: rolesError } = await admin.from("user_roles")
    .select("role").eq("user_id", auth.user.id).in("role", ["platform_admin", "super_admin"]);
  if (rolesError || !roles?.length) return json({ error: "Platform administrator access required." }, 403);

  const capabilityKey = parsed.data.action === "list" ? "platform.branding.read" : `platform.branding.${parsed.data.action}`;
  const { data: capability, error: capabilityError } = await admin.from("platform_capabilities")
    .select("id").eq("capability_key", capabilityKey).eq("is_active", true).maybeSingle();
  if (capabilityError || !capability) return json({ error: "Platform capability registry is not ready." }, 503);

  let granted = false;
  for (const role of roles) {
    const { data: grant, error } = await admin.from("platform_role_capabilities")
      .select("id").eq("role", role.role).eq("capability_id", capability.id).maybeSingle();
    if (!error && grant) { granted = true; break; }
  }
  if (!granted) return json({ error: "The required platform capability has not been granted." }, 403);

  const input = parsed.data;
  if (input.action === "list") {
    const { data, error } = await admin.from("platform_branding_registry")
      .select("id,brand_key,brand_config,is_public,version,updated_by,updated_at")
      .order("brand_key");
    if (error) return json({ error: "Brand profiles could not be loaded." }, 503);
    return json({ brands: data ?? [] });
  }

  const rpcByAction = {
    create: "create_platform_branding",
    update: "update_platform_branding",
    delete: "delete_platform_branding",
  } as const;
  const rpcName = rpcByAction[input.action];
  const rpcArgs = input.action === "create"
    ? { p_brand_key: input.brandKey, p_brand_config: input.brandConfig, p_is_public: input.isPublic, p_actor_id: auth.user.id, p_reason: input.reason }
    : input.action === "update"
      ? { p_brand_key: input.brandKey, p_brand_config: input.brandConfig, p_is_public: input.isPublic, p_expected_version: input.expectedVersion, p_actor_id: auth.user.id, p_reason: input.reason }
      : { p_brand_key: input.brandKey, p_expected_version: input.expectedVersion, p_actor_id: auth.user.id, p_reason: input.reason };

  const { data, error } = await admin.rpc(rpcName, rpcArgs);
  if (error) {
    const status = /version_conflict/i.test(error.message) ? 409
      : /capability_required|platform_admin_required|super_admin_required/i.test(error.message) ? 403
      : /not_found/i.test(error.message) ? 404 : 400;
    return json({ error: "Platform branding change was not applied.", code: error.message }, status);
  }
  return json({ success: true, action: input.action, brand: data });
});
