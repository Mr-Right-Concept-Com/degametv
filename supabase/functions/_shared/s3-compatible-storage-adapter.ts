import { toArrayBuffer } from "./crypto.ts";

export type S3CompatibleStorageConfig = {
  endpoint: URL;
  bucket: string;
  deliveryBucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  pathStyle: boolean;
  allowedOrigins: string[];
};

export type S3CompatibleBinding = {
  provider_key: string;
  base_url: string | null;
  settings: Record<string, unknown>;
  credential: string;
};

export type StoredMultipartPart = {
  partNumber: number;
  etag: string;
  checksumSha256: string;
  size: number;
};

const encoder = new TextEncoder();
const hex = (value: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(value)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
const sha256 = async (value: string | Uint8Array) =>
  hex(await crypto.subtle.digest("SHA-256", typeof value === "string" ? encoder.encode(value) : toArrayBuffer(value)));
const hmac = async (key: Uint8Array | string, value: string) =>
  new Uint8Array(await crypto.subtle.sign(
    "HMAC",
    await crypto.subtle.importKey("raw", typeof key === "string" ? encoder.encode(key) : toArrayBuffer(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    encoder.encode(value),
  ));
const encode = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, (character) =>
  "%" + character.charCodeAt(0).toString(16).toUpperCase());
const canonicalQuery = (url: URL) => [...url.searchParams.entries()]
  .sort(([a, av], [b, bv]) => a.localeCompare(b) || av.localeCompare(bv))
  .map(([key, value]) => encode(key) + "=" + encode(value)).join("&");
const timestamp = () => new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");

export function resolveS3CompatibleStorage(binding: S3CompatibleBinding): S3CompatibleStorageConfig {
  const adapter = String(binding.settings.adapter ?? "s3_compatible").trim().toLowerCase();
  if (adapter !== "s3_compatible" && adapter !== "s3-compatible") {
    throw new Error("The configured media storage adapter is not supported.");
  }
  let secret: Record<string, unknown>;
  try {
    secret = JSON.parse(binding.credential) as Record<string, unknown>;
  } catch {
    throw new Error("The media storage Vault credential must contain accessKeyId and secretAccessKey.");
  }
  const endpoint = String(binding.base_url ?? binding.settings.endpoint ?? "");
  const bucket = String(binding.settings.quarantineBucket ?? binding.settings.bucket ?? "");
  const deliveryBucket = String(binding.settings.deliveryBucket ?? "");
  const region = String(binding.settings.region ?? "auto");
  const allowedOrigins = Array.isArray(binding.settings.allowedOrigins)
    ? binding.settings.allowedOrigins.filter((value): value is string => typeof value === "string")
    : [];
  if (!endpoint || !bucket || !deliveryBucket || bucket === deliveryBucket || !allowedOrigins.length
    || typeof secret.accessKeyId !== "string" || typeof secret.secretAccessKey !== "string") {
    throw new Error("The selected media storage binding is missing endpoint, bucket, delivery bucket, allowed origins or S3-compatible credentials.");
  }
  const parsedEndpoint = new URL(endpoint);
  if (parsedEndpoint.protocol !== "https:" || parsedEndpoint.username || parsedEndpoint.password) {
    throw new Error("The configured object storage endpoint must use HTTPS without embedded credentials.");
  }
  return {
    endpoint: parsedEndpoint,
    bucket,
    deliveryBucket,
    region,
    accessKeyId: secret.accessKeyId,
    secretAccessKey: secret.secretAccessKey,
    sessionToken: typeof secret.sessionToken === "string" ? secret.sessionToken : undefined,
    pathStyle: binding.settings.pathStyle !== false,
    allowedOrigins,
  };
}

export function s3CompatibleObjectUrl(config: S3CompatibleStorageConfig, key: string, bucket = config.bucket): URL {
  const url = new URL(config.endpoint.toString());
  if (config.pathStyle) {
    url.pathname = url.pathname.replace(/\/$/, "") + "/" + encode(bucket) + "/" + key.split("/").map(encode).join("/");
  } else {
    url.hostname = bucket + "." + url.hostname;
    url.pathname = url.pathname.replace(/\/$/, "") + "/" + key.split("/").map(encode).join("/");
  }
  return url;
}

async function signingKey(secret: string, date: string, region: string) {
  const dateKey = await hmac("AWS4" + secret, date);
  const regionKey = await hmac(dateKey, region);
  const serviceKey = await hmac(regionKey, "s3");
  return hmac(serviceKey, "aws4_request");
}

export async function s3CompatibleRequest(
  config: S3CompatibleStorageConfig,
  key: string,
  method: string,
  query: Record<string, string> = {},
  body?: string,
  headers: Record<string, string> = {},
  bucket = config.bucket,
): Promise<Response> {
  const url = s3CompatibleObjectUrl(config, key, bucket);
  for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
  const now = timestamp();
  const day = now.slice(0, 8);
  const payloadHash = await sha256(body ?? "");
  const allHeaders: Record<string, string> = {
    host: url.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": now,
    ...(config.sessionToken ? { "x-amz-security-token": config.sessionToken } : {}),
    ...headers,
  };
  const canonicalHeaders = Object.entries(allHeaders)
    .map(([name, value]) => [name.toLowerCase(), value.trim()] as const)
    .sort(([left], [right]) => left.localeCompare(right));
  const signedHeaders = canonicalHeaders.map(([name]) => name).join(";");
  const canonical = method + "\n" + url.pathname + "\n" + canonicalQuery(url) + "\n"
    + canonicalHeaders.map(([name, value]) => name + ":" + value + "\n").join("")
    + "\n" + signedHeaders + "\n" + payloadHash;
  const scope = day + "/" + config.region + "/s3/aws4_request";
  const toSign = "AWS4-HMAC-SHA256\n" + now + "\n" + scope + "\n" + await sha256(canonical);
  const signature = hex(await hmac(await signingKey(config.secretAccessKey, day, config.region), toSign));
  const authorization = "AWS4-HMAC-SHA256 Credential=" + config.accessKeyId + "/" + scope
    + ", SignedHeaders=" + signedHeaders + ", Signature=" + signature;
  return await fetch(url, {
    method,
    headers: { ...allHeaders, Authorization: authorization, ...headers },
    body: body ?? undefined,
    signal: AbortSignal.timeout(30000),
  });
}

export async function ensureS3CompatibleBucketCors(config: S3CompatibleStorageConfig, bucket: string): Promise<void> {
  const origins = config.allowedOrigins.map((origin) => "<AllowedOrigin>" + origin.replaceAll("&", "&amp;").replaceAll("<", "&lt;") + "</AllowedOrigin>").join("");
  const xml = "<CORSConfiguration><CORSRule>" + origins
    + "<AllowedMethod>GET</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedMethod>PUT</AllowedMethod>"
    + "<AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><ExposeHeader>x-amz-checksum-sha256</ExposeHeader>"
    + "<MaxAgeSeconds>86400</MaxAgeSeconds></CORSRule></CORSConfiguration>";
  const response = await s3CompatibleRequest(config, "", "PUT", { cors: "" }, xml, { "content-type": "application/xml" }, bucket);
  if (!response.ok) throw new Error("storage_bucket_cors_configuration_failed_" + response.status);
}

export async function presignS3CompatibleGet(
  config: S3CompatibleStorageConfig,
  key: string,
  bucket = config.deliveryBucket,
  expiresSeconds = 900,
): Promise<string> {
  const url = s3CompatibleObjectUrl(config, key, bucket);
  const now = timestamp();
  const day = now.slice(0, 8);
  const scope = day + "/" + config.region + "/s3/aws4_request";
  const params: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": config.accessKeyId + "/" + scope,
    "X-Amz-Date": now,
    "X-Amz-Expires": String(expiresSeconds),
    "X-Amz-SignedHeaders": "host",
  };
  if (config.sessionToken) params["X-Amz-Security-Token"] = config.sessionToken;
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const canonical = "GET\n" + url.pathname + "\n" + canonicalQuery(url) + "\nhost:" + url.host + "\n\nhost\nUNSIGNED-PAYLOAD";
  const toSign = "AWS4-HMAC-SHA256\n" + now + "\n" + scope + "\n" + await sha256(canonical);
  url.searchParams.set("X-Amz-Signature", hex(await hmac(await signingKey(config.secretAccessKey, day, config.region), toSign)));
  return url.toString();
}

export async function presignS3CompatiblePart(
  config: S3CompatibleStorageConfig,
  key: string,
  uploadId: string,
  partNumber: number,
  checksum: string,
): Promise<string> {
  const url = s3CompatibleObjectUrl(config, key);
  url.searchParams.set("partNumber", String(partNumber));
  url.searchParams.set("uploadId", uploadId);
  const now = timestamp();
  const day = now.slice(0, 8);
  const scope = day + "/" + config.region + "/s3/aws4_request";
  const params: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": config.accessKeyId + "/" + scope,
    "X-Amz-Date": now,
    "X-Amz-Expires": "900",
    "X-Amz-SignedHeaders": "host;x-amz-checksum-sha256",
  };
  if (config.sessionToken) params["X-Amz-Security-Token"] = config.sessionToken;
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const canonical = "PUT\n" + url.pathname + "\n" + canonicalQuery(url)
    + "\nhost:" + url.host + "\nx-amz-checksum-sha256:" + checksum
    + "\n\nhost;x-amz-checksum-sha256\nUNSIGNED-PAYLOAD";
  const toSign = "AWS4-HMAC-SHA256\n" + now + "\n" + scope + "\n" + await sha256(canonical);
  url.searchParams.set("X-Amz-Signature", hex(await hmac(await signingKey(config.secretAccessKey, day, config.region), toSign)));
  return url.toString();
}

