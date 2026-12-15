import {describe, expect, it} from 'vitest';
import {mkdtempSync, writeFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {run} from './cli.ts';

const signer = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const other = 'g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx';
const dir = mkdtempSync(join(tmpdir(), 'motive-cli-'));
const write = (n: string, v: unknown) => { const p = join(dir, n); writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v)); return p; };
async function cli(...argv: string[]) { const out: string[] = [], err: string[] = []; const code = await run(argv, {out: s => out.push(s), err: s => err.push(s)}); return {code, out: out.join('\n'), err: err.join('\n')}; }
const planInput = {
  network: 'onyx-1', signer, guard: `gno.land/r/${signer}/motive/outcomes/v1`,
  before: [], actions: [{'@type': '/bank.MsgSend', to_address: other, amount: '17ugnot'}],
  after: [{func: 'AssertNativeExact', args: [signer, other, '117']}], fee: {gasWanted: '50000000', gasFeeUgnot: '100000'},
};

describe('motive CLI', () => {
  it('prints usage for unknown commands and malformed flags', async () => {
    expect((await cli('nope')).code).toBe(1);
    expect((await cli('doctor', '--network', 'mars')).code).toBe(1);
    expect((await cli('doctor', '--network', 'onyx-1', '--extra', 'x')).code).toBe(1);
    expect((await cli('validate', '--kind', 'manifest')).code).toBe(1);
  });
  it('validates manifests and rejects duplicate keys', async () => {
    const good = write('m.json', {schemaVersion: 1, id: 'demo', version: 1, name: 'Demo', network: 'onyx-1', realm: 'gno.land/r/gnoland/wugnot', publisher: signer, components: [{type: 'text', text: 'hi'}]});
    expect((await cli('validate', '--kind', 'manifest', '--file', good)).code).toBe(0);
    const dup = write('d.json', '{"schemaVersion":1,"schemaVersion":1}');
    const r = await cli('validate', '--kind', 'manifest', '--file', dup);
    expect(r.code).toBe(1); expect(r.err).toMatch(/Duplicate/);
  });
  it('builds a plan, then verifies a matching and a tampered transaction', async () => {
    const out = join(dir, 'plan.json');
    const p = await cli('plan', '--file', write('in.json', planInput), '--out', out);
    expect(p.code).toBe(0); expect(existsSync(out)).toBe(true);
    expect((await cli('plan', '--file', write('in2.json', planInput), '--out', out)).code).toBe(1); // never overwrites
    const plan = JSON.parse((await import('node:fs')).readFileSync(out, 'utf8'));
    const obs = write('obs.json', {network: 'onyx-1', height: '5', nodeReportedResult: 'success'});
    const ok = await cli('verify', '--plan', out, '--decoded', write('tx.json', {...plan.tx, signatures: []}), '--observation', obs);
    expect(ok.code).toBe(0); expect(JSON.parse(ok.out).verdict).toBe('confirmed');
    const bad = {...plan.tx, memo: 'tampered', signatures: []};
    const no = await cli('verify', '--plan', out, '--decoded', write('bad.json', bad), '--observation', obs);
    expect(no.code).toBe(1); expect(JSON.parse(no.out).verdict).toBe('mismatch');
  });
  it('compares decoded transactions', async () => {
    const tx = {msg: [{'@type': '/bank.MsgSend', from_address: signer, to_address: other, amount: '1ugnot'}], fee: {gas_wanted: '1', gas_fee: '1ugnot'}, memo: ''};
    const a = write('a.json', tx);
    expect((await cli('compare-decoded', '--expected', a, '--actual', write('b.json', {...tx, signatures: []}), '--signer', signer)).code).toBe(0);
  });
  it('accepts the shipped active Onyx deployment and refuses it for mainnet', async () => {
    const ok = await cli('deployment', '--file', 'deployment/canonical.json', '--network', 'onyx-1');
    expect(ok.code).toBe(0);
    const main = await cli('deployment', '--file', 'deployment/canonical.json', '--network', 'gnoland-1');
    expect(main.code).toBe(1);
  });
  it('rejects a bad --start for the registry listing without any network access', async () => {
    const r = await cli('registry', '--file', 'deployment/canonical.json', '--start', '-1');
    expect(r.code).not.toBe(0);
  });
});

describe('recipe parity between CLI and SDK (E21)', () => {
  it('the CLI builds exactly the intent the app builds, and refuses bad input', async () => {
    const {importRecipe, exampleRecipe, encodeHandoff} = await import('@motive-gno/sdk');
    const values = {'wrap-amount': '1000', who: other, 'pay-amount': '500'};
    const plan = importRecipe(JSON.stringify(exampleRecipe)); if (!plan.ok) throw new Error('fixture');
    const sdk = plan.intent(values, signer); if (!sdk.ok) throw new Error('fixture');
    const r = await cli('recipe', '--file', write('r.json', exampleRecipe), '--signer', signer, '--params', write('p.json', values));
    expect(r.code).toBe(0);
    const out = JSON.parse(r.out);
    expect(out.handoff).toEqual(sdk.handoff);
    expect(out.link).toBe(encodeHandoff(sdk.handoff, 'https://motive.invalid'));
    expect((await cli('recipe', '--file', write('r.json', exampleRecipe), '--signer', signer, '--params', write('bad.json', {...values, who: 'nope'}))).code).toBe(1);
    const unapproved = {...exampleRecipe, steps: [{id: 'x', adapterId: 'gnoswap-swap', bindings: []}]};
    expect((await cli('recipe', '--file', write('u.json', unapproved), '--signer', signer, '--params', write('p.json', values))).code).toBe(1);
  });
});

describe('execute safety (offline refusals)', () => {
  it('refuses a missing/incorrect approval hash, bad key names and foreign RPCs before any signing', async () => {
    const {execute} = await import('./execute.ts');
    const {readFileSync} = await import('node:fs');
    const review = JSON.parse(readFileSync(new URL('../../../evidence/cli/run1/review.json', import.meta.url), 'utf8'));
    const deployment = JSON.parse(readFileSync(new URL('../../../deployment/canonical.json', import.meta.url), 'utf8'));
    const calls: string[][] = [];
    const run = (_c: string, a: string[]) => { calls.push(a); return {status: 0, stdout: '', stderr: ''}; };
    await expect(execute({review, deployment, key: 'k', approve: 'x', run})).rejects.toThrow(/64-hex/);
    await expect(execute({review, deployment, key: 'k', approve: '0'.repeat(64), run})).rejects.toThrow(/does not match/);
    await expect(execute({review, deployment, key: '../evil', approve: review.sha256, run})).rejects.toThrow(/Invalid key name/);
    await expect(execute({review, deployment, key: 'k', approve: review.sha256, run, rpc: 'https://evil.example'})).rejects.toThrow(/official Onyx RPC/);
    expect(calls.length).toBe(0);
  });
});
