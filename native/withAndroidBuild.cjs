const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

// RN 0.83.6 uses Foojay 0.5, which still reads JvmVendorSpec.IBM_SEMERU (removed in Gradle 9).
const withCompatibleGradle = config => withDangerousMod(config, ['android', async mod => {
  if (require('react-native/package.json').version !== '0.83.6') return mod;
  const file = join(mod.modRequest.platformProjectRoot, 'gradle/wrapper/gradle-wrapper.properties');
  const original = readFileSync(file, 'utf8');
  const updated = original.replace(
    /^(distributionUrl=https\\?:\/\/services\.gradle\.org\/distributions\/gradle-)9\.0\.0(-bin\.zip)\r?$/m,
    (_, prefix, suffix) => prefix + '8.14.3' + suffix,
  );
  if (updated !== original) {
    if (/^distributionSha256Sum\s*=/m.test(original)) {
      throw new Error('Keep your custom Gradle checksum and configure a compatible wrapper for React Native 0.83.6.');
    }
    writeFileSync(file, updated);
  }
  return mod;
}]);

// The QA shell opens local HTTP servers on the emulator and the developer's LAN.
// Expo does not copy android.usesCleartextTraffic from app.json into release builds.
module.exports = (config, { usesCleartextTraffic = false } = {}) =>
  withAndroidManifest(withCompatibleGradle(config), mod => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    app.$['android:usesCleartextTraffic'] = String(usesCleartextTraffic === true);
    return mod;
  });
