/** Independent review and execution without the web app. Signing is delegated to the user's own `gnokey` keyring (explicitly selected key name);
 *  this package never reads, stores or prints key material and has no hosted signer. Onyx testnet only. */
import {spawnSync} from 'node:child_process';
import {mkdtemp, writeFile, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {reviewPayment, verifyReview, requireFresh, getNativeAccount, findTransactionHeight, observeTransaction, verifyDecodedAgainstIntent, canonicalJson, loadDeployment} from '@motive-gno/sdk';

/** gnokey omits empty `args`; normalise so the comparison is on meaning, not on JSON omissions. */
const norm = (t: {msg: unknown; fee: unknown; memo: unknown}) => ({msg: (t.msg as Record<string, unknown>[]).map(m => m['@type'] === '/vm.m_call' ? {...m, args: m.args ?? []} : m), fee: t.fee, memo: t.memo});
export const ONYX_RPC = 'https://rpc.onyx.testnets.gno.land';
export type Run = (cmd: string, args: string[], input?: string) => {status: number | null; stdout: string; stderr: string};
export const realRun: Run = (cmd, args, input) => { const r = spawnSync(cmd, args, {input, encoding: 'utf8', env: {PATH: process.env.PATH, HOME: process.env.HOME}, stdio: input === undefined ? ['inherit', 'pipe', 'pipe'] : 'pipe'}); return {status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? ''}; };

export async function makeReview(input: unknown, deploymentJson: unknown) {
  const dep = loadDeployment(deploymentJson, 'onyx-1');
  return reviewPayment(input, dep);
}
export type ExecuteOptions = {review: unknown; deployment: unknown; key: string; home?: string; approve: string; gnokey?: string; passwordFromStdin?: string; run?: Run; rpc?: string; recoveryPath?: string};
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
  // The key NAME must be bound to the exact reviewed signer address: parse "<n>. <name> (...) - addr: <g1...>" lines.
  const bound = list.status === 0 && list.stdout.split('\n').some(l => { const m = /^\s*\d+\.\s+(\S+)\s+\([^)]*\)\s+-\s+addr:\s+(g1[0-9a-z]{38})\b/.exec(l); return !!m && m[1] === o.key && m[2] === signer; });
  if (!bound) throw new Error('The selected key name is not bound to the reviewed signer address in this keyring. Nothing was signed.');
  const acct = await getNativeAccount('onyx-1', signer);
  if (!acct.exists || acct.sequence !== review.sequence) throw new Error('Account sequence differs from the review. Nothing was signed.');
  const dir = await mkdtemp(join(tmpdir(), 'motive-cli-')); const p = join(dir, 'tx.json');
  try {
    await writeFile(p, JSON.stringify(review.tx), {mode: 0o600});
    const sign = run(gnokey, ['sign', ...args, '-tx-path', p, '-chainid', 'onyx-1', '-account-number', acct.account ?? '', '-account-sequence', acct.sequence ?? '', ...(o.passwordFromStdin !== undefined ? ['-insecure-password-stdin'] : []), o.key], o.passwordFromStdin !== undefined ? o.passwordFromStdin + '\n' : undefined);
    if (sign.status !== 0) throw new Error('Signing failed or was cancelled; nothing was broadcast.');
    // Independently compare what was actually signed with the approved review BEFORE anything is broadcast.
    const signed = JSON.parse(await readFile(p, 'utf8')) as {msg: unknown; fee: unknown; memo: unknown; signatures?: {pub_key?: unknown; signature?: string}[] | null};
    const want = (({msg, fee, memo}) => ({msg, fee, memo}))(review.tx as {msg: unknown; fee: unknown; memo: unknown});
    if (canonicalJson(norm(signed)) !== canonicalJson(norm(want))) throw new Error('The signed transaction differs from the approved review. Nothing was broadcast.');
    if (!Array.isArray(signed.signatures) || signed.signatures.length !== 1 || !signed.signatures[0]?.signature) throw new Error('The signed transaction does not carry exactly one signature. Nothing was broadcast.');
    // Recovery record (public data only) written BEFORE broadcast so an ambiguous outcome can be resolved later without re-signing.
    const recoveryPath = o.recoveryPath ?? `motive-recovery-${review.sha256.slice(0, 12)}.json`;
    await writeFile(recoveryPath, JSON.stringify({version: 1, network: 'onyx-1', signer, reviewSha256: review.sha256, accountSequence: acct.sequence, signedTx: signed, note: 'Public data. Rebroadcasting this exact signed transaction is idempotent (same sequence). Use `motive recover` or `motive reconcile`.'}, null, 2), {mode: 0o600});
    const b = run(gnokey, ['broadcast', '-remote', rpc, p]);
    const out = b.stdout + b.stderr;
    const hash = /TX HASH:\s*([A-Za-z0-9+/]{43}=)/.exec(out)?.[1];
    if (!hash) return {status: 'ambiguous', reviewSha256: review.sha256, signer, recoveryFile: recoveryPath, note: 'Broadcast returned no transaction hash; the transaction may or may not have been accepted. Do NOT sign again. Run `motive recover --recovery ' + recoveryPath + ' --review <review.json> --approve ' + review.sha256 + '`.', detail: out.split('\n').filter(l => /rror|fail|OK/i.test(l)).slice(0, 3).join(' | ')};
    return {...(await reconcile({hash, review, rpcOutput: /OK!/.test(out) ? 'OK' : 'unknown'})), recoveryFile: recoveryPath};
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

/** Resolve an ambiguous broadcast: rebroadcast the exact recorded signed transaction (idempotent), then locate and reconcile it. Never signs. */
export async function recover(o: {recovery: unknown; review: unknown; deployment: unknown; approve: string; gnokey?: string; run?: Run; rpc?: string}) {
  const run = o.run ?? realRun, gnokey = o.gnokey ?? 'gnokey', rpc = o.rpc ?? ONYX_RPC;
  if (rpc !== ONYX_RPC) throw new Error('Only the official Onyx RPC is allowed');
  const dep = loadDeployment(o.deployment, 'onyx-1');
  const review = {...(await verifyReview(o.review, o.approve, dep)), sha256: o.approve};
  const rec = o.recovery as {reviewSha256?: string; signedTx?: {msg: unknown; fee: unknown; memo: unknown}};
  if (rec?.reviewSha256 !== o.approve || !rec.signedTx) throw new Error('Recovery record does not belong to this approved review.');
  const want = (({msg, fee, memo}) => ({msg, fee, memo}))(review.tx as {msg: unknown; fee: unknown; memo: unknown});
  if (canonicalJson(norm(rec.signedTx)) !== canonicalJson(norm(want))) throw new Error('Recovery record content differs from the approved review.');
  const dir = await mkdtemp(join(tmpdir(), 'motive-recover-')); const p = join(dir, 'tx.json');
  try {
    await writeFile(p, JSON.stringify(rec.signedTx), {mode: 0o600});
    const b = run(gnokey, ['broadcast', '-remote', rpc, p]); const out = b.stdout + b.stderr;
    const hash = /TX HASH:\s*([A-Za-z0-9+/]{43}=)/.exec(out)?.[1];
    if (!hash) return {status: 'ambiguous', reviewSha256: review.sha256, note: 'Rebroadcast returned no hash (the node may report the transaction as already included or a sequence mismatch). If it was included, run `motive reconcile` with its hash.', detail: out.split('\n').filter(l => /rror|fail|sequence|cache|OK/i.test(l)).slice(0, 3).join(' | ')};
    return reconcile({hash, review});
  } finally { await rm(dir, {recursive: true, force: true}); }
}
export async function reconcileByHash(o: {review: unknown; deployment: unknown; approve: string; hash: string}) {
  const dep = loadDeployment(o.deployment, 'onyx-1');
  return reconcile({hash: o.hash, review: {...(await verifyReview(o.review, o.approve, dep)), sha256: o.approve}});
}
