#!/usr/bin/env node
// Reproducible npm release for the four public packages.
//   node scripts/release-packages.mjs            dry run: build, test, pack, report what would be published
//   node scripts/release-packages.mjs --publish  publish packages whose version is not on npm yet
// Authentication: NPM_TOKEN in the environment only. It is written to a 0600 temp .npmrc outside the
// repository, passed with --userconfig, and deleted afterwards. It is never printed or packed.
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, writeFileSync, rmSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
const root = resolve(new URL('..', import.meta.url).pathname);
const publish = process.argv.includes('--publish');
const names = ['schema', 'sdk', 'cli', 'create-app'];   // dependency order
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...opts});
const meta = names.map(n => JSON.parse(readFileSync(join(root, 'packages', n, 'package.json'), 'utf8')));
const versions = new Set(meta.map(m => m.version));
if (versions.size !== 1) throw new Error('Packages must share one version: ' + [...versions]);
for (const m of meta) for (const [dep, v] of Object.entries(m.dependencies ?? {})) if (dep.startsWith('@motive-gno/') && v !== meta[0].version) throw new Error(`${m.name} must pin ${dep} to ${meta[0].version}`);

console.log('Build, test, verify in a clean directory...');
sh('npm', ['run', 'typecheck']); sh('npm', ['test']); sh('bash', ['scripts/verify-packages.sh'], {stdio: 'inherit'});

const dir = mkdtempSync(join(tmpdir(), 'motive-release-'));
const npmrc = join(dir, '.npmrc');
try {
  const token = process.env.NPM_TOKEN;
  if (publish && !token) throw new Error('NPM_TOKEN is not set');
  if (token) writeFileSync(npmrc, `//registry.npmjs.org/:_authToken=${token}\n`, {mode: 0o600});
  for (const m of meta) {
    const exists = spawnSync('npm', ['view', `${m.name}@${m.version}`, 'version'], {encoding: 'utf8'}).stdout.trim() === m.version;
    if (exists) { console.log(`${m.name}@${m.version} already published; skipping`); continue; }
    if (!publish) { console.log(`[dry run] would publish ${m.name}@${m.version}`); continue; }
    const cwd = join(root, 'packages', m.name.split('/')[1]);
    const r = spawnSync('npm', ['publish', '--access', 'public', '--userconfig', npmrc], {cwd, encoding: 'utf8'});
    const clean = s => (token ? s.split(token).join('***') : s);
    process.stdout.write(clean(r.stdout)); process.stderr.write(clean(r.stderr));
    if (r.status !== 0) throw new Error(`Publishing ${m.name} failed`);
    console.log(`published ${m.name}@${m.version}`);
  }
} finally { rmSync(dir, {recursive: true, force: true}); }
