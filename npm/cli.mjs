#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const { version } = read('./package.json');
const usage = `WebView QA Shell ${version}
Usage: webview-qa-shell init <new-directory>

Create an Expo WebView project and a web QA console in a new directory.
The parent directory must exist. No installation or emulator starts during init.
Options: --help, --version`;

function init(name) {
  const files = read('./template.json');
  for (const file of Object.keys(files)) {
    if (file.split('/').some(part => !part || part === '.' || part === '..' || /[\\:\0]/.test(part))) {
      throw new Error('Invalid template path');
    }
  }
  const destination = resolve(name);
  try {
    mkdirSync(destination);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Destination already exists. Choose a new directory.');
    if (error.code === 'ENOENT') throw new Error('Parent directory does not exist.');
    throw error;
  }
  for (const [file, content] of Object.entries(files)) {
    const path = join(destination, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, { flag: 'wx', mode: file.endsWith('.sh') ? 0o755 : 0o644 });
  }
  console.log(`Created WebView QA Shell ${version} in ${destination}
Open that directory and run:
  pnpm install --frozen-lockfile
  pnpm run doctor

With Xcode or an Android emulator set up, choose a platform:
  pnpm --silent launch:ios https://example.com
  pnpm --silent launch:android https://example.com

See README.md or QUICKSTART-KO.md for setup and the optional web console.`);
}

const args = process.argv.slice(2);
if (!args.length || (args.length === 1 && ['--help', '-h'].includes(args[0]))) {
  console.log(usage);
} else if (args.length === 1 && ['--version', '-v'].includes(args[0])) {
  console.log(version);
} else if (args.length === 2 && args[0] === 'init' && args[1].trim() && !args[1].startsWith('-')) {
  try {
    init(args[1]);
  } catch (error) {
    console.error(`webview-qa-shell: ${error.message}`);
    process.exitCode = 1;
  }
} else {
  console.error(usage);
  process.exitCode = 1;
}
