import {describe, expect, it} from 'vitest';
import {authorize, newLedger, reserve, reconcile, signedMatches, committedUgnot, type Policy, type Request} from './policy.ts';

const owner = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5'; // unit-test fixture only
const other = 'g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx';
const guard = `gno.land/r/${owner}/motive/outcomes/v1`;
const policy: Policy = {owner, remainingUgnot: 28_772_200n, maxFeeUgnot: 1_000_000n, allow: {calls: [{pkg: guard, func: 'AssertNativeExact'}], sends: [{to: other, maxUgnot: '1000'}]}};
const pkgTx = (path = guard) => ({msg: [{'@type': '/vm.m_addpkg', creator: owner, package: {name: 'outcomes', path, files: [{name: 'a.gno', body: 'package x'}]}, send: '', max_deposit: '5000000ugnot'}], fee: {gas_wanted: '200000000', gas_fee: '200000ugnot'}, memo: ''});
const req = (o: Partial<Request> = {}): Request => ({chainId: 'onyx-1', account: '7', sequence: '0', signer: owner, tx: pkgTx(), ...o});

describe('signer policy', () => {
  it('authorizes an in-namespace package upload within budget', async () => {
    const d = await authorize(req(), policy, newLedger(owner));
    expect(d).toMatchObject({ok: true, reserveUgnot: '5200000'});
  });
  it.each([
    ['mainnet chain', {chainId: 'gnoland-1'}], ['unknown chain', {chainId: 'dev'}], ['wrong signer', {signer: other}],
    ['foreign namespace', {tx: pkgTx('gno.land/r/someoneelse/x')}], ['path traversal', {tx: pkgTx(`gno.land/r/${owner}/motive/../x`)}],
    ['bad sequence', {sequence: '-1'}],
  ])('refuses %s', async (_n, patch) => { expect((await authorize(req(patch as Partial<Request>), policy, newLedger(owner))).ok).toBe(false); });
  it('refuses the historical address as release identity', async () => {
    const h = 'g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y';
    expect((await authorize(req({signer: h}), {...policy, owner: h}, newLedger(h))).ok).toBe(false);
  });
  it('refuses non-allowlisted calls, sends, extra fields and sent funds', async () => {
    const call = (func: string, extra = {}) => ({msg: [{'@type': '/vm.m_call', caller: owner, pkg_path: guard, func, args: [], send: '', max_deposit: '', ...extra}], fee: pkgTx().fee, memo: ''});
    expect((await authorize(req({tx: call('AssertNativeExact')}), policy, newLedger(owner))).ok).toBe(true);
    for (const tx of [call('Reset'), call('AssertNativeExact', {send: '1ugnot'}), call('AssertNativeExact', {surprise: 1}),
      {msg: [{'@type': '/bank.MsgSend', from_address: owner, to_address: other, amount: '1001ugnot'}], fee: pkgTx().fee, memo: ''},
      {msg: [{'@type': '/bank.MsgSend', from_address: owner, to_address: owner, amount: '1ugnot'}], fee: pkgTx().fee, memo: ''},
      {msg: [{'@type': '/vm.m_run', caller: owner}], fee: pkgTx().fee, memo: ''}])
      expect((await authorize(req({tx}), policy, newLedger(owner))).ok).toBe(false);
  });
  it('enforces the aggregate ceiling including pending reservations', async () => {
    let l = newLedger(owner); l = {...l, aggregateCeilingUgnot: '6000000'};
    const d = await authorize(req(), policy, l); expect(d.ok).toBe(true);
    if (!d.ok) return;
    l = reconcile(reserve(l, d, '7', '0'), d.digest, {status: 'committed', hash: 'h', spentUgnot: '5200000'});
    expect(committedUgnot(l)).toBe(5_200_000n);
    expect((await authorize(req({sequence: '1', tx: {...pkgTx(), memo: 'x'}}), policy, l)).ok).toBe(false);
  });
  it('blocks replay and any signing while a submission is unreconciled', async () => {
    const l0 = newLedger(owner), d = await authorize(req(), policy, l0);
    if (!d.ok) throw new Error('expected ok');
    const pending = reserve(l0, d, '7', '0');
    const next = req({sequence: '1', tx: {...pkgTx(), memo: 'next'}});
    expect(await authorize(next, policy, pending)).toMatchObject({ok: false, reason: expect.stringContaining('unreconciled')});
    const done = reconcile(pending, d.digest, {status: 'committed', spentUgnot: '5100000'});
    expect((await authorize(req(), policy, done))).toMatchObject({ok: false, reason: expect.stringContaining('Replay')});
    expect((await authorize(next, policy, done)).ok).toBe(true);
    expect(() => reconcile(pending, d.digest, {status: 'committed', spentUgnot: '9999999999'})).toThrow();
    // an abandoned (proven never broadcast) attempt frees its sequence and budget
    expect((await authorize(req(), policy, reconcile(pending, d.digest, {status: 'abandoned'}))).ok).toBe(true);
  });
  it('checks signed bytes equal the authorized transaction before broadcast', async () => {
    const d = await authorize(req(), policy, newLedger(owner)); if (!d.ok) throw new Error();
    const t = pkgTx();
    expect(await signedMatches({...t, signatures: [{pub_key: {}, signature: 'x'}]}, d.digest)).toBe(true);
    expect(await signedMatches({...t, memo: 'changed', signatures: [{}]}, d.digest)).toBe(false);
    expect(await signedMatches({...t, msg: [...t.msg, ...t.msg], signatures: [{}]}, d.digest)).toBe(false);
    expect(await signedMatches({...t, signatures: []}, d.digest)).toBe(false);
  });

  describe('funded WUGNOT deposit rules', () => {
    const wug = 'gno.land/r/gnoland/wugnot';
    const fp: Policy = {...policy, guardPkgs: [guard], allow: {sends: [], calls: [{pkg: guard, func: 'AssertDeadline'}, {pkg: guard, func: 'AssertWugnotExact'}, {pkg: wug, func: 'Deposit', maxSendUgnot: '2000000'}]}};
    const c = (pkg: string, func: string, send = '', max_deposit = '') => ({'@type': '/vm.m_call', caller: owner, pkg_path: pkg, func, args: [], send, max_deposit});
    const tx = (msg: unknown[]) => ({msg, fee: {gas_wanted: '30000000', gas_fee: '500000ugnot'}, memo: ''});
    const good = () => [c(guard, 'AssertDeadline'), c(guard, 'AssertWugnotExact'), c(wug, 'Deposit', '1000000ugnot', '1000000ugnot'), c(guard, 'AssertWugnotExact')];
    const run = (msg: unknown[], p = fp) => authorize(req({tx: tx(msg)}), p, newLedger(owner));
    it('authorizes a guarded exact deposit', async () => { expect((await run(good())).ok).toBe(true); });
    it('refuses amounts above the allowlisted maximum', async () => { const m = good(); m[2] = c(wug, 'Deposit', '2000001ugnot'); expect((await run(m)).ok).toBe(false); });
    it('refuses funds on a call without maxSendUgnot', async () => { const m = good(); m[1] = c(guard, 'AssertWugnotExact', '1ugnot'); expect((await run(m)).ok).toBe(false); });
    it('refuses a deposit without earlier guards', async () => { expect((await run(good().slice(2))).ok).toBe(false); expect((await run([good()[0], good()[2], good()[3]])).ok).toBe(false); });
    it('refuses a deposit without a final guard', async () => { expect((await run(good().slice(0, 3))).ok).toBe(false); });
    it('refuses two funded calls and non-ugnot funds', async () => { const m = good(); m.splice(3, 0, c(wug, 'Deposit', '1000ugnot')); expect((await run(m)).ok).toBe(false); const n = good(); n[2] = c(wug, 'Deposit', '5foo'); expect((await run(n)).ok).toBe(false); });
    it('counts attached funds in the budget reservation', async () => { const d = await run(good()); expect(d.ok && d.reserveUgnot).toBe(String(500000 + 1000000 + 1000000)); });
  });
});
describe('digest normalization', () => {
  it('treats omitted, null and empty call args as the same signed content', async () => {
    const m = (args?: string[] | null) => ({msg: [{'@type': '/vm.m_call', caller: owner, pkg_path: guard, func: 'AssertNativeExact', send: '', max_deposit: '', ...(args === undefined ? {} : {args})}], fee: pkgTx().fee, memo: ''});
    const {txDigest} = await import('./policy.ts');
    const a = await txDigest(m([]) as never), b = await txDigest(m() as never), c = await txDigest(m(null) as never);
    expect(a).toBe(b); expect(a).toBe(c);
    expect(await txDigest(m(['x']) as never)).not.toBe(a);
  });
});
