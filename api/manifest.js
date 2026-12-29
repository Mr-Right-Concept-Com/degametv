import { getPublicBrandProfiles } from "./_adapters/platform-branding.js";

const genericManifest = {
  name: "DeGame",
  short_name: "DeGame",
  description: "Entertainment Without Boundaries. Create, share, discover, experience and earn.",
  theme_color: "#FFB400",
  background_color: "#080808",
  display: "standalone",
  display_override: ["standalone", "minimal-ui"],
  orientation: "any",
  start_url: "/",
  scope: "/",
  icons: [
    { src: "/brand/degame-app-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    { src: "/brand/degame-app-icon-square.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
  ],
};

function safeText(value, fallback, maxLength) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength
    ? value.trim()
    : fallback;
}
function safeColor(value, fallback) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}
function safeAsset(value) {
  if (typeof value !== "string" || value.length > 2048) return genericManifest.icons[0].src;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ? parsed.toString() : genericManifest.icons[0].src;
  } catch {
    return genericManifest.icons[0].src;
  }
}
function chooseProfile(rows, hostname) {
  const domainProfile = rows.find(row => row?.brand_key !== "platform.default" && row?.brand_config &&
    [row.brand_config.customDomain, row.brand_config.controlDomain, row.brand_config.releaseDomain]
      .some(domain => typeof domain === "string" && domain.trim().toLowerCase() === hostname));
  return domainProfile || rows.find(row => row?.brand_key === "platform.default") || null;
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Pragma", "no-cache");
  try {
    const hostHeader = req.headers["x-forwarded-host"] || req.headers.host || "";
    const hostname = String(hostHeader).split(",")[0].trim().split(":")[0].toLowerCase();
    const profile = chooseProfile(await getPublicBrandProfiles(), hostname);
    const config = profile?.brand_config || {};
    const configuredName = safeText(config.platformName, genericManifest.name, 80);
    const platformName = configuredName === "DeGameTV" ? "DeGame" : configuredName;
    const configuredTagline = safeText(config.tagline, genericManifest.description, 180);
    const tagline = /^(Your experience\. Your platform\.|Your cinema\. Your premiere\.)$/i.test(configuredTagline) ? genericManifest.description : configuredTagline;
    const configuredIcon = safeAsset(config.pwaIconUrl || config.faviconUrl || genericManifest.icons[0].src);
    const icon = /degametv/i.test(configuredIcon) || configuredIcon === "/brand/platform-icon.svg" ? genericManifest.icons[0].src : configuredIcon;
    const extension = icon.split("?")[0].split(".").pop()?.toLowerCase();
    const type = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : extension === "jpg" || extension === "jpeg" ? "image/jpeg" : "image/svg+xml";
    const manifest = {
      ...genericManifest,
      name: platformName,
      short_name: platformName.slice(0, 12),
      description: tagline,
      theme_color: safeColor(String(config.primaryColor || "").toLowerCase() === "#ed1c18" ? genericManifest.theme_color : config.primaryColor, genericManifest.theme_color),
      background_color: safeColor(config.backgroundColor, genericManifest.background_color),
      icons: [
        { src: icon, sizes: "any", type, purpose: "any" },
        { src: icon === genericManifest.icons[0].src ? genericManifest.icons[1].src : icon, sizes: "any", type, purpose: "maskable" },
      ],
    };
    return res.status(200).end(JSON.stringify(manifest));
  } catch {
    return res.status(200).end(JSON.stringify(genericManifest));
  }
}