function xmlValue(xml: string, tag: string) {
  return new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">").exec(xml)?.[1] ?? null;
}

export async function listS3CompatibleMultipartParts(
  config: S3CompatibleStorageConfig,
  key: string,
  uploadId: string,
): Promise<StoredMultipartPart[]> {
  const collected: StoredMultipartPart[] = [];
  let marker = 0;
  for (let page = 0; page < 10; page++) {
    const query: Record<string, string> = { uploadId, "max-parts": "1000" };
    if (marker) query["part-number-marker"] = String(marker);
    const response = await s3CompatibleRequest(config, key, "GET", query);
    if (!response.ok) throw new Error("storage_list_parts_failed_" + response.status);
    const xml = await response.text();
    const pageParts = [...xml.matchAll(/<Part>([\s\S]*?)<\/Part>/g)].map((match) => ({
      partNumber: Number(xmlValue(match[1], "PartNumber")),
      etag: (xmlValue(match[1], "ETag") ?? "").replaceAll("&quot;", "").replaceAll('"', ""),
      checksumSha256: xmlValue(match[1], "ChecksumSHA256") ?? "",
      size: Number(xmlValue(match[1], "Size") ?? 0),
    }));
    collected.push(...pageParts);
    if (xmlValue(xml, "IsTruncated") !== "true") return collected;
    const next = Number(xmlValue(xml, "NextPartNumberMarker") ?? pageParts.at(-1)?.partNumber ?? 0);
    if (!Number.isInteger(next) || next <= marker) throw new Error("storage_part_pagination_invalid");
    marker = next;
  }
  throw new Error("storage_part_count_exceeds_provider_page_limit");
}

