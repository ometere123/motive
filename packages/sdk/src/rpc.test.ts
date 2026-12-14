import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { getRealmFunctions, getStatus } from './rpc.js';
const response = (body: unknown) => new Response(JSON.stringify(body), {status:200});
describe('bounded public RPC', () => {
  it('checks the network instead of trusting the endpoint', async () => {
    const fetcher = vi.fn().mockResolvedValue(response({result:{node_info:{network:'wrong'},sync_info:{latest_block_height:'1',catching_up:false}}}));
    await expect(getStatus('onyx-1', fetcher)).rejects.toThrow('network mismatch');
  });
  it('refuses invalid paths without a request', async () => {
    const fetcher = vi.fn();
    await expect(getRealmFunctions('gnoland-1','gno.land/r/a/b?evil',fetcher)).rejects.toThrow('Invalid realm');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects a successful HTTP response containing an ABCI error', async () => {
    const fetcher = vi.fn().mockResolvedValue(response({result:{response:{ResponseBase:{Error:{message:'bad'},Data:null}}}}));
    await expect(getRealmFunctions('gnoland-1','gno.land/r/demo/counter',fetcher)).rejects.toThrow('ABCI query failed');
  });
  it('decodes the captured mainnet WUGNOT response', async () => {
    const captured = JSON.parse(readFileSync('evidence/mainnet-wugnot-qfuncs.json','utf8'));
    const functions = await getRealmFunctions('gnoland-1','gno.land/r/gnoland/wugnot',vi.fn().mockResolvedValue(response(captured))) as {FuncName: string}[];
    expect(functions.some(fn => fn.FuncName === 'Deposit')).toBe(true);
  });
  it('rejects a response larger than the cap', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('x'.repeat(256_001)));
    await expect(getStatus('gnoland-1',fetcher)).rejects.toThrow('too large');
  });
  it('decodes bounded function data and pins the endpoint', async () => {
    const fetcher = vi.fn().mockResolvedValue(response({result:{response:{ResponseBase:{Error:null,Data:btoa('[{"FuncName":"Increment"}]')}}}}));
    await expect(getRealmFunctions('gnoland-1','gno.land/r/demo/counter',fetcher)).resolves.toEqual([{FuncName:'Increment'}]);
    expect(fetcher.mock.calls[0][0]).toMatch(/^https:\/\/rpc\.gno\.land\/abci_query\?/);
  });
});

describe('realm discovery', () => {
  it('accepts the captured bounded mainnet qpaths response',async()=>{
    const {discoverRealms}=await import('./rpc.js');
    const captured=JSON.parse(readFileSync('evidence/mainnet-qpaths-100.json','utf8'));
    const fetcher=vi.fn().mockResolvedValueOnce(response({result:{node_info:{network:'gnoland-1'},sync_info:{latest_block_height:'123',catching_up:false}}})).mockResolvedValueOnce(response(captured));
    const result=await discoverRealms('gnoland-1',fetcher,8000,100);
    expect(result.paths).toHaveLength(100); expect(result.mayBeIncomplete).toBe(true);
  });

  it('checks the chain and returns bounded observed paths without claiming app activity',async()=>{
    const {discoverRealms}=await import('./rpc.js');
    const fetcher=vi.fn().mockResolvedValueOnce(response({result:{node_info:{network:'onyx-1'},sync_info:{latest_block_height:'123',catching_up:false}}})).mockResolvedValueOnce(response({result:{response:{ResponseBase:{Error:null,Data:btoa('gno.land/r/gnoland/wugnot\ngno.land/r/demo/test-realm\n')}}}}));
    const result=await discoverRealms('onyx-1',fetcher);
    expect(result.paths).toEqual(['gno.land/r/gnoland/wugnot','gno.land/r/demo/test-realm']); expect(result.nodeHeightBeforeQuery).toBe('123'); expect(result.mayBeIncomplete).toBe(false);
  });
  it('rejects malicious paths in an otherwise successful response',async()=>{
    const {discoverRealms}=await import('./rpc.js');
    const fetcher=vi.fn().mockResolvedValueOnce(response({result:{node_info:{network:'onyx-1'},sync_info:{latest_block_height:'123',catching_up:false}}})).mockResolvedValueOnce(response({result:{response:{ResponseBase:{Error:null,Data:btoa('gno.land/r/foo/../escape')}}}}));
    await expect(discoverRealms('onyx-1',fetcher)).rejects.toThrow('Invalid discovery paths');
  });
});

