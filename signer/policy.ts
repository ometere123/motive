/**
 * Signer policy for the dedicated Onyx release wallet. Pure decision logic plus an append-only ledger.
 * It authorizes or refuses; it never reads keys. A refusal is final: there is no override flag.
 */
import {z} from 'zod';
import {isGnoAddress} from '@motive-gno/schema';
import {canonicalJson, sha256Hex, historicalAddress, budgetUgnot, loadDeployment} from '@motive-gno/sdk';
import {readFileSync, writeFileSync, existsSync, renameSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

export const CHAIN_ID = 'onyx-1';
const coins = z.string().regex(/^(?:[1-9][0-9]{0,18}ugnot)?$/);
const msg = z.discriminatedUnion('@type', [
  z.object({'@type': z.literal('/vm.m_addpkg'), creator: z.string(), package: z.object({name: z.string(), path: z.string(), files: z.array(z.object({name: z.string(), body: z.string()})).min(1).max(8), type: z.unknown().optional()}).passthrough(), send: coins, max_deposit: coins}).strict(),
  z.object({'@type': z.literal('/vm.m_call'), caller: z.string(), pkg_path: z.string(), func: z.string(), args: z.array(z.string()).nullable().optional(), send: coins, max_deposit: coins}).strict(),
  z.object({'@type': z.literal('/bank.MsgSend'), from_address: z.string(), to_address: z.string(), amount: z.string().regex(/^[1-9][0-9]{0,18}ugnot$/)}).strict(),
]);
export const txSchema = z.object({msg: z.array(msg).min(1).max(8), fee: z.object({gas_wanted: z.string().regex(/^[1-9][0-9]{0,15}$/), gas_fee: z.string().regex(/^[1-9][0-9]{0,18}ugnot$/)}).strict(), memo: z.string().max(256), signatures: z.null().optional()}).strict();
export type Tx = z.infer<typeof txSchema>;

/** A call may attach funds only when its entry names maxSendUgnot; funded calls are additionally structurally constrained (see authorize). */
export type Allow = {calls: ReadonlyArray<{pkg: string; func: string; maxSendUgnot?: string}>; sends: ReadonlyArray<{to: string; maxUgnot: string}>};
export type Policy = {owner: string; guardPkgs?: ReadonlyArray<string>; /** Freshly observed chain height; funded calls then need a deadline in (height, height+1000]. */ observedHeight?: bigint; /** Freshly observed WUGNOT balance of the owner; baseline guards must equal it. */ observedWugnot?: bigint; remainingUgnot: bigint; allow: Allow; maxFeeUgnot: bigint};
const ugnot = (c: string) => (c ? BigInt(c.slice(0, -5)) : 0n);

export function worstCaseUgnot(tx: Tx): bigint {
  let t = ugnot(tx.fee.gas_fee);
  for (const m of tx.msg) t += m['@type'] === '/bank.MsgSend' ? ugnot(m.amount) : ugnot(m.send) + ugnot(m.max_deposit);
  return t;
}
/** gnokey omits empty args when signing; a missing, null or empty list means the same call, so digests normalize it. */
const norm = (m: Tx['msg'][number]) => (m['@type'] === '/vm.m_call' ? {...m, args: m.args ?? []} : m);
export async function txDigest(tx: Tx) { const {signatures: _s, ...b} = tx; void _s; const body = {...b, msg: b.msg.map(norm)}; return sha256Hex(canonicalJson({chainId: CHAIN_ID, tx: body})); }

export type Ledger = {version: 1; owner: string; aggregateCeilingUgnot: string; entries: Array<{digest: string; account: string; sequence: string; reservedUgnot: string; status: 'pending' | 'committed' | 'failed-charged' | 'abandoned'; hash?: string; spentUgnot?: string}>};
export const newLedger = (owner: string): Ledger => ({version: 1, owner, aggregateCeilingUgnot: budgetUgnot.remainingUpperBound, entries: []});
/** Committed/charged spend counts exactly; pending or unknown counts at its reserved maximum. */
export function committedUgnot(l: Ledger): bigint {
  return l.entries.reduce((s, e) => s + (e.status === 'abandoned' ? 0n : e.status === 'pending' ? BigInt(e.reservedUgnot) : BigInt(e.spentUgnot ?? e.reservedUgnot)), 0n);
}

export type Request = {chainId: string; account: string; sequence: string; signer: string; tx: unknown};
export type Decision = {ok: true; digest: string; reserveUgnot: string} | {ok: false; reason: string};
const no = (reason: string): Decision => ({ok: false, reason});

export async function authorize(req: Request, policy: Policy, ledger: Ledger): Promise<Decision> {
  if (req.chainId !== CHAIN_ID) return no('Only chain onyx-1 may be signed');
  if (!isGnoAddress(policy.owner) || policy.owner === historicalAddress) return no('Signer identity is not a valid fresh release address');
  if (req.signer !== policy.owner || ledger.owner !== policy.owner) return no('Signer is not the canonical release address');
  if (!/^(0|[1-9][0-9]{0,18})$/.test(req.account) || !/^(0|[1-9][0-9]{0,18})$/.test(req.sequence)) return no('Invalid account number or sequence');
  const parsed = txSchema.safeParse(req.tx);
  if (!parsed.success) return no('Transaction has unsupported fields or message types');
  const tx = parsed.data;
  const ownerPrefix = `gno.land/r/${policy.owner}/motive/`;
  for (const m of tx.msg) {
    if (m['@type'] === '/vm.m_addpkg') {
      if (m.creator !== policy.owner || !m.package.path.startsWith(ownerPrefix) || m.send) return no('Package creator, path or sent funds not allowed');
      if (/\.\.|\/\//.test(m.package.path)) return no('Unsafe package path');
    } else if (m['@type'] === '/vm.m_call') {
      if (m.caller !== policy.owner) return no('Call caller not allowed');
      const entry = policy.allow.calls.find(a => a.pkg === m.pkg_path && a.func === m.func);
      if (!entry) return no(`Call ${m.pkg_path}.${m.func} is not allowlisted`);
      if (m.send) {
        if (!entry.maxSendUgnot || !/^[1-9][0-9]{0,18}ugnot$/.test(m.send) || ugnot(m.send) > BigInt(entry.maxSendUgnot)) return no('Attached funds exceed the allowlisted amount for this call');
        if (ugnot(m.max_deposit) > 2000000n) return no('Storage deposit cap for funded calls exceeded');
        const i = tx.msg.indexOf(m), guards = policy.guardPkgs ?? [];
        const isGuard = (x: (typeof tx.msg)[number], f: (n: string) => boolean) => x['@type'] === '/vm.m_call' && guards.includes(x.pkg_path) && f(x.func);
        // Exact structure: deadline guard -> WUGNOT baseline guard -> funded call -> ... -> final WUGNOT guard as the LAST message.
        const call = (x: (typeof tx.msg)[number]) => (x['@type'] === '/vm.m_call' ? x : undefined);
        const dl = tx.msg.slice(0, i).map(call).find(x => x && guards.includes(x.pkg_path) && x.func === 'AssertDeadline');
        const base = tx.msg.slice(0, i).map(call).find(x => x && guards.includes(x.pkg_path) && x.func === 'AssertWugnotExact');
        const last = call(tx.msg[tx.msg.length - 1]!);
        if (!dl || !base) return no('Funded call needs an earlier deadline guard and a WUGNOT baseline guard');
        if (!last || !guards.includes(last.pkg_path) || last.func !== 'AssertWugnotExact' || i === tx.msg.length - 1) return no('Funded call must be followed by a final WUGNOT guard as the last message');
        const num = (v: string | undefined) => (v !== undefined && /^(0|[1-9][0-9]{0,18})$/.test(v) ? BigInt(v) : undefined);
        const [dSigner, dHeight] = dl.args ?? [], [bSigner, bOwner, bExpected] = base.args ?? [], [fSigner, fOwner, fExpected] = last.args ?? [];
        if (dSigner !== policy.owner || bSigner !== policy.owner || bOwner !== policy.owner || fSigner !== policy.owner || fOwner !== policy.owner) return no('Guards must name the release signer as both signer and owner');
        const height = num(dHeight), b0 = num(bExpected), f0 = num(fExpected);
        if (height === undefined || b0 === undefined || f0 === undefined) return no('Guard amounts or deadline are not canonical integers');
        if (policy.observedHeight !== undefined && (height <= policy.observedHeight || height > policy.observedHeight + 1000n)) return no('Deadline is outside the allowed window');
        if (f0 !== b0 + ugnot(m.send)) return no('Final WUGNOT balance must equal the observed baseline plus the attached amount');
        if (policy.observedWugnot !== undefined && b0 !== policy.observedWugnot) return no('Baseline does not match the freshly observed WUGNOT balance');
        if (tx.msg.filter(x => x['@type'] === '/vm.m_call' && x.send).length > 1) return no('Only one funded call per transaction');
      }
    } else {
      const a = policy.allow.sends.find(x => x.to === m.to_address);
      if (m.from_address !== policy.owner || !a || ugnot(m.amount) > BigInt(a.maxUgnot)) return no('Transfer recipient or amount not allowlisted');
    }
  }
  if (ugnot(tx.fee.gas_fee) > policy.maxFeeUgnot) return no('Fee exceeds the per-transaction cap');
  const digest = await txDigest(tx);
  if (ledger.entries.some(e => e.status === 'pending')) return no('An earlier submission is unreconciled; reconcile it before signing again');
  if (ledger.entries.some(e => e.status !== 'abandoned' && (e.digest === digest || (e.account === req.account && e.sequence === req.sequence)))) return no('Replay: this transaction or sequence was already used');
  const reserve = worstCaseUgnot(tx);
  if (committedUgnot(ledger) + reserve > BigInt(ledger.aggregateCeilingUgnot) || reserve > policy.remainingUgnot) return no('Aggregate Onyx budget would be exceeded');
  return {ok: true, digest, reserveUgnot: String(reserve)};
}

/** Call after signing and before broadcast: the bytes about to be sent must equal the authorized transaction. */
export async function signedMatches(signedTx: unknown, authorizedDigest: string): Promise<boolean> {
  if (typeof signedTx !== 'object' || signedTx === null) return false;
  const {signatures, ...body} = signedTx as Record<string, unknown>;
  if (!Array.isArray(signatures) || signatures.length !== 1) return false;
  const p = txSchema.safeParse({...body, signatures: null});
  return p.success && (await txDigest(p.data)) === authorizedDigest;
}

export function reserve(l: Ledger, d: Extract<Decision, {ok: true}>, account: string, sequence: string): Ledger {
  return {...l, entries: [...l.entries, {digest: d.digest, account, sequence, reservedUgnot: d.reserveUgnot, status: 'pending'}]};
}
export function reconcile(l: Ledger, digest: string, outcome: {status: 'committed' | 'failed-charged' | 'abandoned'; hash?: string; spentUgnot?: string}): Ledger {
  const e = l.entries.find(x => x.digest === digest && x.status === 'pending');
  if (!e) throw new Error('No pending entry for this digest');
  if (outcome.spentUgnot !== undefined && BigInt(outcome.spentUgnot) > BigInt(e.reservedUgnot)) throw new Error('Spend exceeds reservation; investigate before continuing');
  return {...l, entries: l.entries.map(x => x === e ? {...x, ...outcome} : x)};
}
/** Durable ledger: write to a temp file then rename, so a crash never leaves a half-written ledger. */
export function loadLedger(path: string, owner: string): Ledger {
  if (!existsSync(path)) return newLedger(owner);
  const l = JSON.parse(readFileSync(path, 'utf8')) as Ledger;
  if (l.version !== 1 || l.owner !== owner) throw new Error('Ledger belongs to a different identity');
  return l;
}
export function saveLedger(path: string, l: Ledger) {
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path + '.tmp', JSON.stringify(l, null, 2) + '\n', {mode: 0o600});
  renameSync(path + '.tmp', path);
}
export {loadDeployment};
