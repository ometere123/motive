/** Durable record of wallet authorization attempts. Stores only the reviewed (unsigned) transaction, public identifiers and state; never keys.
 *  An attempt that may have reached the chain blocks every further authorization for the same signer until it is reconciled. */
import {findTransactionHeight, getNativeAccount, observeTransaction, type Network} from './rpc.ts';
import {verifyDecodedAgainstIntent} from './tx-decode.ts';
import {signWithAdena, type ReviewedTx, type SignOutcome} from './wallet.ts';

export type AttemptState = 'prepared' | 'requested' | 'returned' | 'rejected' | 'unknown' | 'reconciled' | 'mismatch' | 'abandoned';
export type Attempt = {
  id: string; createdAt: string; network: Network; signer: string; reviewSha256: string; kind: string;
  tx: ReviewedTx; accountNumber?: string; sequence?: string; state: AttemptState; hash?: string; height?: string; note?: string; updatedAt: string;
};
export type KV = {getItem(k: string): string | null; setItem(k: string, v: string): void};
export const ATTEMPTS_KEY = 'motive.attempts.v1';
/** States in which the transaction may already be on chain, so another authorization must wait. */
export const BLOCKING: readonly AttemptState[] = ['requested', 'returned', 'unknown', 'prepared'];
const MAX = 50;

export function loadAttempts(store: KV): Attempt[] {
  try {
    const v = JSON.parse(store.getItem(ATTEMPTS_KEY) ?? '[]') as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter((a): a is Attempt => !!a && typeof a === 'object' && typeof (a as Attempt).id === 'string' && typeof (a as Attempt).signer === 'string' && typeof (a as Attempt).state === 'string' && !!(a as Attempt).tx);
  } catch { return []; }
}
function save(store: KV, list: Attempt[]) { try { store.setItem(ATTEMPTS_KEY, JSON.stringify(list.slice(0, MAX))); } catch { /* storage optional */ } }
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
export async function abandonAttempt(store: KV, a: Attempt, fetcher: typeof fetch = fetch): Promise<{ok: boolean; reason: string}> {
  if (a.sequence === undefined) return {ok: false, reason: 'The account sequence was not recorded, so a lost request cannot be ruled out. Paste the transaction hash to reconcile instead.'};
  let acct; try { acct = await getNativeAccount(a.network, a.signer, fetcher); } catch (e) { return {ok: false, reason: e instanceof Error ? e.message : 'Account unavailable'}; }
  const seq = acct.exists ? (acct.sequence ?? '0') : '0';
  if (seq !== a.sequence) return {ok: false, reason: `The account sequence moved from ${a.sequence} to ${seq}: something was signed. Reconcile by transaction hash.`};
  updateAttempt(store, a.id, {state: 'abandoned', note: 'Account sequence unchanged on the node; the request is treated as not approved.'});
  return {ok: true, reason: 'Account sequence is unchanged, so no transaction was signed. You may authorize again.'};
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
export async function authorizeWithAttempt(store: KV, input: {tx: ReviewedTx; signer: string; reviewSha256: string; kind: string; network?: Network; accountNumber?: string; sequence?: string}, sign: typeof signWithAdena = signWithAdena): Promise<SignOutcome & {attempt?: Attempt}> {
  const network = input.network ?? 'onyx-1';
  const block = blockingAttempt(store, input.signer, network);
  if (block) return {ok: false, code: 'inflight', reason: `An earlier request (${block.kind}, ${block.reviewSha256.slice(0, 12)}…) is ${block.state}. Reconcile or abandon it before authorizing again; a second request was not sent.`, attempt: block};
  const rec = recordAttempt(store, {network, signer: input.signer, reviewSha256: input.reviewSha256, kind: input.kind, tx: input.tx, accountNumber: input.accountNumber, sequence: input.sequence});
  updateAttempt(store, rec.id, {state: 'requested'});
  const r = await sign(input.tx, input.signer);
  if (r.ok) return {...r, attempt: updateAttempt(store, rec.id, {state: r.hash ? 'returned' : 'unknown', hash: r.hash, note: r.hash ? 'Wallet returned a hash; verify it against the chain.' : 'Wallet accepted without a hash; find the transaction in Proof.'})};
  if (r.code === 'rejected' || r.code === 'no-wallet' || r.code === 'account' || r.code === 'chain' || r.code === 'signer' || r.code === 'inflight') return {...r, attempt: updateAttempt(store, rec.id, {state: 'rejected', note: r.reason})};
  return {...r, attempt: updateAttempt(store, rec.id, {state: 'unknown', note: r.reason})};
}