describe('public account reads',()=>{
 it('decodes the captured mainnet account without implying wallet ownership',async()=>{
  const {getNativeAccount}=await import('./rpc.js');
  const capture=JSON.parse(readFileSync('evidence/mainnet-observed-account-query.json','utf8'));
  const fetcher=vi.fn().mockResolvedValueOnce(response({result:{node_info:{network:'gnoland-1'},sync_info:{latest_block_height:'1',catching_up:false}}})).mockResolvedValueOnce(response(capture));
  const result=await getNativeAccount('gnoland-1','g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx',fetcher);
  expect(result.exists).toBe(true);expect(result.nativeUgnot).toBe('45814829');
 });
 it('rejects an invalid public address before contacting a node',async()=>{
  const {getNativeAccount}=await import('./rpc.js');const fetcher=vi.fn();
  await expect(getNativeAccount('onyx-1','g1bad',fetcher)).rejects.toThrow('Invalid Gno address');expect(fetcher).not.toHaveBeenCalled();
 });
});

describe('bounded block transaction observation',()=>{
 it('finds the captured public mainnet transaction by hash and labels its result',async()=>{
  const {observeTransaction}=await import('./rpc.js');
  const block=JSON.parse(readFileSync('evidence/mainnet-public-block.json','utf8'));
  const results=JSON.parse(readFileSync('evidence/mainnet-public-block-results.json','utf8'));
  const f=vi.fn().mockResolvedValueOnce(response({result:{node_info:{network:'gnoland-1'},sync_info:{latest_block_height:'2259421',catching_up:false}}})).mockResolvedValueOnce(response(block)).mockResolvedValueOnce(response(results));
  const observed=await observeTransaction('gnoland-1','2259420','kzI3sS7XvNzlFPv5sqvTxt7OrXpe8ALWSy+uvAZIfuo=',f);
  expect(observed.nodeReportedResult).toBe('success');expect(observed.index).toBe(0);expect(observed.limitation).toContain('not verified');
 });
 it('rejects bad hashes without making a request',async()=>{
  const {observeTransaction}=await import('./rpc.js');const f=vi.fn();
  await expect(observeTransaction('onyx-1','10','bad',f)).rejects.toThrow('Invalid transaction hash');expect(f).not.toHaveBeenCalled();
 });
});

it('does not infer block success when the result omits its error field',async()=>{
 const {observeTransaction}=await import('./rpc.js');
 const block=JSON.parse(readFileSync('evidence/mainnet-public-block.json','utf8'));
 const results=JSON.parse(readFileSync('evidence/mainnet-public-block-results.json','utf8'));
 delete results.result.results.deliver_tx[0].ResponseBase.Error;
 const f=vi.fn().mockResolvedValueOnce(response({result:{node_info:{network:'gnoland-1'},sync_info:{latest_block_height:'2259421',catching_up:false}}})).mockResolvedValueOnce(response(block)).mockResolvedValueOnce(response(results));
 await expect(observeTransaction('gnoland-1','2259420','kzI3sS7XvNzlFPv5sqvTxt7OrXpe8ALWSy+uvAZIfuo=',f)).rejects.toThrow('Invalid block response');
});

describe('realm source reads', () => {
  it('decodes captured active Onyx guard source and rejects unsafe file paths', async () => {
    const {getRealmSource} = await import('./rpc.js');
    const captured = JSON.parse(readFileSync('evidence/onyx-active-outcomes-qfile.json', 'utf8'));
    const fetcher = vi.fn().mockResolvedValue(response(captured));
    const realm = 'gno.land/r/g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y/motive/outcomes/v1';
    await expect(getRealmSource('onyx-1', realm, 'outcomes.gno', fetcher)).resolves.toContain('func AssertDeadline');
    await expect(getRealmSource('onyx-1', realm, '../outcomes.gno', fetcher)).rejects.toThrow('Invalid realm source path');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
