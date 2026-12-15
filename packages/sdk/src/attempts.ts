/** Durable record of wallet authorization attempts. Stores only the reviewed (unsigned) transaction, public identifiers and state; never keys.
 *  An attempt that may have reached the chain blocks every further authorization for the same signer until it is reconciled. */
import {findTransactionHeight, getNativeAccount, getStatus, observeTransaction, type Network} from './rpc.ts';
import {verifyDecodedAgainstIntent} from './tx-decode.ts';
import {signWithAdena, type ReviewedTx, type SignOutcome} from './wallet.ts';

export type AttemptState = 'prepared' | 'requested' | 'returned' | 'rejected' | 'unknown' | 'reconciled' | 'mismatch' | 'abandoned';
export type Attempt = {
  id: string; createdAt: string; network: Network; signer: string; reviewSha256: string; kind: string;
  tx: ReviewedTx; accountNumber?: string; sequence?: string; deadline?: string; state: AttemptState; hash?: string; height?: string; note?: string; updatedAt: string;
};
export type KV = {getItem(k: string): string | null; setItem(k: string, v: string): void};
export const ATTEMPTS_KEY = 'motive.attempts.v1';
/** States in which the transaction may already be on chain, so another authorization must wait. */
/** 'mismatch' blocks too: an unrelated or different transaction hash never releases an unresolved authorization. */
export const BLOCKING: readonly AttemptState[] = ['requested', 'returned', 'unknown', 'prepared', 'mismatch'];
const MAX = 50;

export function loadAttempts(store: KV): Attempt[] {
  try {
    const v = JSON.parse(store.getItem(ATTEMPTS_KEY) ?? '[]') as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter((a): a is Attempt => !!a && typeof a === 'object' && typeof (a as Attempt).id === 'string' && typeof (a as Attempt).signer === 'string' && typeof (a as Attempt).state === 'string' && !!(a as Attempt).tx);
  } catch { return []; }
}
function save(store: KV, list: Attempt[]) { const v = JSON.stringify(list.slice(0, MAX)); store.setItem(ATTEMPTS_KEY, v); if (store.getItem(ATTEMPTS_KEY) !== v) throw new Error('Attempt storage did not persist'); }
/** True only if this device can durably store attempt records. Without it, authorization is refused rather than run unprotected. */
export function storageWorks(store: KV): boolean {
  try { const k = ATTEMPTS_KEY + '.probe', v = String(Math.random()); store.setItem(k, v); return store.getItem(k) === v; } catch { return false; }
}
/** The unresolved attempt blocking this signer, if any. */
export function blockingAttempt(store: KV, signer: string, network: Network = 'onyx-1'): Attempt | undefined {
  return loadAttempts(store).find(a => a.signer === signer && a.network === network && BLOCKING.includes(a.state));
}
export function recordAttempt(store: KV, a: Omit<Attempt, 'id' | 'createdAt' | 'updatedAt' | 'state'>): Attempt {
  const now = new Date().toISOString();
  const rec: Attempt = {...a, id: `${Date.now().toString(36)}-${a.reviewSha256.slice(0, 8)}`, createdAt: now, updatedAt: now, state: 'prepared'};
  save(store, [rec, ...loadAttempts(store)]);
  return rec;
}
export function updateAttempt(store: KV, id: string, patch: Partial<Pick<Attempt, 'state' | 'hash' | 'height' | 'note'>>): Attempt | undefined {
  const list = loadAttempts(store); const i = list.findIndex(a => a.id === id); if (i < 0) return undefined;
  list[i] = {...list[i]!, ...patch, updatedAt: new Date().toISOString()}; save(store, list); return list[i];
}
/** Explicit user decision: the wallet request is known not to have been approved. Only allowed when the on-chain sequence has not advanced. */
export async function abandonAttempt(store: KV, a: Attempt, opts: {attest?: boolean} = {}, fetcher: typeof fetch = fetch): Promise<{ok: boolean; reason: string}> {
  if (a.sequence === undefined) return {ok: false, reason: 'The account sequence was not recorded, so a lost request cannot be ruled out. Paste the transaction hash to reconcile instead.'};
  let acct; try { acct = await getNativeAccount(a.network, a.signer, fetcher); } catch (e) { return {ok: false, reason: e instanceof Error ? e.message : 'Account unavailable'}; }
  const seq = acct.exists ? (acct.sequence ?? '0') : '0';
  if (seq !== a.sequence) return {ok: false, reason: `The account sequence moved from ${a.sequence} to ${seq}: something was signed. Reconcile by transaction hash.`};
  // An unchanged sequence only shows the transaction is not yet included; it may still be signed and waiting. Release needs more than that:
  //  (a) the plan's on-chain deadline has passed, so a late inclusion would revert without effect, or
  //  (b) the user attests, in this action, that the wallet request was rejected/closed (recorded as an attestation, not proof).
  let height: bigint | undefined; try { height = BigInt((await getStatus(a.network, fetcher)).height); } catch { /* unknown height */ }
  if (a.deadline !== undefined && height !== undefined && height > BigInt(a.deadline)) {
    updateAttempt(store, a.id, {state: 'abandoned', note: `Deadline block ${a.deadline} passed (node height ${height}) with the account sequence unchanged: a late inclusion would revert without effect.`});
    return {ok: true, reason: `The plan's deadline (block ${a.deadline}) has passed and the account sequence is unchanged. A late inclusion would revert, so you may authorize again.`};
  }
  if (!opts.attest) return {ok: false, reason: a.deadline !== undefined ? `Not released: the deadline (block ${a.deadline}) has not passed yet, so the request could still be completed from the wallet. Close it in the wallet and confirm below, wait for the deadline, or reconcile by hash.` : 'Not released: this request has no on-chain deadline. An unchanged sequence does not prove it was never signed. Reconcile by hash, or confirm that you rejected/closed it in the wallet.'};
  updateAttempt(store, a.id, {state: 'abandoned', note: 'USER ATTESTATION (not proof): the user stated the wallet request was rejected or closed; the account sequence was unchanged at that time.'});
  return {ok: true, reason: 'Recorded your confirmation. This is an attestation, not proof. You may authorize again.'};
}
/** Resolve an attempt using the transaction hash: find the block, decode the signed bytes and compare them with the reviewed intent (fee may only be lower). */
export async function reconcileAttempt(store: KV, a: Attempt, hash: string, fetcher: typeof fetch = fetch): Promise<{ok: boolean; reason: string; height?: string; result?: 'success' | 'failure'}> {
  try {
    const height = await findTransactionHeight(a.network, hash, fetcher);
    const o = await observeTransaction(a.network, height, hash, fetcher);
    const v = verifyDecodedAgainstIntent(o.transactionBase64, {msg: a.tx.msg, fee: a.tx.fee, memo: a.tx.memo}, a.signer, 'at-most');
    if (!v.matches) { updateAttempt(store, a.id, {state: 'mismatch', hash, height, note: v.reason}); return {ok: false, reason: `On-chain transaction differs from the reviewed plan: ${v.reason}`, height}; }
    updateAttempt(store, a.id, {state: 'reconciled', hash, height, note: `Node reported ${o.nodeReportedResult}`});
    return {ok: true, reason: `Included at height ${height}; signed messages match the reviewed plan; node-reported result: ${o.nodeReportedResult}.`, height, result: o.nodeReportedResult as 'success' | 'failure'};
  } catch (e) { return {ok: false, reason: e instanceof Error ? e.message : 'Could not reconcile'}; }
}

