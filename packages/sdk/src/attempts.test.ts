import {describe, expect, it} from 'vitest';
import {withAuthorizationLock, storageWorks, authorizeWithAttempt, blockingAttempt, loadAttempts, updateAttempt, abandonAttempt, type KV} from './attempts.ts';
import {decodeHandoff, encodeHandoff, type ReviewedTx} from './wallet.ts';
const mem = (): KV => { const m = new Map<string, string>(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v)}; };
const S = 'g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er';
const tx: ReviewedTx = {msg: [{'@type': '/bank.MsgSend', from_address: S, to_address: S, amount: '1ugnot'}], fee: {gas_wanted: '1', gas_fee: '1ugnot'}, memo: ''};
const input = {tx, signer: S, reviewSha256: 'a'.repeat(64), kind: 'test', sequence: '4'};
describe('wallet attempts', () => {
  it('interrupted wallet response blocks further authorization, also after reload', async () => {
    const store = mem(); let calls = 0;
    const r = await authorizeWithAttempt(store, input, async () => { calls++; return {ok: false, code: 'interrupted', reason: 'x'}; });
    expect(r.ok).toBe(false); expect(loadAttempts(store)[0]!.state).toBe('unknown');
    const again = await authorizeWithAttempt(store, input, async () => { calls++; return {ok: true, hash: 'h'}; });
    expect(again.ok).toBe(false); expect(calls).toBe(1);
    expect(blockingAttempt(store, S)).toBeTruthy();
  });
  it('rejection does not block; a returned hash does until reconciled', async () => {
    const store = mem();
    await authorizeWithAttempt(store, input, async () => ({ok: false, code: 'rejected', reason: 'no'}));
    expect(blockingAttempt(store, S)).toBeUndefined();
    const ok = await authorizeWithAttempt(store, input, async () => ({ok: true, hash: 'abc'}));
    expect(ok.ok).toBe(true); expect(blockingAttempt(store, S)?.hash).toBe('abc');
    updateAttempt(store, loadAttempts(store)[0]!.id, {state: 'reconciled'});
    expect(blockingAttempt(store, S)).toBeUndefined();
  });
  it('abandon refuses when the sequence moved or was not recorded', async () => {
    const store = mem(); await authorizeWithAttempt(store, input, async () => ({ok: false, code: 'interrupted', reason: 'x'}));
    const a = loadAttempts(store)[0]!;
    const acct = (seq: string) => (async () => new Response(JSON.stringify({result: {response: {ResponseBase: {Error: null, Data: btoa(JSON.stringify({BaseAccount: {address: S, coins: '1ugnot', account_number: '1', sequence: seq}}))}}}}))) as unknown as typeof fetch;
    const status = (inner: typeof fetch): typeof fetch => (async (u: string, o?: unknown) => String(u).includes('/status') ? new Response(JSON.stringify({result: {node_info: {network: 'onyx-1'}, sync_info: {latest_block_height: '5', catching_up: false}}})) : inner(u as never, o as never)) as never;
    const moved = await abandonAttempt(store, a, {}, status(acct('5')));
    expect(moved.ok).toBe(false);
    const nos = await abandonAttempt(store, {...a, sequence: undefined}, {attest: true});
    expect(nos.ok).toBe(false);
  });
});
describe('handoff preserves the reviewed intent', () => {
  it('round-trips experiment, order, team, reserve and network', () => {
    const h = {signer: S, wrap: '1000', recipient: S, amount: '5', reserve: '10', team: [{recipient: S, amount: '6'}], experiment: {title: 'Hi', direction: 'increase'}, order: ['send', 'register', 'wrap'] as ('send' | 'register' | 'wrap')[], network: 'onyx-1' as const};
    const url = encodeHandoff(h, 'https://x.test'); expect(decodeHandoff(url.slice(url.indexOf('#')))).toEqual(h);
  });
  it('rejects bad order, bad network and oversize experiment', () => {
    const enc = (v: unknown) => '#handoff=' + btoa(JSON.stringify(v)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    for (const bad of [{order: ['wrap', 'wrap']}, {order: ['x']}, {network: 'gnoland1'}, {experiment: {title: 'a\u0000'}}, {experiment: {Bad: 'x'}}]) expect(decodeHandoff(enc({signer: S, wrap: '1000', ...bad}))).toBeUndefined();
  });
});

describe('hardening', () => {
  const statusAt = (h: string, seq: string): typeof fetch => (async (u: string) => String(u).includes('/status') ? new Response(JSON.stringify({result: {node_info: {network: 'onyx-1'}, sync_info: {latest_block_height: h, catching_up: false}}})) : new Response(JSON.stringify({result: {response: {ResponseBase: {Error: null, Data: btoa(JSON.stringify({BaseAccount: {address: S, coins: '1ugnot', account_number: '1', sequence: seq}}))}}}}))) as never;
  it('refuses to ask the wallet when storage does not persist', async () => {
    const broken: KV = {getItem: () => null, setItem: () => {}};
    expect(storageWorks(broken)).toBe(false);
    let calls = 0; const r = await authorizeWithAttempt(broken, input, async () => { calls++; return {ok: true, hash: 'h'}; });
    expect(r.ok).toBe(false); expect(calls).toBe(0);
    const throwing: KV = {getItem: () => null, setItem: () => { throw new Error('quota'); }};
    expect((await authorizeWithAttempt(throwing, input, async () => ({ok: true, hash: 'h'}))).ok).toBe(false);
  });
  it('an unchanged sequence alone does not release; deadline or attestation does', async () => {
    const store = mem(); await authorizeWithAttempt(store, {...input, deadline: '100'}, async () => ({ok: false, code: 'interrupted', reason: 'x'}));
    const a = loadAttempts(store)[0]!;
    expect((await abandonAttempt(store, a, {}, statusAt('50', '4'))).ok).toBe(false);
    expect(blockingAttempt(store, S)).toBeTruthy();
    expect((await abandonAttempt(store, a, {}, statusAt('101', '4'))).ok).toBe(true);
    expect(blockingAttempt(store, S)).toBeUndefined();
    const s2 = mem(); await authorizeWithAttempt(s2, input, async () => ({ok: false, code: 'interrupted', reason: 'x'}));
    const b = loadAttempts(s2)[0]!;
    expect((await abandonAttempt(s2, b, {}, statusAt('500', '4'))).ok).toBe(false);
    expect((await abandonAttempt(s2, b, {attest: true}, statusAt('500', '4'))).ok).toBe(true);
    expect(loadAttempts(s2)[0]!.note).toMatch(/ATTESTATION/);
  });
  it('a mismatching hash keeps the block', async () => {
    const store = mem(); await authorizeWithAttempt(store, input, async () => ({ok: true, hash: 'abc'}));
    updateAttempt(store, loadAttempts(store)[0]!.id, {state: 'mismatch', hash: 'zzz'});
    expect(blockingAttempt(store, S)).toBeTruthy();
  });
  it('cross-tab lock: second holder is refused; missing Web Locks fails closed', async () => {
    let held = false;
    const locks = {request: async (_n: string, _o: {ifAvailable: boolean}, cb: (l: unknown) => Promise<unknown>) => { if (held) return cb(null); held = true; try { return await cb({}); } finally { held = false; } }};
    let inner: unknown;
    const outer = await withAuthorizationLock(async () => { inner = await withAuthorizationLock(async () => 1, locks as never); return 2; }, locks as never);
    expect(outer.ok).toBe(true); expect((inner as {ok: boolean}).ok).toBe(false);
    expect((await withAuthorizationLock(async () => 1, null)).ok).toBe(false);
  });
  it('lock is released when the wallet call throws, so a later attempt can run', async () => {
    let held = false;
    const locks = {request: async (_n: string, _o: {ifAvailable: boolean}, cb: (l: unknown) => Promise<unknown>) => { if (held) return cb(null); held = true; try { return await cb({}); } finally { held = false; } }};
    await expect(withAuthorizationLock(async () => { throw new Error('wallet closed'); }, locks as never)).rejects.toThrow('wallet closed');
    expect((await withAuthorizationLock(async () => 7, locks as never))).toEqual({ok: true, value: 7});
  });
  it('concurrent authorizations: exactly one runs, the rest are refused', async () => {
    let held = false; let ran = 0;
    const locks = {request: async (_n: string, _o: {ifAvailable: boolean}, cb: (l: unknown) => Promise<unknown>) => { if (held) return cb(null); held = true; try { return await cb({}); } finally { held = false; } }};
    const slow = () => withAuthorizationLock(async () => { ran++; await new Promise(r => setTimeout(r, 20)); return 1; }, locks as never);
    const results = await Promise.all([slow(), slow(), slow()]);
    expect(results.filter(r => r.ok).length).toBe(1); expect(ran).toBe(1);
    expect(results.filter(r => !r.ok).every(r => !r.ok && /Another MOTIVE tab/.test(r.reason))).toBe(true);
  });
  it('unavailable Web Locks is refused with an explanatory reason and runs nothing', async () => {
    let ran = false; const r = await withAuthorizationLock(async () => { ran = true; return 1; }, null);
    expect(r.ok).toBe(false); expect(ran).toBe(false); expect(!r.ok && /Web Locks/.test(r.reason)).toBe(true);
  });
});