export async function presignS3CompatibleObject(
  config: S3CompatibleStorageConfig,
  key: string,
  method: "GET" | "PUT",
  contentType?: string,
  bucket = config.bucket,
  expiresSeconds = 900,
): Promise<string> {
  const url = s3CompatibleObjectUrl(config, key, bucket);
  const now = timestamp();
  const day = now.slice(0, 8);
  const scope = day + "/" + config.region + "/s3/aws4_request";
  const signedHeaders = contentType ? "content-type;host" : "host";
  const params: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": config.accessKeyId + "/" + scope,
    "X-Amz-Date": now,
    "X-Amz-Expires": String(expiresSeconds),
    "X-Amz-SignedHeaders": signedHeaders,
  };
  if (config.sessionToken) params["X-Amz-Security-Token"] = config.sessionToken;
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const canonical = method + "\n" + url.pathname + "\n" + canonicalQuery(url) + "\n"
    + (contentType ? "content-type:" + contentType + "\n" : "")
    + "host:" + url.host + "\n\n" + signedHeaders + "\nUNSIGNED-PAYLOAD";
  const toSign = "AWS4-HMAC-SHA256\n" + now + "\n" + scope + "\n" + await sha256(canonical);
  url.searchParams.set("X-Amz-Signature", hex(await hmac(await signingKey(config.secretAccessKey, day, config.region), toSign)));
  return url.toString();
}

