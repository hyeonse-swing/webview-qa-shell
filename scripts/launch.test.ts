import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { normalizeTargetUrl } from '../native/src/targetUrl';

describe('launch URL matches the native URL field', () => {
  const dir = mkdtempSync(join(tmpdir(), 'qa-launch-'));
  const launcher = join(dir, 'scripts', 'launch.sh');
  const capturePath = join(dir, 'session-target');
  beforeAll(() => {
    mkdirSync(join(dir, 'scripts'));
    mkdirSync(join(dir, 'native', 'src'), { recursive: true });
    copyFileSync(new URL('../native/src/targetUrl.ts', import.meta.url), join(dir, 'native', 'src', 'targetUrl.ts'));
    copyFileSync(new URL('./launch.sh', import.meta.url), launcher);
    copyFileSync(new URL('./launch-target.sh', import.meta.url), join(dir, 'scripts', 'launch-target.sh'));
    const openScript = `set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
source "$ROOT_DIR/scripts/launch-target.sh"
prepare_launch_target localhost
[[ "$NODE_OPTIONS" == *--dns-result-order=ipv4first ]]
[[ -z "\${TARGET_URL:-}\${EXPO_PUBLIC_TARGET_URL:-}" && "$EXPO_NO_CLIENT_ENV_VARS" == "1" ]]
printf "%s" "$WEBVIEW_QA_LAUNCH_TARGET" > "$ROOT_DIR/session-target"`;
    writeFileSync(join(dir, 'scripts', 'open-ios.sh'), openScript);
    writeFileSync(join(dir, 'scripts', 'open-android.sh'), openScript);
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it.each([
    ' localhost:8080/orders ', 'localhost:8080/cart?next=%2Fcheckout#confirm', 'LOCALHOST:8080', '10.0.2.2:8080',
    '192.168.1.42:3000', '172.31.0.1', 'example.local', '[::1]:8080',
    'stage.example.com:8443', 'HTTPS://localhost:8080/A%2fb',
  ])('opens %s without printing it', (url) => {
    const run = spawnSync('bash', [launcher, 'ios', url], {
      encoding: 'utf8',
      env: { ...process.env, EXPO_PUBLIC_TARGET_URL: 'https://example.test/legacy' },
    });
    expect(run.stderr).toBe('');
    expect(run.status).toBe(0);
    expect(run.stdout.trim()).toBe('Platform: ios');
    expect(readFileSync(capturePath, 'utf8')).toBe(normalizeTargetUrl(url));
  });

  it.each([
    'localhost:70000/path', 'https://', 'ftp://example.test', 'a b.com', 'http://[::12345]/',
    'http://stage.example.com', 'https://user:secret@example.test/', 'https://example.test/?auth=secret',
  ])('rejects invalid or credentialed input without logging the value', (url) => {
    expect(() => normalizeTargetUrl(url)).toThrow();
    for (const platform of ['ios', 'android']) {
      const run = spawnSync('bash', [launcher, platform, url], { encoding: 'utf8' });
      expect(run.status).toBe(1);
      expect(run.stdout.trim()).toBe(`Platform: ${platform}`);
      expect(run.stderr).toMatch(/URL|port|hostname|spaces|IPv6|HTTPS/);
      expect(run.stderr).not.toContain(url);
    }
  });
});
