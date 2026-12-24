import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url))).version;

function setup(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'webview-shell-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return {
    cwd,
    run: (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' }),
  };
}

test('help, version and invalid commands never create a project', t => {
  const { cwd, run } = setup(t);
  assert.equal(run('--version').stdout.trim(), version);
  assert.match(run('--help').stdout, /init <new-directory>/);
  for (const args of [['init'], ['init', '--force'], ['init', 'a', 'b'], ['install'], ['init', 'missing/child']]) {
    assert.notEqual(run(...args).status, 0);
  }
  assert.deepEqual(readdirSync(cwd), []);
});

test('create a version-matched app without installing anything or overwriting a project', t => {
  const { cwd, run } = setup(t);
  const dest = join(cwd, 'QA 앱');
  const result = run('init', 'QA 앱');
  assert.equal(result.status, 0, result.stderr);
  for (const manifest of ['package.json', 'native/package.json', 'native/app.json']) {
    const data = JSON.parse(readFileSync(join(dest, manifest)));
    assert.equal((data.expo ?? data).version, version);
  }
  for (const file of ['pnpm-lock.yaml', '.gitignore', 'native/App.tsx', 'native/metro.config.cjs', 'native/withAndroidBuild.cjs', 'scripts/android-sdk.sh', 'scripts/launch-target.sh', 'scripts/launch.sh', 'src/main.tsx']) {
    assert.equal(readFileSync(join(dest, file), 'utf8'), readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
  }
  for (const file of ['.git', '.github', '.env', '.npmrc', 'npm', 'node_modules', 'AGENTS.md', 'CLAUDE.md']) {
    assert.ok(!readdirSync(dest).includes(file));
  }
  writeFileSync(join(dest, 'package.json'), 'keep');
  assert.equal(run('init', dest).status, 1);
  assert.equal(readFileSync(join(dest, 'package.json'), 'utf8'), 'keep');
});

test('an existing directory link cannot redirect project creation', t => {
  const { cwd, run } = setup(t);
  symlinkSync(cwd, join(cwd, 'link'), 'junction');
  assert.equal(run('init', 'link').status, 1);
  assert.deepEqual(readdirSync(cwd), ['link']);
});
