import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { isManagedHostname, normalizeHostname } from "@/platform/portability/contracts";

export type ProductionHostResolution = {
  content_id: string;
  content_slug: string;
  content_title: string;
  content_type: string;
  screening_id: string | null;
  domain_branding: Record<string, unknown> | null;
};

const isJsonObject = (value: Json): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export async function resolveProductionHostname(hostname = window.location.hostname): Promise<ProductionHostResolution | null> {
  let host: string;
  try { host = normalizeHostname(hostname); } catch { return null; }
  if (host === "localhost" || host.endsWith(".localhost")) return null;
  const { data, error } = await supabase.rpc("resolve_release_domain", { p_hostname: host });
  if (error) throw new Error("Production storefront hostname could not be resolved.");
  const row = data?.[0];
  if (!row?.content_id || !row.content_slug) return null;
  return {
    content_id: row.content_id,
    content_slug: row.content_slug,
    content_title: row.content_title,
    content_type: row.content_type,
    screening_id: row.screening_id || null,
    domain_branding: isJsonObject(row.domain_branding) ? row.domain_branding : null,
  };
}

/**
 * Synchronous host classification is possible only when the caller supplies
 * roots already loaded from the domain registry. No product domain is assumed.
 */
export function isProductionStorefrontHost(
  hostname = window.location.hostname,
  registeredReleaseRoots: readonly string[] = [],
): boolean {
  return isManagedHostname(hostname, registeredReleaseRoots);
}
