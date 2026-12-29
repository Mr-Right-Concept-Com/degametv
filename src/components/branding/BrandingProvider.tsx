import { createContext, useContext, useEffect, useMemo, useState, startTransition, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type PlatformBranding = {
  platformName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: string;
  customDomain: string;
  supportEmail: string;
  logoUrl: string;
  logoLightUrl: string;
  markUrl: string;
  markLightUrl: string;
  faviconUrl: string;
  pwaIconUrl: string;
  socialImageUrl: string;
  liveColor: string;
  mutedColor: string;
  textColor: string;
  fontDisplayFamily: string;
  fontBodyFamily: string;
};

const defaults: PlatformBranding = {
  platformName: 'DeGame',
  tagline: 'Entertainment Without Boundaries.',
  primaryColor: '#FFB400',
  secondaryColor: '#171717',
  accentColor: '#FFB400',
  backgroundColor: '#080808',
  fontFamily: 'Poppins',
  fontDisplayFamily: 'Poppins',
  fontBodyFamily: 'Poppins',
  liveColor: '#ED1C18',
  mutedColor: '#A1A1AA',
  textColor: '#FFFFFF',
  customDomain: '',
  supportEmail: '',
  logoUrl: '/brand/degame-wordmark-on-dark.svg',
  logoLightUrl: '/brand/degame-wordmark-on-light.svg',
  markUrl: '/brand/degame-mark-on-dark.svg',
  markLightUrl: '/brand/degame-mark-on-light.svg',
  faviconUrl: '/brand/degame-favicon.svg',
  pwaIconUrl: '/brand/degame-app-icon.svg',
  socialImageUrl: '/brand/degame-app-icon.svg',
};

const Context = createContext<PlatformBranding>(defaults);
const colorPattern = /^#[0-9a-f]{6}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hostnamePattern = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeText(value: unknown, fallback: string, maxLength: number): string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength
    ? value.trim()
    : fallback;
}

function safeColor(value: unknown, fallback: string): string {
  return typeof value === 'string' && colorPattern.test(value) ? value : fallback;
}

function safeAssetUrl(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || value.length > 2048) return fallback;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : fallback;
  } catch {
    return fallback;
  }
}

function parseBranding(value: unknown, isPlatformDefault = false): PlatformBranding {
  if (!isRecord(value)) return defaults;
  const customDomain = typeof value.customDomain === 'string' &&
    hostnamePattern.test(value.customDomain.trim().toLowerCase())
    ? value.customDomain.trim().toLowerCase()
    : '';
  const supportEmail = typeof value.supportEmail === 'string' &&
    value.supportEmail.length <= 254 && emailPattern.test(value.supportEmail.trim())
    ? value.supportEmail.trim()
    : '';

  const brandColor = (raw: unknown, fallback: string, legacy: string[] = []) =>
    isPlatformDefault && typeof raw === 'string' && legacy.includes(raw.toLowerCase())
      ? fallback
      : safeColor(raw, fallback);

  const configuredPlatformName = safeText(value.platformName, defaults.platformName, 80);
  const configuredLogoUrl = safeAssetUrl(value.logoUrl, defaults.logoUrl);
  const configuredFaviconUrl = safeAssetUrl(value.faviconUrl, defaults.faviconUrl);
  const configuredPwaIconUrl = safeAssetUrl(value.pwaIconUrl, defaults.pwaIconUrl);
  const configuredLogoLightUrl = safeAssetUrl(value.logoLightUrl, defaults.logoLightUrl);
  const configuredMarkUrl = safeAssetUrl(value.markUrl, defaults.markUrl);
  const configuredMarkLightUrl = safeAssetUrl(value.markLightUrl, defaults.markLightUrl);
  const configuredSocialImageUrl = safeAssetUrl(value.socialImageUrl, defaults.socialImageUrl);

  return {
    // Normalize the legacy platform label while preserving custom white-label names.
    platformName: ['DeGameTV', 'DeGame'].includes(configuredPlatformName) ? 'DeGame' : configuredPlatformName,
    tagline: safeText(typeof value.tagline === 'string' && /^(Your experience\. Your platform\.|Your cinema\. Your premiere\.)$/i.test(value.tagline.trim()) ? defaults.tagline : value.tagline, defaults.tagline, 180),
    primaryColor: brandColor(value.primaryColor, defaults.primaryColor, ['#ed1c18', '#e8b84a']),
    secondaryColor: brandColor(value.secondaryColor, defaults.secondaryColor, ['#101820']),
    accentColor: brandColor(value.accentColor, defaults.accentColor, ['#ffffff', '#ed1c18', '#e8b84a']),
    backgroundColor: brandColor(value.backgroundColor, defaults.backgroundColor, ['#f4f5f7', '#ffffff']),
    fontFamily: safeText(typeof value.fontFamily === 'string' && value.fontFamily.toLowerCase() === 'inter' ? defaults.fontFamily : value.fontFamily, defaults.fontFamily, 80).replace(/[;{}]/g, ''),
    fontDisplayFamily: safeText(isPlatformDefault && typeof value.fontDisplayFamily === 'string' && value.fontDisplayFamily.toLowerCase() === 'inter' ? defaults.fontDisplayFamily : value.fontDisplayFamily, defaults.fontDisplayFamily, 80).replace(/[;{}]/g, ''),
    fontBodyFamily: safeText(isPlatformDefault && typeof value.fontBodyFamily === 'string' && value.fontBodyFamily.toLowerCase() === 'inter' ? defaults.fontBodyFamily : value.fontBodyFamily, defaults.fontBodyFamily, 80).replace(/[;{}]/g, ''),
    liveColor: safeColor(value.liveColor, defaults.liveColor),
    mutedColor: brandColor(value.mutedColor, defaults.mutedColor, ['#626777', '#6b7280']),
    textColor: brandColor(value.textColor, defaults.textColor, ['#17191c', '#171923', '#1f2937']),
    customDomain,
    supportEmail,
    logoUrl: /degametv/i.test(configuredLogoUrl) ? defaults.logoUrl : configuredLogoUrl,
    logoLightUrl: /degametv/i.test(configuredLogoLightUrl) ? defaults.logoLightUrl : configuredLogoLightUrl,
    markUrl: /degametv/i.test(configuredMarkUrl) || configuredMarkUrl === '/brand/platform-icon.svg' ? defaults.markUrl : configuredMarkUrl,
    markLightUrl: /degametv/i.test(configuredMarkLightUrl) ? defaults.markLightUrl : configuredMarkLightUrl,
    faviconUrl: /degametv/i.test(configuredFaviconUrl) || configuredFaviconUrl === '/brand/platform-icon.svg' ? defaults.faviconUrl : configuredFaviconUrl,
    pwaIconUrl: /degametv/i.test(configuredPwaIconUrl) || configuredPwaIconUrl === '/brand/platform-icon.svg' ? defaults.pwaIconUrl : configuredPwaIconUrl,
    socialImageUrl: /degametv/i.test(configuredSocialImageUrl) ? defaults.socialImageUrl : configuredSocialImageUrl,
  };
}

