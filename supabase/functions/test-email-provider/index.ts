import { createClient } from "npm:@supabase/supabase-js@2";

const json = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });
  const url = Deno.env.get("SUPABASE_URL"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service || req.headers.get("Authorization") !== "Bearer " + service) return json(403, { error: "Forbidden." });
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const requestBody = await req.json().catch(() => null);
  const providerKey = isRecord(requestBody) && typeof requestBody.providerKey === "string" && /^[a-z][a-z0-9_-]{1,63}$/.test(requestBody.providerKey)
    ? requestBody.providerKey : null;
  if (!providerKey) return json(400, { error: "A registered email provider key is required." });
  const { data: rows, error } = await admin.rpc("get_service_provider_routing_config" as never, { p_capability: "email" } as never) as unknown as {
    data: Array<{ id: string; provider_key: string; is_live: boolean; base_url: string; settings: Record<string, unknown>; credential: string }> | null;
    error: u¶»§q«^