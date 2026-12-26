import { executeCdnOperation } from "./cdn.ts";
import { ingestAnalyticsEvent } from "./analytics.ts";
import { locateIp } from "./geolocation.ts";
import { requestDrmLicense } from "./drm.ts";
import { getFxQuote } from "./fx.ts";
import { sendPush } from "./push.ts";
import { sendSms } from "./sms.ts";
import { ProviderAdapterError } from "./runtime.ts";
import type {
  ServiceProviderCapability,
  ServiceProviderRuntimeConfig,
} from "../service-provider-fabric.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function provider(capability: ServiceProviderCapability): ServiceProviderRuntimeConfig {
  return {
    id: `provider-${capability}`,
    capability,
    provider_key: "generic",
    enabled: true,
    lifecycle_state: "ENABLED",
    is_live: false,
    priority: 10,
    health_status: "healthy",
    base_url: "https://api.example.com",
    endpoints: {},
    settings: {},
    credential: "server-only-test-secret",
    webhook_secret: null,
  };
}

async function expectNotConfigured(operation: Promise<unknown>, capability: string): Promise<void> {
  try {
    await operation;
  } catch (error) {
    assert(
      error instanceof ProviderAdapterError,
      `${capability} must fail with the typed provider adapter error`,
    );
    return;
  }
  throw new Error(`${capability} must not report success without a configured operation`);
}

Deno.test("provider capability adapters fail closed when operation endpoints are absent", async () => {
  await expectNotConfigured(getFxQuote(provider("fx_rates"), "USD", "NGN"), "FX");
  await expectNotConfigured(
    executeCdnOperation(provider("cdn"), "purge", { url: "https://cdn.example.com/asset" }),
    "CDN",
  );
  await expectNotConfigured(
    requestDrmLicense(provider("drm"), { assetId: "asset-1", userId: "viewer-1" }),
    "DRM",
  );
  await expectNotConfigured(
    sendSms(provider("sms"), { to: "+2348000000000", message: "test" }, "sms-test-key"),
    "SMS",
  );
  await expectNotConfigured(
    sendPush(provider("push"), { token: "test-token", title: "test", body: "test" }, "push-test-key"),
    "push",
  );
  await expectNotConfigured(locateIp(provider("geolocation"), "203.0.113.1"), "geolocation");
  await expectNotConfigured(
    ingestAnalyticsEvent(provider("analytics"), { name: "test-event" }),
    "analytics",
  );
});
