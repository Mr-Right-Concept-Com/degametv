import {
  resolveS3CompatibleStorage,
  s3CompatibleObjectUrl,
  presignS3CompatibleGet,
  presignS3CompatiblePart,
} from "./s3-compatible-storage-adapter.ts";

const binding = {
  provider_key: "configured-storage",
  base_url: "https://objects.example.test",
  settings: {
    adapter: "s3_compatible",
    quarantineBucket: "quarantine",
    deliveryBucket: "delivery",
    region: "auto",
    allowedOrigins: ["https://degame.tv"],
    pathStyle: true,
  },
  credential: JSON.stringify({ accessKeyId: "access-key", secretAccessKey: "secret-key" }),
};

Deno.test("storage adapter validates an explicit S3-compatible protocol and separates buckets", () => {
  const config = resolveS3CompatibleStorage(binding);
  if (config.bucket !== "quarantine" || config.deliveryBucket !== "delivery" || config.region !== "auto") {
    throw new Error("Storage adapter did not normalize its configured buckets.");
  }
  let rejected = false;
  try {
    resolveS3CompatibleStorage({ ...binding, settings: { ...binding.settings, adapter: "unknown_protocol" } });
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Unknown storage protocol must fail closed.");
});

Deno.test("storage adapter builds path-style object URLs without changing the configured origin", () => {
  const config = resolveS3CompatibleStorage(binding);
  const url = s3CompatibleObjectUrl(config, "tenant/item one.mp4");
  if (url.origin !== "https://objects.example.test" || url.pathname !== "/quarantine/tenant/item%20one.mp4") {
    throw new Error("Path-style object URL was not normalized.");
  }
});

Deno.test("storage adapter signs read and multipart upload URLs", async () => {
  const config = resolveS3CompatibleStorage(binding);
  const readUrl = new URL(await presignS3CompatibleGet(config, "movie/master.mp4"));
  const partUrl = new URL(await presignS3CompatiblePart(config, "movie/master.mp4", "upload-id", 1, "Y2hlY2tzdW0="));
  if (readUrl.searchParams.get("X-Amz-Algorithm") !== "AWS4-HMAC-SHA256"
    || !readUrl.searchParams.get("X-Amz-Signature")
    || partUrl.searchParams.get("partNumber") !== "1"
    || partUrl.searchParams.get("uploadId") !== "upload-id"
    || !partUrl.searchParams.get("X-Amz-Signature")) {
    throw new Error("Storage adapter did not sign object or multipart URLs.");
  }
});
