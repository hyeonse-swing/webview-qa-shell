import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const { name, version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));
const url = 'https://registry.npmjs.org/' + name.replace('/', '%2f');
const [mode, archive] = process.argv.slice(2);
assert.equal(process.env.GITHUB_REF_NAME, 'v' + version, 'Expected a matching release tag');
const integrity = body => 'sha512-' + createHash('sha512').update(body).digest('base64');
const expected = integrity(readFileSync(archive));

async function get(suffix) {
  const response = await fetch(url + suffix, { signal: AbortSignal.timeout(20000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`npm metadata HTTP ${response.status}`);
  return response.json();
}

if (mode === 'gate') {
  const existing = await get('/' + version);
  if (existing) assert.equal(existing.dist.integrity, expected, 'Different archive already published');
  console.log('publish=' + !existing);
} else if (mode === 'verify') {
  for (let attempt = 0; ; attempt++) {
    const latest = await get('/latest');
    if (latest?.version === version) {
      assert.equal(latest.dist.integrity, expected, 'Local and public archives differ');
      assert.equal(latest.bin['webview-qa-shell'], 'cli.mjs');
      const response = await fetch(latest.dist.tarball, { signal: AbortSignal.timeout(20000) });
      if (response.ok) {
        assert.equal(integrity(Buffer.from(await response.arrayBuffer())), expected);
        console.log(`${name}@${version} matches the tag and public archive`);
        break;
      }
    }
    if (attempt >= 23) throw new Error('Could not verify npm latest and tarball');
    await wait(5000);
  }
} else {
  throw new Error('Expected gate or verify');
}
