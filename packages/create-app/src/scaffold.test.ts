import {describe, expect, it} from 'vitest';
import {mkdtempSync, readFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {scaffold, files} from './scaffold.ts';
import {main} from './cli.ts';
import {manifestSchema, recipeSchema, parseDocument} from '@motive-gno/schema';

const publisher = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const base = {id: 'demo-app', publisher, realm: 'gno.land/r/gnoland/wugnot'};
describe('create-app', () => {
  it('writes a project whose manifest and recipe pass the real schemas', async () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'ca-')), 'x');
    const written = await scaffold({...base, dir});
    expect(written).toEqual(expect.arrayContaining(['manifest.json', 'recipe.json', 'package.json', 'check.mjs', 'README.md']));
    expect(manifestSchema.parse(parseDocument(readFileSync(join(dir, 'manifest.json'), 'utf8'))).id).toBe('demo-app');
    expect(recipeSchema.parse(parseDocument(readFileSync(join(dir, 'recipe.json'), 'utf8'))).author).toBe(publisher);
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    expect(pkg.devDependencies['@motive-gno/cli']).toBeDefined();
  });
  it('refuses a non-empty directory and never overwrites', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ca-'));
    await scaffold({...base, dir});
    await expect(scaffold({...base, dir})).rejects.toThrow('not empty');
  });
  it.each([
    [{id: 'Bad Id'}], [{id: '1abc'}], [{publisher: publisher.slice(0, -1) + '6'}], [{realm: 'gno.land/p/x'}], [{realm: 'gno.land/r/../x'}], [{network: 'mars'}], [{name: ''}],
  ])('rejects invalid input %j', patch => { expect(() => files({...base, dir: 'x', ...patch} as any)).toThrow(); });
  it('contains no secrets or wallet code', () => {
    const text = Object.entries(files({...base, dir: 'x'})).filter(([n]) => n !== 'README.md').map(([, v]) => v).join('\n');
    expect(text).not.toMatch(/mnemonic|private key|NPM_TOKEN|seed phrase/i);
  });
  it('runs through the command line entry', async () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'ca-')), 'y');
    const out: string[] = [], err: string[] = [];
    expect(await main([dir, '--id', 'cli-app', '--publisher', publisher, '--realm', base.realm], {out: s => out.push(s), err: s => err.push(s)})).toBe(0);
    expect(existsSync(join(dir, 'manifest.json'))).toBe(true);
    expect(await main(['z', '--id', 'x'], {out: s => out.push(s), err: s => err.push(s)})).toBe(1);
  });
});
