import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { getFxQuote } from "../_shared/providers/fx.ts";
import { ProviderAdapterError } from "../_shared/providers/runtime.ts";
import { resolveServiceProviderCandidates, type ServiceProviderRuntimeConfig } from "../_shared/service-provider-fabric.ts";
import { allowsTestPaymentProviders } from "../_shared/payment-provider-mode.js";


const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, cf-ipcountry",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const schema = z.object({
  amount: z.coerce.number().finite().min(0).max(1_000_000_000),
  fromCurrency: z.string().trim().regex(/^[A-Za-z]{3}$/).optional(),
  toCurrency: z.string().trim().regex(/^[A-Za-z]{3}$/).optional(),
  country: z.string().trim().regex(/^[A-Za-z]{2}$/).optional(),
  currency: z.string().trim().regex(/^[A-Za-z]{3}$/).optional(),
}).strict();
const respond = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: cors });
const allowTestProviders = allowsTestPaymentProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT"),
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS"),
  runtimeUrl: Deno.env.get("SUPABASE_URL"),
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"),
});

function currencyDigits(currency: string): number {
  try { return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2; }
  catch { return 2; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "GET" && req.method !== "POST") return respond({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL"), serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return respond({ error: "FX service is not configured.", code: "PROVIDER_NOT_CONFIGURED" }, 503);

  try {
    const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const requestUrl = new URL(req.url);
    const raw = req.method === "POST" ? await req.json() : {
      amount: requestUrl.searchParams.get("amount"),
      fromCurrency: requestUrl.searchParams.get("fromCurrency") ?? undefined,
      toCurrency: requestUrl.searchParams.get("toCurrency") ?? requestUrl.searchParams.get("currency") ?? undefined,
      country: requestUrl.searchParams.get("country") ?? undefined,
      currency: requestUrl.searchParams.get("currency") ?? undefined,
    };
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return respond({ error: "Invalid conversion request.", issues: parsed.error.flatten() }, 400);

    const { data: baseSetting, error: baseSettingError } = await db.from("platform_settings")
      .select("setting_value").eq("setting_key", "base_currency").maybeSingle();
    const configuredBase = typeof baseSetting?.setting_value === "string" ? baseSetting.setting_value.toUpperCase() : "";
    if (baseSettingError || !/^[A-Z]{3}$/.test(configuredBase)) {
      return respond({ error: "Platform base currency is not configured.", code: "BASE_CURRENCY_UNCONFIGURED" }, 503);
    }

    const edgeCountry = req.headers.get("cf-ipcountry")?.toUpperCase();
    const countryCode = parsed.data.country?.toUpperCase()
      ?? (edgeCountry && /^[A-Z]{2}$/.test(edgeCountry) ? edgeCountry : undefined);
    const countryRule = countryCode
      ? await db.from("country_currency_rules").select("country_code,currency_code,currency_symbol,locale_code,timezone_name")
          .eq("country_code", countryCode).eq("enabled", true).maybeSingle()
      : { data: null, error: null };
    if (countryRule.error) return respond({ error: "Country currency policy is unavailable." }, 503);
    if (countryCode && !countryRule.data) return respond({ error: "Selected country is not enabled for platform transactions." }, 422);

    const from = (parsed.data.fromCurrency ?? configuredBase).toUpperCase();
    const to = (parsed.data.toCurrency ?? parsed.data.currency ?? countryRule.data?.currency_code ?? "").toUpperCase();
    if (!/^[A-Z]{3}$/.test(to)) return respond({ error: "Provide a target currency or a supported country so its currency can be resolved." }, 400);
    const { data: currencyRows, error: currencyError } = await db.from("country_currency_rules")
      .select("currency_code").eq("enabled", true);
    if (currencyError) return respond({ error: "Enabled currency policy is unavailable." }, 503);
    const supportedCurrencies = new Set((currencyRows ?? []).map(row => row.currency_code));
    if (!supportedCurrencies.has(from) || !supportedCurrencies.has(to)) {
      return respond({ error: "Source and target currencies must both be enabled ISO 4217 currencies." }, 422);
    }
    if (from === to) {
      return respond({ country: countryCode ?? null, fromCurrency: from, toCurrency: to, original: parsed.data.amount,
        converted: parsed.data.amount, rate: 1, rateBase: from, provider: null, retrievedAt: new Date().toISOString(), cache: "identity" });
    }

    // Check binding state before serving cache: a disabled capability is never
    // made operational by a previously cached quote.
    const { data: bindingState, error: bindingStateError } = await db.from("service_provider_bindings")
      .select("provider_key,enabled").eq("capability", "fx_rates").is("removed_at", null);
    if (bindingStateError) return respond({ error: "FX provider routing is unavailable.", code: "PROVIDER_NOT_CONFIGURED" }, 503);
    if (!bindingState?.length) return respond({ error: "No FX provider is configured.", code: "PROVIDER_NOT_CONFIGURED" }, 503);
    if (!bindingState.some(binding => binding.enabled)) {
      return respond({ error: "FX provider capability is disabled.", code: "PROVIDER_DISABLED" }, 503);
    }

    const now = new Date();
    const { data: cached, error: cacheReadError } = await db.from("platform_fx_rate_cache")
      .select("rate,provider_key,retrieved_at,expires_at")
      .eq("base_currency", from).eq("quote_currency", to).gt("expires_at", now.toISOString())
      .order("retrieved_at", { ascending: false }).limit(1).maybeSingle();
    if (cacheReadError) return respond({ error: "FX rate cache is unavailable.", code: "PROVIDER_NOT_CONFIGURED" }, 503);

    let rate = cached ? Number(cached.rate) : 0;
    let provider = cached?.provider_key ?? null;
    let retrievedAt = cached?.retrieved_at ?? null;
    const cache: "hit" | "miss" = cached ? "hit" : "miss";

    if (!cached) {
      const { data: runtimeRows, error: runtimeError } = await db.rpc("get_service_provider_routing_config" as never, {
        p_capability: "fx_rates",
      } as never) as unknown as { data: ServiceProviderRuntimeConfig[] | null; error: unknown };
      if (runtimeError) return respond({ error: "Vault-backed FX provider configuration is unavailable.", code: "PROVIDER_NOT_CONFIGURED" }, 503);
      const routedProviders = Array.isArray(runtimeRows) ? resolveServiceProviderCandidates(runtimeRows, {
        capability: "fx_rates",
        mode: allowTestProviders ? "test" : "live",
        region: countryCode,
        currency: to,
        requireHealth: true,
      }) : [];
      if (!routedProviders.length) {
        return respond({ error: "No healthy, configured FX provider is available for this region and currency.", code: "PROVIDER_NOT_CONFIGURED" }, 503);
      }

      const failures: string[] = [];
      for (const config of routedProviders) {
        try {
          const quote = await getFxQuote(config, from, to);
          if (quote.base.toUpperCase() !== from || quote.quote.toUpperCase() !== to) {
            throw new ProviderAdapterError(502, "PROVIDER_RESPONSE_INVALID");
          }
          rate = quote.rate;
          provider = quote.providerKey;
          retrievedAt = quote.fetchedAt;
          const ttlSetting = Number(config.settings.cache_ttl_seconds ?? 900);
          const ttlSeconds = Number.isFinite(ttlSetting) ? Math.min(86400, Math.max(60, Math.floor(ttlSetting))) : 900;
          const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
          const payloadHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(quote)))
            .then(bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join(""));
          const { error: cacheWriteError } = await db.from("platform_fx_rate_cache").upsert({
            base_currency: from, quote_currency: to, rate, provider_key: provider,
            retrieved_at: retrievedAt, expires_at: expiresAt, provider_payload_hash: payloadHash,
          }, { onConflict: "base_currency,quote_currency,provider_key" });
          if (cacheWriteError) console.error("fx-cache-write", cacheWriteError.message);
          break;
        } catch (error) {
          const code = error instanceof ProviderAdapterError ? error.code : "PROVIDER_UNAVAILABLE";
          failures.push(row.provider_key + ": " + code);
        }
      }
      if (!rate || !provider) {
        const disabled = failures.length === 0;
        const code = disabled ? "PROVIDER_DISABLED" : "PROVIDER_NOT_CONFIGURED";
        return respond({ error: "No valid FX quote was returned. No fallback rate was used.", code }, 503);
      }
    }

    const converted = Number((parsed.data.amount * rate).toFixed(currencyDigits(to)));
    return respond({
      country: countryCode ?? null, fromCurrency: from, toCurrency: to,
      original: parsed.data.amount, converted, rate, rateBase: from, provider,
      retrievedAt, cache, currencyDigits: currencyDigits(to),
      countryCurrency: countryRule.data ?? null,
    });
  } catch (error) {
    const code = error instanceof ProviderAdapterError
      ? error.code
      : "PROVIDER_NOT_CONFIGURED";
    console.error("convert-currency", error instanceof Error ? error.message : "Unknown FX error");
    return respond({ error: "Currency conversion is temporarily unavailable. No fallback rate was used.", code }, 503);
  }
});
