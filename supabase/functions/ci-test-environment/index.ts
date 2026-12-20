import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.1";
import { createRemoteJWKSet, jwtVerify } from "https://esm.sh/jose@5.10.0";
import { defaultCorsHeaders as corsHeaders } from "../_shared/cors.ts";

const githubJwks = createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store, max-age=0", Pragma: "no-cache" },
});

Deno.serve(async req => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const authorization = req.headers.get("Authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return json({ error: "GitHub OIDC token required." }, 401);

  let payload: Record<string, unknown>;
  try {
    const verified = await jwtVerify(token, githubJwks, {
      issuer: "https://token.actions.githubusercontent.com",
    });
    payload = verified.payload as Record<string, unknown>;
  } catch {
    return json({ error: "GitHub OIDC token verification failed." }, 401);
  }

  const repository = typeof payload.repository === "string" ? payload.repository : "";
  const gitRef = typeof payload.ref === "string" ? payload.ref : "";
  const workflowRef = typeof payload.workflow_ref === "string" ? payload.workflow_ref : "";
  if (!repository || !gitRef || !workflowRef) return json({ error: "Required GitHub OIDC claims are missing." }, 403);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "CI configuration service unavailable." }, 503);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("get_platform_ci_environment", {
    p_repository: repository,
    p_git_ref: gitRef,
    p_workflow_ref: workflowRef,
  });
  if (error || !data) return json({ error: "No active test environment is configured for this workflow." }, 404);

  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audiences.includes(data.oidcAudience)) return json({ error: "GitHub OIDC audience is not authorized for this environment." }, 403);

  const controlHost = new URL(url).hostname;
  const targetUrl = new URL(data.supabaseUrl);
  if (targetUrl.protocol !== "https:" || targetUrl.hostname === controlHost) {
    return json({ error: "The verification target must be a separate disposable Supabase project, not the control/production project." }, 409);
  }

  const secrets = data.secrets && typeof data.secrets === "object" ? data.secrets as Record<string, string> : {};
  const required = ["publishableKey", "databaseUrl", "creatorEmail", "creatorPassword", "adminEmail", "adminPassword", "identityVerificationId"];
  const missing = required.filter(key => typeof secrets[key] !== "string" || secrets[key].length === 0);
  if (missing.length) return json({ error: "Test environment is incomplete.", missing }, 409);

  if (!/^(sb_publishable_[A-Za-z0-9_-]{10,}|[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.test(secrets.publishableKey) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(secrets.identityVerificationId) ||
      Object.values(secrets).some(value => typeof value === "string" && /[\r\n]/.test(value))) {
    return json({ error: "Test key, identity fixture or secret formatting is invalid." }, 409);
  }

  let database: URL;
  try {
    database = new URL(secrets.databaseUrl);
  } catch {
    return json({ error: "Disposable database URL is invalid." }, 409);
  }
  const controlRef = new URL(url).hostname.split(".")[0];
  const targetRef = targetUrl.hostname.split(".")[0];
  const databaseMatchesTarget = database.hostname.includes(targetRef) || database.username.endsWith("." + targetRef);
  if (!["postgres:", "postgresql:"].includes(database.protocol) || database.hostname === controlHost ||
      database.hostname.includes(controlRef) || database.username.includes(controlRef) || !databaseMatchesTarget) {
    return json({ error: "Database target does not appear to be a separate disposable database." }, 409);
  }

  const values: Record<string, string> = {
    VITE_SUPABASE_URL: data.supabaseUrl,
    VITE_SUPABASE_PUBLISHABLE_KEY: secrets.publishableKey,
    SUPABASE_TEST_DB_URL: secrets.databaseUrl,
    DEGAMETV_E2E_CREATOR_EMAIL: secrets.creatorEmail,
    DEGAMETV_E2E_CREATOR_PASSWORD: secrets.creatorPassword,
    DEGAMETV_E2E_ADMIN_EMAIL: secrets.adminEmail,
    DEGAMETV_E2E_ADMIN_PASSWORD: secrets.adminPassword,
    DEGAMETV_E2E_IDENTITY_VERIFICATION_ID: secrets.identityVerificationId,
  };
  if (secrets.providerReference) values.DEGAMETV_E2E_PROVIDER_REFERENCE = secrets.providerReference;
  if (secrets.webhookSecret) values.DEGAMETV_E2E_WEBHOOK_SECRET = secrets.webhookSecret;
  if (secrets.storefrontHost) values.DEGAMETV_E2E_STOREFRONT_HOST = secrets.storefrontHost;
  if (secrets.playbackReference) values.DEGAMETV_E2E_PLAYBACK_REFERENCE = secrets.playbackReference;
  if (secrets.playbackUrl) values.DEGAMETV_E2E_PLAYBACK_URL = secrets.playbackUrl;
  return json({ environmentId: data.id, values });
});
