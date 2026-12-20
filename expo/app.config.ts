import type { ExpoConfig, ConfigContext } from 'expo/config';

/**
 * DeGame-governed OTA configuration.
 *
 * OTA remains disabled unless the release environment explicitly enables it
 * and injects the selected update transport URL. No provider URL, project ID,
 * channel, token, or signing material is committed here.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const configuredUrl = process.env.DEGAME_UPDATES_URL?.trim();
  const requestedEnabled = process.env.DEGAME_OTA_ENABLED === 'true';
  const otaEnabled = requestedEnabled && Boolean(configuredUrl);

  return {
    ...config,
    runtimeVersion: { policy: 'appVersion' },
    updates: {
      ...config.updates,
      enabled: otaEnabled,
      checkAutomatically: otaEnabled ? 'ON_LOAD' : 'NEVER',
      fallbackToCacheTimeout: 0,
      ...(otaEnabled && configuredUrl ? { url: configuredUrl } : {}),
    },
  };
};
