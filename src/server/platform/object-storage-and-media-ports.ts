/**
 * DeGame-owned storage and media capability contracts.
 * Adapters are composed by the existing Provider Fabric; this module does not
 * create a provider registry or import a vendor SDK.
 */

export interface ObjectDescriptor {
  readonly key: string;
  readonly contentType?: string;
  readonly contentLength?: number;
  readonly etag?: string;
}

export interface ObjectStoragePort {
  put(key: string, body: ReadableStream | ArrayBuffer | Uint8Array, options?: {
    contentType?: string;
    customMetadata?: Record<string, string>;
  }): Promise<ObjectDescriptor>;
  get(key: string): Promise<{ body: ReadableStream; descriptor: ObjectDescriptor } | null>;
  delete(key: string): Promise<void>;
  head(key: string): Promise<ObjectDescriptor | null>;
}

export interface R2ObjectLike {
  readonly body: ReadableStream;
  readonly httpEtag: string;
  readonly size: number;
  readonly httpMetadata?: { contentType?: string };
  readonly customMetadata?: Record<string, string>;
}

export interface R2BucketPort {
  put(key: string, value: ReadableStream | ArrayBuffer | ArrayBufferView, options?: {
    httpMetadata?: { contentType?: string };
    customMetadata?: Record<string, string>;
  }): Promise<{ httpEtag: string; size: number } | null>;
  get(key: string): Promise<R2ObjectLike | null>;
  head(key: string): Promise<Pick<R2ObjectLike, "httpEtag" | "size" | "httpMetadata"> | null>;
  delete(key: string): Promise<void>;
}

/** Cloudflare R2 adapter; the binding is injected and never globally referenced. */
export class R2ObjectStorageAdapter implements ObjectStoragePort {
  constructor(private readonly bucket: R2BucketPort) {}

  async put(
    key: string,
    body: ReadableStream | ArrayBuffer | Uint8Array,
    options: { contentType?: string; customMetadata?: Record<string, string> } = {},
  ): Promise<ObjectDescriptor> {
    const result = await this.bucket.put(key, body, {
      httpMetadata: options.contentType ? { contentType: options.contentType } : undefined,
      customMetadata: options.customMetadata,
    });
    if (!result) throw new Error("Object storage did not confirm the write");
    return { key, etag: result.httpEtag, contentLength: result.size, contentType: options.contentType };
  }

  async get(key: string) {
    const object = await this.bucket.get(key);
    if (!object) return null;
    return {
      body: object.body,
      descriptor: {
        key,
        etag: object.httpEtag,
        contentLength: object.size,
        contentType: object.httpMetadata?.contentType,
      },
    };
  }

  async delete(key: string): Promise<void> {
    await this.bucket.delete(key);
  }

  async head(key: string): Promise<ObjectDescriptor | null> {
    const object = await this.bucket.head(key);
    return object ? {
      key,
      etag: object.httpEtag,
      contentLength: object.size,
      contentType: object.httpMetadata?.contentType,
    } : null;
  }
}

export interface MediaAssetRequest {
  readonly assetId: string;
  readonly sourceKey?: string;
  readonly contentType?: string;
  readonly metadata?: Readonly<Record<string, string>>;
}

export interface MediaPlaybackRequest {
  readonly assetId: string;
  readonly viewerId: string;
  readonly entitlementReference: string;
}

export interface MediaProviderPort {
  provisionAsset(request: MediaAssetRequest): Promise<{ providerAssetReference: string; state: string }>;
  getAssetState(providerAssetReference: string): Promise<{ state: string; playbackReady: boolean }>;
  createPlaybackAccess(request: MediaPlaybackRequest): Promise<{ playbackUrl: string; expiresAt: string }>;
  deleteAsset(providerAssetReference: string): Promise<void>;
}

export interface LiveMediaProviderPort {
  createBroadcast(input: { sessionId: string; region?: string }): Promise<{
    providerSessionReference: string;
    ingestConfiguration: Readonly<Record<string, string>>;
  }>;
  getBroadcastState(providerSessionReference: string): Promise<{ state: string }>;
  endBroadcast(providerSessionReference: string): Promise<void>;
}

/**
 * Cloudflare Stream and Cloudflare Realtime implement separate adapters for
 * these contracts. The first-party services/degame-sfu remains another
 * LiveMediaProviderPort implementation. Do not mix VOD and SFU semantics.
 */
