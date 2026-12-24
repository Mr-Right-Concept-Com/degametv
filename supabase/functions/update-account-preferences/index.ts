import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

const Interests = [
  "Films & series",
  "Live entertainment",
  "Music",
  "Sports & gaming",
  "Faith & community",
  "Premieres & events",
  "Short-form video",
  "Education & talk",
] as const;

const Body = z.object({
  displayName: z.string().trim().min(2).max(80),
  handle: z.string().max(30).regex(/^[a-z0-9_.]*$/),
  interests: z.array(z.enum(Interests)).max(Interests.length),
  notifications: z.object({
    product: z.boolean(),
    creator: z.boolean(),
    event: z.boolean(),
  }).strict(),
  completed: z.literal(true),
}).strict();

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return respond({ error: "Account preference service is unavailable." }, 503);

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return respond({ error: "Authentication required." }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return respond({ error: "Authentication required." }, 401);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return respond({ error: "Invalid account preferences.", issues: parsed.error.flatten() }, 400);

  const preferences = parsed.data;
  const metadata = {
    ...(user.user_metadata && typeof user.user_metadata === "object" && !Array.isArray(user.user_metadata)
      ? user.user_metadata
      : {}),
    full_name: preferences.displayName,
    degame_preferences: preferences,
  };

  const { error: profileError, data: profile } = await admin.from("profiles")
    .upsert({
      user_id: user.id,
      email: user.email ?? null,
      display_name: preferences.displayName,
      full_name: preferences.displayName,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" })
    .select("user_id")
    .maybeSingle();

  if (profileError || !profile) {
    return respond({ error: "Account preferences could not be saved to the profile.", code: "PROFILE_UPDATE_FAILED" }, 500);
  }

  const { data: updatedUser, error: metadataError } = await admin.auth.admin.updateUserById(user.id, {
    user_metadata: metadata,
  });
  if (metadataError || !updatedUser.user) {
    return respond({
      error: "Profile name was saved, but discovery preferences could not be synced.",
      code: "PREFERENCES_SYNC_FAILED",
      partial: true,
    }, 500);
  }

  return respond({
    success: true,
    preferences,
    profile: { user_id: profile.user_id, display_name: preferences.displayName },
  });
});
