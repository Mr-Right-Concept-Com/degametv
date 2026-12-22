/**
 * DeGame-owned storage and media capability contracts.
 *
 * Runtime adapters are registered into the EXISTING service-provider-fabric
 * adapter Map using its canonical service_provider_bindings runtime config.
 * This module intentionally owns no registry and implements no vendor API.
 */
import type {
  ServiceCapabilityAdapter,
  ServiceProviderCapability,
  ServiceProviderRuntimeConfig,
} from "../../../supabase/functions/_shared/service-provider-fabric";

export interface ObjectDescriptor {
  readonly key: string;
  readonly contentType?: string;
  readonly contentLength?: number;
  readonly etag?: string;
}
export interface ObjectStoragePort {
  put(key: string, body: ReadableStream | ArrayBuffer | Uint8Array, options?: { contentType?: string; customMetadata?: Record<string, string> }): Promise<ObjectDescriptor>;
  get(key: string): Promise<{ body: ReadableStream; descriptor: ObjectDescriptor } | null>;
  delete(key: string): Promise<void>;
  head(key: string): Promise<ObjectDescriptor | null>;
}
export interface R2ObjectLike {
  readonly body: ReadableStream; readonly httpEtag: string; readonly size: number;
  readonly httpMetadata?: { contentType?: string }; readonly customMetadata?: Record<string, string>;
}
export interface R2BucketPort {
  put(key: string, value: ReadableStream | ArrayBuffer | ArrayBufferView, options?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> }): Promise<{ httpEtag: string; size: number } | null>;
  get(key: string): Promise<R2ObjectLike | null>;
  head(key: string): Promise<Pick<R2ObjectLike, "httpEtag" | "size" | "httpMetadata"> | null>;
  delete(key: string): Promise<void>;
}
export class R2ObjectStorageAdapter implements ObjectStoragePort {
  constructor(private readonly bucket: R2BucketPort) {}
  async put(key: string, body: ReadableStream | ArrayBuffer | Uint8Array, options: { contentType?: string; customMetadata?: Record<string, string> } = {}): Promise<ObjectDescriptor> {
    const result = await this.bucket.put(key, body, { httpMetadata: options.contentType ? { contentType: options.contentType } : undefined, customMetadata: options.customMetadata });
    if (!result) throw new Error("Object storage did not confirm the write");
    return { key, etag: result.httpEtag, contentLength: result.size, contentType: options.contentType };
  }
  async get(key: string) {
    const object = await this.bucket.get(key);
    return object ? { body: object.body, descriptor: { key, etag: object.httpEtag, contentLength: object.size, contentType: object.httpMetadata?.contentType } } : null;
  }
  async delete(key: string): Promise<void> { await this.bucket.delete(key); }
  async head(key: string): Promise<ObjectDescriptor | null> {
    const object = await this.bucket.head(key);
    return object ? { key, etag: object.httpEtag, contentLength: object.size, contentType: object.httpMetadata?.contentType } : null;
  }
}
export interface MediaAssetRequest { readonly assetId: string; readonly sourceKey?: string; readonly contentType?: string; readonly metadata?: Readonly<Record<string, string>> }
export interface MediaPlaybackRequest { readonly assetId: string; readonly viewerId: string; readonly entitlementReference: string }
export interface MediaProviderPort {
  provisionAsset(request: MediaAssetRequest): Promise<{ providerAssetReference: string; state: string }>;
  getAssetState(providerAssetReference: string): Promise<{ state: string; playbackReady: boolean }>;
  createPlaybackAccess(request: MediaPlaybackRequest): Promise<{ playbackUrl: string; expiresAt: string }>;
  deleteAsset(providerAssetReference: string): Promise<void>;
}
export interface LiveMediaProviderPort {
  createBroadcast(input: { sessionId: string; region?: string }): Promise<{ providerSessionReference: string; ingestConfiguration: Readonly<Record<string, string>> }>;
  getBroadcastState(providerSessionReference: string): Promise<{ state: string }>;
  endBroadcast(providerSessionReference: string): Promise<void>;
}

/** Capability contracts supported by these ports in the canonical fabric. */
export type MediaProviderCapability = Extract<ServiceProviderCapability, "storage" | "media_storage" | "video_delivery" | "live_streaming">;
export type ExistingProviderAdapterRegistry = Map<string, ServiceCapabilityAdapter<unknown, unknown>>;

/**
 * Add adapters to the fabric's already-owned Map. The caller passes the same
 * registry used by routeServiceProvider; keys and identity must match the
 * canonical capability:provider_key convention. This function creates no Map.
 */
export function registerMediaAdapters(
  existingRegistry: ExistingProviderAdapterRegistry,
  adapters: readonly ServiceCapabilityAdapter<unknown, unknown>[],
): void {
  const allowed = new Set<MediaProviderCapability>(["storage", "media_storage", "video_delivery", "live_streaming"]);
  for (const adapter of adapters) {
    if (!allowed.has(adapter.capability as MediaProviderCapability)) throw new Error("Adapter capability is not owned by storage/media ports");
    const key = adapter.capability + ":" + adapter.providerKey;
    const existing = existingRegistry.get(key);
    if (existing && existing !== adapter) throw new Error("A different adapter is already registered for " + key);
    existingRegistry.set(key, adapter);
  }
}

/** Validate the runtime row came from the canonical provider control plane. */
export function assertMediaProviderBinding(config: ServiceProviderRuntimeConfig, expected: MediaProviderCapability): void {
  if (config.capability !== expected) throw new Error("Provider binding capability mismatch");
  if (!config.enabled || !config.credential.trim() || !config.base_url || config.health_status !== "healthy") {
    throw new Error("Media provider binding is not eligible for routing");
  }
}

/**
 * Stream, Realtime and services/degame-sfu must supply separate adapters.
 * No provider is instantiated or marked operational by this contract module.
 */
