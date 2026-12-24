import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n');
const version = JSON.parse(read('npm/package.json')).version;
for (const file of ['package.json', 'native/package.json', 'native/app.json']) {
  const data = JSON.parse(read(file));
  if ((data.expo ?? data).version !== version) throw new Error(`Version mismatch in ${file}`);
}
if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== 'v' + version) {
  throw new Error('Tag does not match the package version');
}

// Only ship project files listed in Git. Never walk local SDK state, credentials or build output.
const required = new Set([
  '.gitignore', 'LICENSE', 'README.md', 'README.ko.md', 'QUICKSTART-KO.md', 'SETUP-KO.md',
  'index.html', 'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'playwright.config.ts',
  'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'vite.config.ts', 'vitest.config.ts',
  'native/metro.config.cjs', 'native/app.json', 'native/package.json', 'native/tsconfig.json', 'native/App.tsx', 'native/withAndroidBuild.cjs', 'scripts/android-sdk.sh',
  'public/favicon.svg', 'scripts/doctor.sh', 'scripts/launch.sh', 'scripts/launch-target.sh', 'scripts/open-android.sh',
  'scripts/open-ios.sh', 'src/main.tsx', 'tests/qa-console.spec.ts',
]);
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0');
const files = {};
for (const file of tracked) {
  if (!required.delete(file) && !/^(src|native\/src|scripts|tests)\/[\w./-]+\.(?:tsx?|css)$/.test(file)) continue;
  if (!lstatSync(join(root, file)).isFile()) throw new Error(`Invalid template file: ${file}`);
  files[file] = read(file);
}
if (required.size) throw new Error(`Missing template files: ${[...required].join(', ')}`);
writeFileSync(join(root, 'npm/template.json'), JSON.stringify(files) + '\n');
writeFileSync(join(root, 'npm/LICENSE'), files.LICENSE);
