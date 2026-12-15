/** User-wallet boundary. This module never holds keys; the autonomous release signer is not reachable from the browser. */
type AdenaResult = {status?: string; type?: string; message?: string; data?: {hash?: string; address?: string; chainId?: string; networkId?: string}};
type Adena = {GetAccount: () => Promise<AdenaResult>; DoContract: (req: unknown) => Promise<AdenaResult>; AddEstablish?: (name: string) => Promise<AdenaResult>; AddNetwork?: (n: unknown) => Promise<AdenaResult>; SwitchNetwork?: (id: string) => Promise<AdenaResult>; OnChangeAccount?: (cb: (a: string) => void) => unknown; OnChangeNetwork?: (cb: (n: string) => void) => unknown};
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
export type SignOutcome = {ok: true; hash?: string} | {ok: false; reason: string; code: 'no-wallet' | 'account' | 'chain' | 'signer' | 'inflight' | 'rejected' | 'interrupted'};
/** Refuses unless the wallet's active account equals the reviewed signer and the wallet is on onyx-1. */
export async function signWithAdena(tx: ReviewedTx, expectedSigner: string): Promise<SignOutcome> {
  const w = adena();
  if (!w) return {ok: false, code: 'no-wallet', reason: 'No Adena wallet detected in this browser. Use the cross-device handoff instead.'};
  let acct: AdenaResult;
  try { acct = await w.GetAccount(); } catch { return {ok: false, code: 'account', reason: 'The wallet did not return an account. Unlock it and try again.'}; }
  if (acct.data?.address !== expectedSigner) return {ok: false, code: 'account', reason: 'The wallet account differs from the reviewed signer. Switch accounts in the wallet; nothing was signed.'};
  if ((acct.data.chainId ?? acct.data.networkId) !== 'onyx-1') return {ok: false, code: 'chain', reason: 'The wallet is not on Onyx (onyx-1). Switch network in the wallet; nothing was signed.'};
  const signers = new Set(tx.msg.map(m => (m['@type'] === '/vm.m_call' ? m.caller : m.from_address)));
  if (signers.size !== 1 || !signers.has(expectedSigner)) return {ok: false, code: 'signer', reason: 'The reviewed transaction has an unexpected signer; nothing was signed.'};
  const key = JSON.stringify(tx);
  if (inflight.has(key)) return {ok: false, code: 'inflight', reason: 'A wallet request for this transaction is still unresolved. Resolve it in the wallet first; a second request was not sent.'};
  inflight.add(key);
  try {
    const r = await w.DoContract(toAdenaRequest(tx));
    if (r.status === 'failure' || r.type === 'ACCESS_DENIED' || /reject|denied|cancel/i.test(r.message ?? r.type ?? '')) return {ok: false, code: 'rejected', reason: 'The wallet request was rejected or failed. Nothing was broadcast by MOTIVE.'};
    return {ok: true, hash: r.data?.hash};
  } catch { return {ok: false, code: 'interrupted', reason: 'The wallet request was interrupted. Check Activity before retrying; do not assume it failed.'}; }
  finally { inflight.delete(key); }
}
const b64u = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export type Handoff = {signer: string; wrap: string; recipient?: string; amount?: string; reserve?: string; team?: {recipient: string; amount: string}[]; experiment?: Record<string, string>; order?: ('register' | 'wrap' | 'send')[]; network?: 'onyx-1'};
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
    if (v.network !== undefined) { if (v.network !== 'onyx-1') return undefined; out.network = 'onyx-1'; }
    if (v.order !== undefined) { if (!Array.isArray(v.order) || v.order.length < 1 || v.order.length > 3 || new Set(v.order).size !== v.order.length || !v.order.every(x => x === 'register' || x === 'wrap' || x === 'send')) return undefined; out.order = v.order as Handoff['order']; }
    if (v.experiment !== undefined) {
      const e = v.experiment as Record<string, unknown>;
      if (!e || typeof e !== 'object' || Array.isArray(e) || Object.keys(e).length > 12 || !Object.entries(e).every(([k, x]) => /^[a-z]{1,16}$/.test(k) && typeof x === 'string' && x.length <= 400 && /^[\x20-\x7e]*$/.test(x))) return undefined;
      out.experiment = e as Record<string, string>;
    }
    return out;
  } catch { return undefined; }
}

export const ONYX_NETWORK = {chainId: 'onyx-1', chainName: 'Gno.land Onyx testnet', rpcUrl: 'https://rpc.onyx.testnets.gno.land', apiUrl: 'https://rpc.onyx.testnets.gno.land', indexerUrl: ''} as const;
export type WalletState = {installed: boolean; connected: boolean; address?: string; chain?: string; onOnyx: boolean; message?: string};
const reject = (r: AdenaResult) => r.status === 'failure' || r.type === 'ACCESS_DENIED' || /reject|denied|cancel/i.test(r.message ?? r.type ?? '');
/** Read-only wallet state. Never prompts. */
export async function walletState(): Promise<WalletState> {
  const w = adena(); if (!w) return {installed: false, connected: false, onOnyx: false, message: 'Adena was not detected in this browser.'};
  try {
    const r = await w.GetAccount();
    if (reject(r) || !r.data?.address) return {installed: true, connected: false, onOnyx: false, message: 'MOTIVE is not connected to Adena yet.'};
    const chain = r.data.chainId ?? r.data.networkId;
    return {installed: true, connected: true, address: r.data.address, chain, onOnyx: chain === 'onyx-1'};
  } catch { return {installed: true, connected: false, onOnyx: false, message: 'The wallet did not answer. Unlock it and try again.'}; }
}
/** First-time connection: asks Adena to establish this site, then reads the account. */
export async function connectAdena(): Promise<WalletState> {
  const w = adena(); if (!w) return {installed: false, connected: false, onOnyx: false, message: 'Adena was not detected in this browser.'};
  if (!w.AddEstablish) return {installed: true, connected: false, onOnyx: false, message: 'This Adena version cannot establish a connection.'};
  try {
    const r = await w.AddEstablish('MOTIVE');
    if (reject(r)) return {installed: true, connected: false, onOnyx: false, message: 'The connection request was declined in the wallet. Nothing was shared.'};
  } catch { return {installed: true, connected: false, onOnyx: false, message: 'The connection request was interrupted.'}; }
  return walletState();
}
/** Adds the official Onyx network (if absent) and switches to it. Both steps are wallet-approved. */
export async function switchToOnyx(): Promise<WalletState> {
  const w = adena(); if (!w) return {installed: false, connected: false, onOnyx: false, message: 'Adena was not detected in this browser.'};
  try {
    let r = w.SwitchNetwork ? await w.SwitchNetwork(ONYX_NETWORK.chainId) : undefined;
    if ((!r || reject(r)) && w.AddNetwork) { await w.AddNetwork({...ONYX_NETWORK}); r = w.SwitchNetwork ? await w.SwitchNetwork(ONYX_NETWORK.chainId) : r; }
  } catch { return {...(await walletState()), message: 'The network change was declined or interrupted. Nothing was signed.'}; }
  const s = await walletState();
  return s.onOnyx ? s : {...s, message: 'The wallet is still not on Onyx (onyx-1). Check the RPC address in the wallet network list.'};
}
/** Subscribes to account and network changes. Returns an unsubscribe-less no-op if the wallet lacks the events. */
export function watchWallet(cb: (s: WalletState) => void): void {
  const w = adena(); if (!w) return;
  const refresh = () => { void walletState().then(cb); };
  try { w.OnChangeAccount?.(refresh); w.OnChangeNetwork?.(refresh); } catch { /* optional events */ }
}