export type PresignedMultipartPart = {
  url: string;
  headers: Record<string, string>;
};

/** DeGame-owned object-storage port implemented by the selected protocol adapter. */
export type ObjectStorageAdapter = {
  bucket: string;
  deliveryBucket: string;
  allowedOrigins: string[];
  maxMultipartParts: number;
  initiateMultipart(key: string): Promise<Response>;
  extractMultipartUploadId(responseBody: string): string | null;
  completeMultipart(key: string, uploadId: string, manifestXml: string): Promise<Response>;
  abortMultipart(key: string, uploadId: string): Promise<Response>;
  headObject(key: string, bucket?: string): Promise<Response>;
  deleteObject(key: string, bucket?: string): Promise<Response>;
  copyObject(sourceKey: string, destinationKey: string, destinationBucket: string): Promise<Response>;
  presignRead(key: string, bucket?: string, expiresSeconds?: number): Promise<string>;
  presignWrite(key: string, contentType: string | undefined, bucket?: string, expiresSeconds?: number): Promise<string>;
  presignMultipartPart(key: string, uploadId: string, partNumber: number, checksum: string): Promise<PresignedMultipartPart>;
  listMultipartParts(key: string, uploadId: string): Promise<StoredMultipartPart[]>;
  ensureCors(bucket: string): Promise<void>;
};

export function createObjectStorageAdapter(binding: S3CompatibleBinding): ObjectStorageAdapter {
  const config = resolveS3CompatibleStorage(binding);
  return {
    bucket: config.bucket,
    deliveryBucket: config.deliveryBucket,
    allowedOrigins: config.allowedOrigins,
    maxMultipartParts: 10000,
    initiateMultipart: (key) => s3CompatibleRequest(config, key, "POST", { uploads: "" }, undefined, { "x-amz-checksum-algorithm": "SHA256" }),
    extractMultipartUploadId: (responseBody) => xmlValue(responseBody, "UploadId"),
    completeMultipart: (key, uploadId, manifestXml) => s3CompatibleRequest(config, key, "POST", { uploadId }, manifestXml, { "content-type": "application/xml" }),
    abortMultipart: (key, uploadId) => s3CompatibleRequest(config, key, "DELETE", { uploadId }),
    headObject: (key, bucket = config.bucket) => s3CompatibleRequest(config, key, "HEAD", {}, undefined, {}, bucket),
    deleteObject: (key, bucket = config.bucket) => s3CompatibleRequest(config, key, "DELETE", {}, undefined, {}, bucket),
    copyObject: (sourceKey, destinationKey, destinationBucket) =>
      s3CompatibleRequest(config, destinationKey, "PUT", {}, undefined, {
        "x-amz-copy-source": "/" + config.bucket + "/" + sourceKey,
      }, destinationBucket),
    presignRead: (key, bucket = config.deliveryBucket, expiresSeconds = 900) =>
      presignS3CompatibleGet(config, key, bucket, expiresSeconds),
    presignWrite: (key, contentType, bucket = config.bucket, expiresSeconds = 900) =>
      presignS3CompatibleObject(config, key, "PUT", contentType, bucket, expiresSeconds),
    presignMultipartPart: async (key, uploadId, partNumber, checksum) => ({
      url: await presignS3CompatiblePart(config, key, uploadId, partNumber, checksum),
      headers: { "x-amz-checksum-sha256": checksum },
    }),
    listMultipartParts: (key, uploadId) => listS3CompatibleMultipartParts(config, key, uploadId),
    ensureCors: (bucket) => ensureS3CompatibleBucketCors(config, bucket),
  };
}

export function isObjectStorageAdapterKey(value: unknown): boolean {
  return typeof value === "string" && (value.trim().toLowerCase() === "s3_compatible" || value.trim().toLowerCase() === "s3-compatible");
}
