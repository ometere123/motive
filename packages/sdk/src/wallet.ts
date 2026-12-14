/** User-wallet boundary. This module never holds keys; the autonomous release signer is not reachable from the browser. */
type AdenaResult = {status?: string; type?: string; message?: string; data?: {hash?: string; address?: string; chainId?: string; networkId?: string}};
type Adena = {GetAccount: () => Promise<AdenaResult>; DoContract: (req: unknown) => Promise<AdenaResult>};
export const adena = (): Adena | undefined => ((globalThis as unknown as {window?: {adena?: Adena}}).window?.adena);
type Msg = {'@type': '/vm.m_call'; caller: string; send: string; pkg_path: string; func: string; args: string[] | null; max_deposit: string} | {'@type': '/bank.MsgSend'; from_address: string; to_address: string; amount: string};
export type ReviewedTx = {msg: Msg[]; fee: {gas_wanted: string; gas_fee: string}; memo: string};
/** Converts the exact reviewed transaction into Adena's request shape. Nothing is added, removed or reordered. */
export function toAdenaRequest(tx: ReviewedTx) {
  return {
    messages: tx.msg.map(m => m['@type'] === '/vm.m_call'
      ? {type: '/vm.m_call', value: {caller: m.caller, send: m.send, pkg_path: m.pkg_path, func: m.func, args: m.args ?? [], max_deposit: m.max_deposit}}
      : {type: '/bank.MsgSend', value: {from_address: m.from_address, to_address: m.to_address, amount: m.amount}}),
    gasFee: Number(tx.fee.gas_fee.replace('ugnot', '')), gasWanted: Number(tx.fee.gas_wanted), memo: tx.memo,
  };
}
const inflight = new Set<string>();
/** True while a wallet request for this exact transaction is unresolved. A second authorization is refused, never queued. */
export const isPending = (tx: ReviewedTx) => inflight.has(JSON.stringify(tx));
export type SignOutcome = {ok: true; hash?: string} | {ok: false; reason: string};
/** Refuses unless the wallet's active account equals the reviewed signer and the wallet is on onyx-1. */
export async function signWithAdena(tx: ReviewedTx, expectedSigner: string): Promise<SignOutcome> {
  const w = adena();
  if (!w) return {ok: false, reason: 'No Adena wallet detected in this browser. Use the cross-device handoff instead.'};
  let acct: AdenaResult;
  try { acct = await w.GetAccount(); } catch { return {ok: false, reason: 'The wallet did not return an account. Unlock it and try again.'}; }
  if (acct.data?.address !== expectedSigner) return {ok: false, reason: 'The wallet account differs from the reviewed signer. Switch accounts in the wallet; nothing was signed.'};
  if ((acct.data.chainId ?? acct.data.networkId) !== 'onyx-1') return {ok: false, reason: 'The wallet is not on Onyx (onyx-1). Switch network in the wallet; nothing was signed.'};
  const signers = new Set(tx.msg.map(m => (m['@type'] === '/vm.m_call' ? m.caller : m.from_address)));
  if (signers.size !== 1 || !signers.has(expectedSigner)) return {ok: false, reason: 'The reviewed transaction has an unexpected signer; nothing was signed.'};
  const key = JSON.stringify(tx);
  if (inflight.has(key)) return {ok: false, reason: 'A wallet request for this transaction is still unresolved. Resolve it in the wallet first; a second request was not sent.'};
  inflight.add(key);
  try {
    const r = await w.DoContract(toAdenaRequest(tx));
    if (r.status === 'failure' || r.type === 'ACCESS_DENIED' || /reject|denied|cancel/i.test(r.message ?? r.type ?? '')) return {ok: false, reason: 'The wallet request was rejected or failed. Nothing was broadcast by MOTIVE.'};
    return {ok: true, hash: r.data?.hash};
  } catch { return {ok: false, reason: 'The wallet request was interrupted. Check Activity before retrying; do not assume it failed.'}; }
  finally { inflight.delete(key); }
}
const b64u = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export type Handoff = {signer: string; wrap: string; recipient?: string; amount?: string; reserve?: string; team?: {recipient: string; amount: string}[]};
/** The handoff lives in the URL fragment, which browsers never send to a server. It carries an unsigned intent only; the receiving device always recomputes a fresh review. */
export function encodeHandoff(h: Handoff, origin: string) { return `${origin}/compose#handoff=${b64u(JSON.stringify(h))}`; }
export function decodeHandoff(hash: string): Handoff | undefined {
  const m = /^#handoff=([A-Za-z0-9_-]{1,4000})$/.exec(hash); if (!m) return undefined;
  try {
    const v = JSON.parse(unb64u(m[1]!)) as Record<string, unknown>;
    const num = (x: unknown) => typeof x === 'string' && /^(0|[1-9][0-9]{0,18})$/.test(x);
    const addr = (x: unknown) => typeof x === 'string' && /^g1[0-9a-z]{38}$/.test(x);
    if (!addr(v.signer) || !num(v.wrap)) return undefined;
    const out: Handoff = {signer: v.signer as string, wrap: v.wrap as string};
    if (v.recipient !== undefined) { if (!addr(v.recipient) || !num(v.amount)) return undefined; out.recipient = v.recipient as string; out.amount = v.amount as string; }
    if (v.reserve !== undefined) { if (!num(v.reserve)) return undefined; out.reserve = v.reserve as string; }
    if (v.team !== undefined) { if (!Array.isArray(v.team) || v.team.length > 3 || !v.team.every((t: {recipient?: unknown; amount?: unknown}) => addr(t?.recipient) && num(t?.amount))) return undefined; out.team = v.team as Handoff['team']; }
    return out;
  } catch { return undefined; }
}
