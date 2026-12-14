import {describe, expect, it} from 'vitest';
import {composePlan, verifyPlanIntegrity, verifyAgainstPlan, canonicalJson} from './plan.ts';

const signer = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const other = 'g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx';
const guard = `gno.land/r/${signer}/motive/outcomes/v1`;
const input = {
  network: 'onyx-1', signer, guard,
  before: [{func: 'AssertNativeExact', args: [signer, other, '100']}],
  actions: [{'@type': '/bank.MsgSend', to_address: other, amount: '17ugnot'}],
  after: [{func: 'AssertNativeExact', args: [signer, other, '117']}],
  fee: {gasWanted: '50000000', gasFeeUgnot: '100000'},
};
const observation = {network: 'onyx-1', height: '42', nodeReportedResult: 'success'};

describe('protected plan composition', () => {
  it('is deterministic and ends with a guard assertion', async () => {
    const a = await composePlan(input), b = await composePlan(structuredClone(input));
    expect(a.digest).toBe(b.digest);
    expect(a.digest).toMatch(/^[a-f0-9]{64}$/);
    expect(a.tx.msg.map(m => m['@type'])).toEqual(['/vm.m_call', '/bank.MsgSend', '/vm.m_call']);
    expect(a.tx.msg.at(-1)).toMatchObject({pkg_path: guard, func: 'AssertNativeExact', caller: signer});
    expect(await verifyPlanIntegrity(a)).toBe(true);
  });
  it('binds network, signer, amounts, order and fee into the digest', async () => {
    const base = (await composePlan(input)).digest;
    for (const patch of [{network: 'gnoland-1'}, {fee: {gasWanted: '50000001', gasFeeUgnot: '100000'}}, {memo: 'x'},
      {actions: [{'@type': '/bank.MsgSend', to_address: other, amount: '18ugnot'}]}]) {
      expect((await composePlan({...input, ...patch})).digest).not.toBe(base);
    }
  });
  it('rejects unsafe inputs', async () => {
    const bad: unknown[] = [
      {...input, after: []}, // no terminating assertion
      {...input, actions: []},
      {...input, signer: signer.slice(0, -1) + '6'},
      {...input, guard: 'gno.land/p/x'},
      {...input, before: [{func: 'Transfer', args: []}]}, // only Assert* guard functions
      {...input, actions: [{'@type': '/vm.m_call', pkg_path: guard, func: 'Reset', args: [], send: '', max_deposit: ''}]}, // action targets guard
      {...input, actions: [{'@type': '/bank.MsgSend', to_address: other, amount: '0ugnot'}]},
      {...input, extra: true},
      {...input, actions: Array.from({length: 17}, () => input.actions[0])},
    ];
    for (const b of bad) await expect(composePlan(b)).rejects.toThrow();
  });
  it('detects an edited plan', async () => {
    const plan = await composePlan(input);
    const edited = structuredClone(plan) as any;
    edited.tx.msg[1].amount = '999ugnot';
    expect(await verifyPlanIntegrity(edited)).toBe(false);
    const stripped = structuredClone(plan) as any;
    stripped.tx.msg.pop();
    expect(await verifyPlanIntegrity(stripped)).toBe(false);
  });
});

describe('verification against decoded transactions', () => {
  it('confirms exact match with node-reported success', async () => {
    const plan = await composePlan(input);
    const v = await verifyAgainstPlan(plan, {...plan.tx, signatures: [{}]}, observation);
    expect(v.verdict).toBe('confirmed');
    expect(v.scope).toMatch(/not verified/);
  });
  it('labels a failure without claiming asset changes', async () => {
    const plan = await composePlan(input);
    const v = await verifyAgainstPlan(plan, {...plan.tx, signatures: []}, {...observation, nodeReportedResult: 'failure'});
    expect(v.verdict).toBe('failed-on-chain');
  });
  it('rejects appended, reordered, changed-fee and wrong-network transactions', async () => {
    const plan = await composePlan(input);
    const t = plan.tx;
    const cases: [unknown, unknown, string][] = [
      [{...t, msg: [...t.msg, t.msg[1]], signatures: []}, observation, 'mismatch'],
      [{...t, msg: [...t.msg].reverse(), signatures: []}, observation, 'mismatch'],
      [{...t, fee: {...t.fee, gas_fee: '1ugnot'}, signatures: []}, observation, 'mismatch'],
      [{...t, signatures: []}, {...observation, network: 'gnoland-1'}, 'wrong-network'],
      [{...t, signatures: []}, undefined, 'pending'],
    ];
    for (const [decoded, obs, verdict] of cases) expect((await verifyAgainstPlan(plan, decoded, obs)).verdict).toBe(verdict);
  });
  it('rejects a tampered plan before comparing', async () => {
    const plan = structuredClone(await composePlan(input)) as any;
    plan.digest = '0'.repeat(64);
    expect((await verifyAgainstPlan(plan, {...plan.tx, signatures: []}, observation)).verdict).toBe('mismatch');
  });
});

describe('canonical JSON', () => {
  it('sorts keys and rejects non-JSON values', () => {
    expect(canonicalJson({b: 1, a: [true, null, {d: 1, c: 'x'}]})).toBe('{"a":[true,null,{"c":"x","d":1}],"b":1}');
    expect(() => canonicalJson({a: NaN})).toThrow();
    expect(() => canonicalJson({a: 1n})).toThrow();
  });
});
