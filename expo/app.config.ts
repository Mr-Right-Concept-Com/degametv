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
  const certificatePath = process.env.DEGAME_UPDATES_CERTIFICATE_PATH?.trim();
  const keyId = process.env.DEGAME_UPDATES_KEY_ID?.trim();
  const algorithm = process.env.DEGAME_UPDATES_ALGORITHM?.trim();
  const requestedEnabled = process.env.DEGAME_OTA_ENABLED === 'true';
  // OTA is fail-closed until a transport and public verification material are
  // supplied together. The private signing key never enters the application.
  const signingConfigured = Boolean(certificatePath && keyId && algorithm);
  const otaEnabled = requestedEnabled && Boolean(configuredUrl) && signingConfigured;

  return {
    ...config,
    runtimeVersion: { policy: 'appVersion' },
    updates: {
      ...config.updates,
      enabled: otaEnabled,
      checkAutomatically: otaEnabled ? 'ON_LOAD' : 'NEVER',
      fallbackToCacheTimeout: 0,
      ...(otaEnabled && configuredUrl ? { url: configuredUrl } : {}),
      ...(otaEnabled && certificatePath ? { codeSigningCertificate: certificatePath } : {}),
      ...(otaEnabled && keyId && algorithm
        ? { codeSigningMetadata: { keyid: keyId, alg: algorithm } }
        : {}),
    },
  };
};
