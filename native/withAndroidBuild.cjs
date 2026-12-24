const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

// RN 0.83.10 uses Foojay 0.5, which still reads JvmVendorSpec.IBM_SEMERU (removed in Gradle 9).
const withCompatibleGradle = config => withDangerousMod(config, ['android', async mod => {
  if (require('react-native/package.json').version !== '0.83.10') return mod;
  const file = join(mod.modRequest.platformProjectRoot, 'gradle/wrapper/gradle-wrapper.properties');
  const original = readFileSync(file, 'utf8');
  const updated = original.replace(
    /^(distributionUrl=https\\?:\/\/services\.gradle\.org\/distributions\/gradle-)9\.0\.0(-bin\.zip)\r?$/m,
    (_, prefix, suffix) => prefix + '8.14.3' + suffix,
  );
  if (updated !== original) {
    if (/^distributionSha256Sum\s*=/m.test(original)) {
      throw new Error('Keep your custom Gradle checksum and configure a compatible wrapper for React Native 0.83.10.');
    }
    writeFileSync(file, updated);
  }
  return mod;
}]);

// Android's emulator routes 10.0.2.2 to the developer's loopback.
const DEFAULT_LOCAL_HTTP_HOSTS = ['localhost', '127.0.0.1', '::1', '10.0.2.2'];

function withLocalNetworkSecurity(config, localHttpHosts) {
  const localName = /^(?:[a-z0-9-]+\.)+local$/i;
  const privateIp = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
  const validIpv4 = /^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/;
  for (const host of localHttpHosts) {
    if (!localName.test(host) && !(privateIp.test(host) && validIpv4.test(host) &&
        host.split('.').every(part => Number(part) <= 255))) {
      throw new Error('Android HTTP exceptions must be private IPv4 addresses or .local hostnames.');
    }
  }

  return withDangerousMod(config, ['android', async mod => {
    const destination = join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    const hosts = [...new Set([...DEFAULT_LOCAL_HTTP_HOSTS, ...localHttpHosts])];
    const domains = hosts.map(host => `    <domain includeSubdomains="false">${host}</domain>`).join('\n');
    mkdirSync(destination, { recursive: true });
    writeFileSync(join(destination, 'webview_qa_network_security.xml'), `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
${domains}
  </domain-config>
</network-security-config>
`);
    return mod;
  }]);
}

module.exports = (config, { localHttpHosts = [] } = {}) =>
  withAndroidManifest(withLocalNetworkSecurity(withCompatibleGradle(config), localHttpHosts), mod => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    app.$['android:usesCleartextTraffic'] = 'false';
    app.$['android:networkSecurityConfig'] = '@xml/webview_qa_network_security';
    return mod;
  });