function hsl(hex: string): string {
  const raw = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(raw)) return '0 0% 0%';
  const n = Number.parseInt(raw, 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;

  if (max !== min) {
    const delta = max - min;
    saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case r: hue = (g - b) / delta + (g < b ? 6 : 0); break;
      case g: hue = (b - r) / delta + 2; break;
      default: hue = (r - g) / delta + 4;
    }
    hue /= 6;
  }

  return `${Math.round(hue * 360)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%`;
}


function contrastForeground(hex: string): string {
  const raw = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(raw)) return '0 0% 100%';
  const linearize = (channel: number) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  const red = linearize(Number.parseInt(raw.slice(0, 2), 16) / 255);
  const green = linearize(Number.parseInt(raw.slice(2, 4), 16) / 255);
  const blue = linearize(Number.parseInt(raw.slice(4, 6), 16) / 255);
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithBlack = (luminance + 0.05) / 0.05;
  return contrastWithBlack >= contrastWithWhite ? '0 0% 0%' : '0 0% 100%';
}

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [brand, setBrand] = useState<PlatformBranding>(defaults);

  useEffect(() => {
    let active = true;
    let requestId = 0;

    const load = async () => {
      const currentRequest = ++requestId;
      try {
        const { data: registry, error: registryError } = await supabase
          .from('platform_branding_registry')
          .select('brand_key, brand_config, is_public')
          .eq('is_public', true);

        if (registryError) throw registryError;
        if (!active || currentRequest !== requestId) return;
        const hostname = window.location.hostname.toLowerCase();
        const domainProfile = (registry ?? []).find(row => {
          if (row.brand_key === 'platform.default' || !isRecord(row.brand_config)) return false;
          const domains = [row.brand_config.customDomain, row.brand_config.controlDomain, row.brand_config.releaseDomain];
          return domains.some(domain => typeof domain === 'string' && domain.trim().toLowerCase() === hostname);
        });
        const defaultProfile = (registry ?? []).find(row => row.brand_key === 'platform.default');
        const selectedProfile = domainProfile ?? defaultProfile;
        if (selectedProfile?.brand_config) {
          startTransition(() => setBrand(parseBranding(selectedProfile.brand_config, selectedProfile.brand_key === 'platform.default')));
          return;
        }

        const { data, error } = await supabase
          .from('platform_settings')
          .select('setting_value')
          .eq('setting_key', 'branding')
          .maybeSingle();

        if (error) throw error;
        if (active && currentRequest === requestId && data?.setting_value) {
          startTransition(() => setBrand(parseBranding(data.setting_value, true)));
        }
      } catch (error: unknown) {
        if (active && currentRequest === requestId) {
          console.error('Unable to load public platform branding:', error);
          startTransition(() => setBrand(defaults));
        }
      }
    };

    void load();
    const channel = supabase
      .channel('platform-branding-runtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'platform_branding_registry',
      }, () => { void load(); })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'platform_settings',
        filter: 'setting_key=eq.branding',
      }, () => { void load(); })
      .subscribe();

    return () => {
      active = false;
      requestId += 1;
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const background = hsl(brand.backgroundColor);
    const secondary = hsl(brand.secondaryColor);
    const primary = hsl(brand.primaryColor);
    const accent = hsl(brand.accentColor);
    const primaryForeground = contrastForeground(brand.primaryColor);
    const accentForeground = contrastForeground(brand.accentColor);

    root.classList.add('dark');
    root.style.colorScheme = 'dark';
    root.style.setProperty('--background', background);
    root.style.setProperty('--foreground', hsl(brand.textColor));
    root.style.setProperty('--card', secondary);
    root.style.setProperty('--card-foreground', hsl(brand.textColor));
    root.style.setProperty('--popover', secondary);
    root.style.setProperty('--popover-foreground', hsl(brand.textColor));
    root.style.setProperty('--primary', primary);
    root.style.setProperty('--primary-foreground', primaryForeground);
    root.style.setProperty('--sidebar-primary-foreground', primaryForeground);
    root.style.setProperty('--secondary', secondary);
    root.style.setProperty('--secondary-foreground', hsl(brand.textColor));
    root.style.setProperty('--muted', secondary);
    root.style.setProperty('--muted-foreground', hsl(brand.mutedColor));
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-foreground', accentForeground);
    root.style.setProperty('--border', '0 0% 24%');
    root.style.setProperty('--input', '0 0% 24%');
    root.style.setProperty('--ring', primary);
    root.style.setProperty('--sidebar-background', background);
    root.style.setProperty('--sidebar-foreground', hsl(brand.textColor));
    root.style.setProperty('--sidebar-primary', primary);
    root.style.setProperty('--sidebar-accent', secondary);
    root.style.setProperty('--sidebar-accent-foreground', hsl(brand.textColor));
    root.style.setProperty('--sidebar-border', '0 0% 24%');
    root.style.setProperty('--degame-red', brand.liveColor);
    root.style.setProperty('--degame-burgundy', accent);
    root.style.setProperty('--degame-gold', accent);
    root.style.setProperty('--degame-amber', accent);
    root.style.setProperty('--degame-wine', background);
    root.style.setProperty('--degame-bronze', secondary);
    root.style.setProperty('--degame-cream', hsl(brand.textColor));
    root.style.setProperty('--degame-live', brand.liveColor);
    root.style.setProperty('--degame-muted', brand.mutedColor);
    root.style.setProperty('--degame-text', brand.textColor);
    root.style.setProperty('--degame-black', brand.backgroundColor);
    root.style.setProperty('--degame-secondary', brand.secondaryColor);
    root.style.setProperty('--font-brand', `${brand.fontBodyFamily || brand.fontFamily}, system-ui, sans-serif`);
    root.style.setProperty('--font-display', `${brand.fontDisplayFamily || brand.fontFamily}, system-ui, sans-serif`);
    document.body.style.fontFamily = 'var(--font-brand)';
    const currentTitle = document.title.trim();
    const pageTitle = currentTitle.replace(/\s+—\s+.+$/, '').trim();
    document.title = pageTitle && pageTitle !== 'Platform'
      ? pageTitle + ' — ' + brand.platformName
      : brand.platformName;
    const setMeta = (selector: string, content: string) => {
      const element = document.querySelector<HTMLMetaElement>(selector);
      if (element) element.content = content;
    };
    setMeta('meta[name="author"]', brand.platformName);
    setMeta('meta[property="og:site_name"]', brand.platformName);
    setMeta('meta[property="og:title"]', brand.platformName);
    const socialImage = brand.socialImageUrl || brand.logoUrl || brand.pwaIconUrl || brand.faviconUrl;
    setMeta('meta[property="og:image"]', socialImage);
    setMeta('meta[name="twitter:image"]', socialImage);
    setMeta('meta[name="twitter:title"]', brand.platformName);
    setMeta('meta[name="description"]', brand.tagline);
    setMeta('meta[property="og:description"]', brand.tagline);
    setMeta('meta[name="twitter:description"]', brand.tagline);
    setMeta('meta[property="og:url"]', window.location.href);
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = window.location.origin + window.location.pathname;

    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (favicon && brand.faviconUrl) favicon.href = brand.faviconUrl;
    const appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (appleIcon) appleIcon.href = brand.pwaIconUrl || brand.faviconUrl;
  }, [brand]);

  const value = useMemo(() => brand, [brand]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useBranding = () => useContext(Context);
