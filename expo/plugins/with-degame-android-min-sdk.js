const { withGradleProperties } = require("expo/config-plugins");

// Keep the native Android minimum compatible with the existing GPU dependency.
// This is a build constraint, not a hosting/provider choice.
const MIN_ANDROID_SDK = 26;
const PROPERTY = "android.minSdkVersion";

module.exports = function withDeGameAndroidMinSdk(config) {
  return withGradleProperties(config, (config) => {
    const existing = config.modResults.find(
      (entry) => entry.type === "property" && entry.key === PROPERTY,
    );

    if (existing) {
      const current = Number.parseInt(existing.value, 10) || 0;
      existing.value = String(Math.max(current, MIN_ANDROID_SDK));
    } else {
      config.modResults.push({
        type: "property",
        key: PROPERTY,
        value: String(MIN_ANDROID_SDK),
      });
    }

    return config;
  });
};
