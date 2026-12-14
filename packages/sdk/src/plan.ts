import {z} from 'zod';
import {isGnoAddress, isRealmPath} from '@motive-gno/schema';
import {compareDecodedTransaction, transactionBodySchema, type ComparableTransaction} from './transaction-comparison.ts';

/**
 * Protected composition: guard assertions that bracket independent actions in ONE transaction.
 * A plan is only as strong as the guard realm that enforces it; this module builds and verifies
 * message lists and never signs, broadcasts or contacts a chain.
 */
const address = z.string().refine(isGnoAddress, 'Invalid Gno address checksum');
const units = z.string().regex(/^(0|[1-9][0-9]{0,18})$/);
const coin = z.string().regex(/^(?:[1-9][0-9]{0,18}ugnot)?$/);
const guardCall = z.object({func: z.string().regex(/^Assert[A-Za-z0-9_]{0,58}$/), args: z.array(z.string().max(1024)).max(16)}).strict();
const action = z.discriminatedUnion('@type', [
  z.object({'@type': z.literal('/vm.m_call'), pkg_path: z.string().refine(isRealmPath), func: z.string().regex(/^[A-Z][A-Za-z0-9_]{0,63}$/), args: z.array(z.string().max(1024)).max(32), send: coin, max_deposit: coin}).strict(),
  z.object({'@type': z.literal('/bank.MsgSend'), to_address: address, amount: z.string().regex(/^[1-9][0-9]{0,18}ugnot$/)}).strict(),
]);
export const planInputSchema = z.object({
  network: z.enum(['onyx-1', 'gnoland-1']),
  signer: address,
  guard: z.string().refine(isRealmPath, 'Invalid guard realm path'),
  before: z.array(guardCall).max(8),
  actions: z.array(action).min(1).max(16),
  after: z.array(guardCall).min(1).max(8),
  fee: z.object({gasWanted: units, gasFeeUgnot: z.string().regex(/^[1-9][0-9]{0,18}$/)}).strict(),
  memo: z.string().max(256).default(''),
}).strict();
export type PlanInput = z.input<typeof planInputSchema>;

/** Deterministic JSON: sorted object keys, no whitespace, rejects non-JSON values. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') { if (!Number.isFinite(value)) throw new Error('Non-finite number'); return JSON.stringify(value); }
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (typeof value === 'object') {
    const o = value as Record<string, unknown>;
    return '{' + Object.keys(o).sort().filter(k => o[k] !== undefined).map(k => JSON.stringify(k) + ':' + canonicalJson(o[k])).join(',') + '}';
  }
  throw new Error('Unsupported value in canonical JSON');
}
export async function sha256Hex(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

export type ProtectedPlan = Readonly<{
  version: 1;
  network: 'onyx-1' | 'gnoland-1';
  signer: string;
  guard: string;
  atomic: true;
  tx: ComparableTransaction;
  /** SHA-256 of the canonical plan: network, signer, guard, ordered messages, fee and memo. */
  digest: string;
}>;

export async function composePlan(input: unknown): Promise<ProtectedPlan> {
  const p = planInputSchema.parse(input);
  if (p.actions.some(a => a['@type'] === '/vm.m_call' && a.pkg_path === p.guard)) throw new Error('Actions may not target the guard realm');
  const guard = (g: z.infer<typeof guardCall>) => ({'@type': '/vm.m_call' as const, caller: p.signer, send: '', max_deposit: '', pkg_path: p.guard, func: g.func, args: g.args});
  const msg = [
    ...p.before.map(guard),
    ...p.actions.map(a => a['@type'] === '/bank.MsgSend'
      ? {'@type': '/bank.MsgSend' as const, from_address: p.signer, to_address: a.to_address, amount: a.amount}
      : {...a, caller: p.signer}),
    ...p.after.map(guard),
  ];
  // Reorder keys deterministically through the strict schema so signing-order bugs cannot hide.
  const tx = transactionBodySchema.parse({msg, fee: {gas_wanted: p.fee.gasWanted, gas_fee: p.fee.gasFeeUgnot + 'ugnot'}, memo: p.memo});
  const body = {version: 1 as const, network: p.network, signer: p.signer, guard: p.guard, atomic: true as const, tx};
  return Object.freeze({...body, digest: await sha256Hex(canonicalJson(body))});
}

/** Recompute the digest from the plan's own fields; rejects edited plans. */
export async function verifyPlanIntegrity(plan: ProtectedPlan): Promise<boolean> {
  const {digest, ...body} = plan;
  try {
    const rebuilt = {...body, tx: transactionBodySchema.parse(body.tx)};
    const last = rebuilt.tx.msg[rebuilt.tx.msg.length - 1];
    if (last['@type'] !== '/vm.m_call' || last.pkg_path !== plan.guard) return false; // must terminate with a guard assertion
    return digest === await sha256Hex(canonicalJson(rebuilt));
  } catch { return false; }
}

export type Verdict = 'confirmed' | 'failed-on-chain' | 'mismatch' | 'wrong-network' | 'pending';
export type Verification = {verdict: Verdict; reasons: string[]; scope: string};
const observationSchema = z.object({network: z.enum(['onyx-1', 'gnoland-1']), height: z.string(), nodeReportedResult: z.enum(['success', 'failure'])}).passthrough();

/**
 * Compare a decoded committed transaction against the plan. `decoded` must come from a decoder of
 * the transaction bytes (for example tools/txinspect); binding of bytes to decoded JSON is the
 * caller's responsibility and is NOT established here. Signature and inclusion are not proven.
 */
export async function verifyAgainstPlan(plan: ProtectedPlan, decoded: unknown, observation: unknown): Promise<Verification> {
  const scope = 'Decoded-field comparison against node-reported block data; signature, inclusion proof and decoder trust are not verified.';
  if (!(await verifyPlanIntegrity(plan))) return {verdict: 'mismatch', reasons: ['Plan was altered or does not end in a guard assertion'], scope};
  const o = observationSchema.safeParse(observation);
  if (!o.success) return {verdict: 'pending', reasons: ['No valid block observation supplied'], scope};
  if (o.data.network !== plan.network) return {verdict: 'wrong-network', reasons: [`Observed ${o.data.network}, plan is ${plan.network}`], scope};
  const cmp = compareDecodedTransaction(plan.tx, decoded, plan.signer);
  if (!cmp.matches) return {verdict: 'mismatch', reasons: [cmp.reason], scope};
  if (o.data.nodeReportedResult === 'failure') return {verdict: 'failed-on-chain', reasons: ['Transaction fields match the plan but the node reports failure; protected plans are atomic, so earlier messages did not commit'], scope};
  return {verdict: 'confirmed', reasons: ['Decoded messages equal the reviewed plan and the node reports success'], scope};
}
