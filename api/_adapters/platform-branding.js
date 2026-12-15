export async function getPublicBrandProfiles() {
  const configuredUrl = process.env.PLATFORM_BRANDING_ADAPTER_URL;
  const configuredKey = process.env.PLATFORM_BRANDING_ADAPTER_KEY;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  const endpoint = configuredUrl || (supabaseUrl ? new URL("/rest/v1/platform_branding_registry", supabaseUrl).toString() : "");
  const publicKey = configuredKey || publishableKey;
  if (!endpoint || !publicKey) return [];

  const url = new URL(endpoint);
  url.searchParams.set("select", "brand_key,brand_config,is_public");
  url.searchParams.set("is_public", "eq.true");
  const response = await fetch(url.toString(), {
    method: "GET",
    headers: { apikey: publicKey, Authorization: "Bearer " + publicKey, Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Public branding adapter request failed: " + response.status);
  const payload = await response.json();
  return Array.isArray(payload) ? payload : [];
}
