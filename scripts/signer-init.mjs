#!/usr/bin/env node
// Creates or restores the dedicated Onyx release key in an encrypted gnokey keybase.
//   First run:  generates the key with gnokey (seed output suppressed and discarded), exports the passphrase-
//               encrypted private-key armor to signer/keystore.armor and writes the public address to signer/address.txt.
//   Later runs: restore the keybase from signer/keystore.armor. Both need MOTIVE_KEY_PASSPHRASE (>= 24 chars) in the
//               environment; the passphrase is passed to gnokey on stdin only and never printed or written.
// Recovery for the owner: keystore.armor (public, encrypted) + the passphrase + `gnokey import`.
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync} from 'node:fs';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
const root = resolve(new URL('..', import.meta.url).pathname);
const gnokey = resolve(root, '.tools/bin/gnokey');
const pass = process.env.MOTIVE_KEY_PASSPHRASE ?? '';
const NAME = 'motive-onyx';
const home = process.env.MOTIVE_KEY_HOME ?? join(homedir(), '.motive', 'keys');
const armorPath = process.env.MOTIVE_ARMOR_PATH ?? join(root, 'signer', 'keystore.armor');
const addrPath = process.env.MOTIVE_ADDRESS_PATH ?? join(root, 'signer', 'address.txt');
if (pass.length < 24) { console.error('MOTIVE_KEY_PASSPHRASE must be set to at least 24 characters'); process.exit(1); }
mkdirSync(home, {recursive: true, mode: 0o700}); chmodSync(home, 0o700);
const run = (args, input) => spawnSync(gnokey, args, {input, encoding: 'utf8', env: {PATH: process.env.PATH, HOME: process.env.HOME}});
const address = () => { const r = run(['list', '-home', home]); const m = /motive-onyx.*?addr: (g1[0-9a-z]{38})/s.exec(r.stdout ?? ''); return m?.[1]; };
if (!address()) {
  if (existsSync(armorPath)) {
    const r = run(['import', '-home', home, '-name', NAME, '-armor-path', armorPath, '-insecure-password-stdin', '-quiet'], `${pass}\n${pass}\n${pass}\n`);
    if (r.status !== 0) { console.error('Restore failed (wrong passphrase or corrupt keystore)'); process.exit(1); }
  } else {
    const r = run(['add', '-home', home, '-nobackup', '-insecure-password-stdin', '-quiet', NAME], `${pass}\n${pass}\n`);
    if (r.status !== 0) { console.error('Key creation failed'); process.exit(1); }
    mkdirSync(join(armorPath, '..'), {recursive: true});
    const e = run(['export', '-home', home, '-key', NAME, '-output-path', armorPath, '-insecure-password-stdin', '-quiet'], `${pass}\n${pass}\n${pass}\n`);
    if (e.status !== 0 || !existsSync(armorPath)) { console.error('Export failed'); process.exit(1); }
  }
}
const a = address();
if (!a) { console.error('Key not available'); process.exit(1); }
if (!existsSync(addrPath)) writeFileSync(addrPath, a + '\n');
else if (readFileSync(addrPath, 'utf8').trim() !== a) { console.error('Restored address differs from the recorded address'); process.exit(1); }
console.log(a);
