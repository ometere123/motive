/** Independent review and execution without the web app. Signing is delegated to the user's own `gnokey` keyring (explicitly selected key name);
 *  this package never reads, stores or prints key material and has no hosted signer. Onyx testnet only. */
import {spawnSync} from 'node:child_process';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {reviewPayment, verifyReview, requireFresh, getNativeAccount, findTransactionHeight, observeTransaction, verifyDecodedAgainstIntent, loadDeployment} from '@motive-gno/sdk';

export const ONYX_RPC = 'https://rpc.onyx.testnets.gno.land';
export type Run = (cmd: string, args: string[], input?: string) => {status: number | null; stdout: string; stderr: string};
export const realRun: Run = (cmd, args, input) => { const r = spawnSync(cmd, args, {input, encoding: 'utf8', env: {PATH: process.env.PATH, HOME: process.env.HOME}, stdio: input === undefined ? ['inherit', 'pipe', 'pipe'] : 'pipe'}); return {status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? ''}; };

export async function makeReview(input: unknown, deploymentJson: unknown) {
  const dep = loadDeployment(deploymentJson, 'onyx-1');
  return reviewPayment(input, dep);
}
export type ExecuteOptions = {review: unknown; deployment: unknown; key: string; home?: string; approve: string; gnokey?: string; passwordFromStdin?: string; run?: Run; rpc?: string};
/** Re-reviews against the live chain, refuses unless the caller approved this exact review hash, signs with the named local key, broadcasts and verifies the on-chain bytes. */
export async function execute(o: ExecuteOptions) {
  const run = o.run ?? realRun, gnokey = o.gnokey ?? 'gnokey', rpc = o.rpc ?? ONYX_RPC;
  if (rpc !== ONYX_RPC) throw new Error('Only the official Onyx RPC is allowed');
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(o.key)) throw new Error('Invalid key name');
  const dep = loadDeployment(o.deployment, 'onyx-1');
  if (!/^[0-9a-f]{64}$/.test(o.approve)) throw new Error('--approve must be the 64-hex review SHA-256 you read. Nothing was signed.');
  let review: Awaited<ReturnType<typeof verifyReview>> & {sha256: string};
  try { review = {...(await verifyReview(o.review, o.approve, dep)), sha256: o.approve}; } catch { throw new Error('The review file does not match the approved SHA-256 or was altered. Nothing was signed.'); }
  const fresh = await reviewPayment({...review.intent, network: 'onyx-1'} as never, dep);
  try { requireFresh(review as never, fresh); } catch { throw new Error('The chain moved since this review. Create a new review, read it and approve its hash. Nothing was signed.'); }
  const signer = review.intent.signer;
  const args = o.home ? ['-home', o.home] : [];
  const list = run(gnokey, ['list', ...args]);
  if (list.status !== 0 || !list.stdout.includes(signer) || !new RegExp(`(^|\\s)${o.key.replace(/[.]/g, '\\.')}(\\s|\\()`, 'm').test(list.stdout)) throw new Error('The selected key is not present in the keyring or does not control the reviewed signer. Nothing was signed.');
  const acct = await getNativeAccount('onyx-1', signer);
  if (!acct.exists || acct.sequence !== review.sequence) throw new Error('Account sequence differs from the review. Nothing was signed.');
  const dir = await mkdtemp(join(tmpdir(), 'motive-cli-')); const p = join(dir, 'tx.json');
  try {
    await writeFile(p, JSON.stringify(review.tx), {mode: 0o600});
    const sign = run(gnokey, ['sign', ...args, '-tx-path', p, '-chainid', 'onyx-1', '-account-number', acct.account ?? '', '-account-sequence', acct.sequence ?? '', ...(o.passwordFromStdin !== undefined ? ['-insecure-password-stdin'] : []), o.key], o.passwordFromStdin !== undefined ? o.passwordFromStdin + '\n' : undefined);
    if (sign.status !== 0) throw new Error('Signing failed or was cancelled; nothing was broadcast.');
    const b = run(gnokey, ['broadcast', '-remote', rpc, p]);
    const out = b.stdout + b.stderr;
    const hash = /TX HASH:\s*([A-Za-z0-9+/]{43}=)/.exec(out)?.[1];
    if (b.status !== 0 || !hash) throw new Error('Broadcast did not return a transaction hash: ' + out.split('\n').filter(l => /rror|fail/i.test(l)).slice(0, 2).join(' | '));
    return reconcile({hash, review, rpcOutput: /OK!/.test(out) ? 'OK' : 'unknown'});
  } finally { await rm(dir, {recursive: true, force: true}); }
}
/** Locate the broadcast transaction, decode the signed bytes and compare with the approved review. Produces a receipt bound to the review hash. */
export async function reconcile(o: {hash: string; review: {sha256: string; tx: unknown; intent: {signer: string}}; rpcOutput?: string}, attempts = 12) {
  let height = '';
  for (let i = 0; i < attempts; i++) { try { height = await findTransactionHeight('onyx-1', o.hash); break; } catch { await new Promise(r => setTimeout(r, 2500)); } }
  if (!height) return {status: 'unknown', reviewSha256: o.review.sha256, hash: o.hash, note: 'Not found in recent blocks yet. Run `motive observe` later; do not assume failure.'};
  const obs = await observeTransaction('onyx-1', height, o.hash);
  const v = verifyDecodedAgainstIntent(obs.transactionBase64, (({msg, fee, memo}) => ({msg, fee, memo}))(o.review.tx as {msg: unknown; fee: unknown; memo: unknown}), o.review.intent.signer, 'at-most');
  return {status: v.matches ? (obs.nodeReportedResult === 'success' ? 'confirmed' : 'failed-on-chain') : 'mismatch', reviewSha256: o.review.sha256, signer: o.review.intent.signer, hash: obs.hashBase64, height, index: obs.index,
    nodeReportedResult: obs.nodeReportedResult, signedMatchesReview: v.matches, fee: v.fee, detail: v.reason, observedAt: obs.observedAt, limitation: obs.limitation};
}