/** Persist the attempt first, then ask the wallet. Refuses while an earlier attempt for the signer is unresolved (also after a page refresh).
 *  Outcome states: rejected (wallet said no), returned (wallet gave a hash), unknown (interrupted: it may have been signed). Pre-wallet refusals are not attempts. */
export async function authorizeWithAttempt(store: KV, input: {tx: ReviewedTx; signer: string; reviewSha256: string; kind: string; network?: Network; accountNumber?: string; sequence?: string; deadline?: string}, sign: typeof signWithAdena = signWithAdena): Promise<SignOutcome & {attempt?: Attempt}> {
  const network = input.network ?? 'onyx-1';
  if (!storageWorks(store)) return {ok: false, code: 'inflight', reason: 'This browser cannot store the attempt record (storage is blocked or full), so authorization is disabled: MOTIVE will not ask your wallet without durable protection against duplicate requests.'};
  const block = blockingAttempt(store, input.signer, network);
  if (block) return {ok: false, code: 'inflight', reason: `An earlier request (${block.kind}, ${block.reviewSha256.slice(0, 12)}…) is ${block.state}. Reconcile or abandon it before authorizing again; a second request was not sent.`, attempt: block};
  let rec: Attempt;
  try {
    rec = recordAttempt(store, {network, signer: input.signer, reviewSha256: input.reviewSha256, kind: input.kind, tx: input.tx, accountNumber: input.accountNumber, sequence: input.sequence, deadline: input.deadline});
    updateAttempt(store, rec.id, {state: 'requested'});
    if (loadAttempts(store).find(a => a.id === rec.id)?.state !== 'requested') throw new Error('not persisted');
  } catch { return {ok: false, code: 'inflight', reason: 'The attempt record could not be saved, so the wallet was not asked.'}; }
  const r = await sign(input.tx, input.signer);
  if (r.ok) return {...r, attempt: updateAttempt(store, rec.id, {state: r.hash ? 'returned' : 'unknown', hash: r.hash, note: r.hash ? 'Wallet returned a hash; verify it against the chain.' : 'Wallet accepted without a hash; find the transaction in Proof.'})};
  if (r.code === 'rejected' || r.code === 'no-wallet' || r.code === 'account' || r.code === 'chain' || r.code === 'signer' || r.code === 'inflight') return {...r, attempt: updateAttempt(store, rec.id, {state: 'rejected', note: r.reason})};
  return {...r, attempt: updateAttempt(store, rec.id, {state: 'unknown', note: r.reason})};
}

/** Cross-tab mutual exclusion for the whole check → record → wallet-request sequence. Uses the Web Locks API; if it is unavailable the call is refused (fail closed). */
export type LockLike<T> = {request: (name: string, opts: {ifAvailable: boolean}, cb: (l: unknown) => Promise<T | undefined>) => Promise<T | undefined>};
/** `locks` defaults to the browser's Web Locks; pass `null` to force the unavailable (fail-closed) path. */
export async function withAuthorizationLock<T>(fn: () => Promise<T>, locks: LockLike<T> | null | undefined = (globalThis as unknown as {navigator?: {locks?: never}}).navigator?.locks ?? null): Promise<{ok: true; value: T} | {ok: false; reason: string}> {
  if (!locks) return {ok: false, reason: 'This browser lacks cross-tab locking (Web Locks), so authorization is disabled to prevent simultaneous requests from several tabs.'};
  let ran = false; let value: T | undefined;
  await locks.request('motive-authorize', {ifAvailable: true}, async lock => { if (!lock) return undefined; ran = true; value = await fn(); return value; });
  return ran ? {ok: true, value: value as T} : {ok: false, reason: 'Another MOTIVE tab is authorizing a transaction right now. Finish or close that request first.'};
}
