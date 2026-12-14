#!/usr/bin/env node
// Policy-gated Onyx signer pipeline: unsigned tx -> policy authorize -> sign -> signed==authorized -> broadcast -> reconcile.
// Usage: node scripts/onyx-tx.mjs <unsigned-tx.json> <label>
// Needs MOTIVE_KEY_PASSPHRASE and the key restored by scripts/signer-init.mjs. Chain is fixed to onyx-1 (mainnet refused in policy).
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {authorize, signedMatches, reserve, reconcile, loadLedger, saveLedger, CHAIN_ID} from '../signer/policy.ts';
const root = resolve(new URL('..', import.meta.url).pathname);
const gnokey = join(root, '.tools/bin/gnokey');
const home = process.env.MOTIVE_KEY_HOME ?? join(homedir(), '.motive', 'keys');
const RPC = 'https://rpc.onyx.testnets.gno.land';
const cfg = JSON.parse(readFileSync(join(root, 'deployment/canonical.json'), 'utf8'));
const owner = cfg.canonicalAddress;
const pass = process.env.MOTIVE_KEY_PASSPHRASE ?? '';
const [txPath, label] = process.argv.slice(2);
if (!txPath || !label || pass.length < 24) { console.error('usage: onyx-tx.mjs <tx.json> <label> (+ MOTIVE_KEY_PASSPHRASE)'); process.exit(1); }
const ledgerPath = join(root, 'evidence/onyx/ledger.json');
const allow = JSON.parse(readFileSync(join(root, 'deployment/allowlist.json'), 'utf8'));
const abci = async (path, data) => { const u = new URL(RPC + '/abci_query'); u.searchParams.set('path', JSON.stringify(path)); u.searchParams.set('data', '0x' + Buffer.from(data).toString('hex')); const j = await (await fetch(u)).json(); return Buffer.from(j.result.response.ResponseBase.Data ?? '', 'base64').toString(); };
const status = await (await fetch(RPC + '/status')).json();
if (status.result.node_info.network !== CHAIN_ID) { console.error('RPC is not onyx-1'); process.exit(1); }
const acct = JSON.parse(await abci('auth/accounts/' + owner, ''));
const account = acct.BaseAccount.account_number, sequence = acct.BaseAccount.sequence;
const balBefore = BigInt(JSON.parse(await abci('bank/balances/' + owner, '')).replace('ugnot', ''));
const tx = JSON.parse(readFileSync(txPath, 'utf8'));
let ledger = loadLedger(ledgerPath, owner);
const evalInt = async e => { try { const m = /\((\d+) u?int/.exec(await abci('vm/qeval', e)); return m ? BigInt(m[1]) : undefined; } catch { return undefined; } };
const observedHeight = BigInt(status.result.sync_info.latest_block_height);
const observedWugnot = await evalInt(`gno.land/r/gnoland/wugnot.BalanceOf("${owner}")`);
const policy = {observedHeight, observedWugnot, owner, guardPkgs: [`gno.land/r/${owner}/motive/outcomes/v1`, `gno.land/r/${owner}/motive/dokimioutcomes/v1`], remainingUgnot: balBefore, allow, maxFeeUgnot: 3000000n};
const d = await authorize({chainId: CHAIN_ID, account, sequence, signer: owner, tx}, policy, ledger);
if (!d.ok) { console.error('POLICY REFUSED:', d.reason); process.exit(2); }
ledger = reserve(ledger, d, account, sequence); saveLedger(ledgerPath, ledger);
const dir = join(root, 'evidence/onyx/receipts'); mkdirSync(dir, {recursive: true});
const sp = join(dir, label + '.signed.json');
writeFileSync(sp, JSON.stringify(tx));
const run = (args, input) => spawnSync(gnokey, args, {input, encoding: 'utf8', env: {PATH: process.env.PATH, HOME: process.env.HOME}});
const s = run(['sign', '-home', home, '-tx-path', sp, '-chainid', CHAIN_ID, '-account-number', account, '-account-sequence', sequence, '-insecure-password-stdin', 'motive-onyx'], pass + '\n');
if (s.status !== 0) { ledger = reconcile(ledger, d.digest, {status: 'abandoned'}); saveLedger(ledgerPath, ledger); console.error('sign failed'); process.exit(3); }
const signed = JSON.parse(readFileSync(sp, 'utf8'));
if (!(await signedMatches(signed, d.digest))) { ledger = reconcile(ledger, d.digest, {status: 'abandoned'}); saveLedger(ledgerPath, ledger); console.error('signed bytes differ from authorized tx'); process.exit(4); }
const dry = run(['broadcast', '-dry-run', '-remote', RPC, sp]);
const dout = (dry.stdout ?? '') + (dry.stderr ?? '');
if (!process.env.EXPECT_FAIL && (dry.status !== 0 || /error|fail/i.test(dout.replace(/GAS WANTED|0 errors/g, '')) && !/OK!/.test(dout))) { ledger = reconcile(ledger, d.digest, {status: 'abandoned'}); saveLedger(ledgerPath, ledger); console.error('DRY RUN FAILED\n' + dout.slice(0, 1500)); process.exit(6); }
const b = run(['broadcast', '-remote', RPC, sp]);
const out = (b.stdout ?? '') + (b.stderr ?? '');
// Never print signatures/keys; the broadcast output carries only result text.
const hash = /TX HASH:\s+(\S+)/.exec(out)?.[1];
const ok = /OK!/.test(out);
await new Promise(r => setTimeout(r, 15000));
const balAfter = BigInt(JSON.parse(await abci('bank/balances/' + owner, '')).replace('ugnot', ''));
const spent = String(balBefore - balAfter);
const after = JSON.parse(await abci('auth/accounts/' + owner, ''));
if (ok) ledger = reconcile(ledger, d.digest, {status: 'committed', hash, spentUgnot: spent});
else if (BigInt(spent) > 0n) ledger = reconcile(ledger, d.digest, {status: 'failed-charged', hash, spentUgnot: spent});
else if (after.BaseAccount.sequence === sequence) ledger = reconcile(ledger, d.digest, {status: 'abandoned'});
else { console.error('UNKNOWN submission outcome; ledger entry stays pending. Query the chain before continuing.\n' + out.slice(0, 800)); process.exit(5); }
saveLedger(ledgerPath, ledger);
writeFileSync(join(dir, label + '.receipt.txt'), out + `\nowner=${owner}\naccount=${account}\nsequence=${sequence}\nbalanceBefore=${balBefore}\nbalanceAfter=${balAfter}\nspentUgnot=${spent}\nsequenceAfter=${after.BaseAccount.sequence}\ndigest=${d.digest}\n`);
console.log(ok ? 'COMMITTED' : 'FAILED', label, hash ?? '', 'spent', spent, 'ugnot');
if (!ok) console.log(out.slice(0, 800));
