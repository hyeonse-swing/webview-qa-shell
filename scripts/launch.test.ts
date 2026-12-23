import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { normalizeTargetUrl } from '../native/src/targetUrl';

describe('launch URL matches the native URL field', () => {
  const dir = mkdtempSync(join(tmpdir(), 'qa-launch-'));
  const launcher = join(dir, 'scripts', 'launch.sh');
  beforeAll(() => {
    mkdirSync(join(dir, 'scripts'));
    mkdirSync(join(dir, 'native', 'src'), { recursive: true });
    copyFileSync(new URL('../native/src/targetUrl.ts', import.meta.url), join(dir, 'native', 'src', 'targetUrl.ts'));
    copyFileSync(new URL('./launch.sh', import.meta.url), launcher);
    writeFileSync(join(dir, 'scripts', 'open-ios.sh'), 'printf "%s" "$TARGET_URL"');
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it.each([
    ' localhost:8080/orders ', 'localhost:8080/cart?next=%2Fcheckout#confirm', 'LOCALHOST:8080', '10.0.2.2:8080',
    '192.168.1.42:3000', '172.31.0.1', 'example.local', '[::1]:8080',
    'stage.example.com:8443', 'http://stage.example.com', 'HTTPS://localhost:8080/A%2fb',
  ])('opens %s with the same scheme, path, and query', (url) => {
    const output = execFileSync('bash', [launcher, 'ios', url], { encoding: 'utf8' });
    expect(output.split('\n').at(-1)).toBe(normalizeTargetUrl(url));
  });

  it.each(['localhost:70000/path', 'https://', 'ftp://example.test', 'a b.com', 'http://[::12345]/'])
    ('rejects %s before selecting a platform', (url) => {
      expect(() => normalizeTargetUrl(url)).toThrow();
      for (const platform of ['ios', 'android']) {
        const run = spawnSync('bash', [launcher, platform, url], { encoding: 'utf8' });
        expect(run.status).toBe(1);
        expect(run.stdout).toBe('');
        expect(run.stderr).toMatch(/URL|port|hostname|spaces|IPv6/);
      }
    });
});
