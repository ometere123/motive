import {describe,it,expect} from 'vitest';
import {deploymentPaths} from './deployment.ts';
import {loadDeployment, historicalAddress, budgetUgnot} from './release.ts';
const fixture='g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const active={schemaVersion:1,status:'ACTIVE',network:'onyx-1',canonicalAddress:fixture,packages:{},mainnetAuthorized:false};
describe('candidate deployment namespace',()=>{
 it('derives all paths from one checksum-validated public owner',()=>{
  const paths=deploymentPaths(fixture);
  expect(paths.guard).toBe(`gno.land/r/${fixture}/motive/outcomes/v1`);
  expect(paths.dokimiGuard).toBe(`gno.land/r/${fixture}/motive/dokimioutcomes/v1`);
  expect(paths.registry).toBe(`gno.land/r/${fixture}/motive/registry/v1`);
 });
 it('rejects traversal and invalid checksum',()=>{for(const x of ['../escape','g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf6'])expect(()=>deploymentPaths(x)).toThrow()});
});
describe('release gate fails closed',()=>{
 it('accepts only a complete active configuration for the matching network',()=>{
  expect(loadDeployment(active,'onyx-1').owner).toBe(fixture);
 });
 it.each([
  ['missing config',undefined],['null address',{...active,status:'AWAITING_RECOVERABLE_SIGNER',canonicalAddress:null}],
  ['inactive status',{...active,status:'AWAITING_RECOVERABLE_SIGNER'}],['historical address',{...active,canonicalAddress:historicalAddress}],
  ['wrong network',{...active,network:'gnoland-1',mainnetAuthorized:true}],['bad checksum',{...active,canonicalAddress:fixture.slice(0,-1)+'6'}],
  ['unauthorized mainnet',{...active,network:'gnoland-1'}],['malformed digest',{...active,packages:{outcomes:'zz'}}],
 ])('rejects %s',(_n,cfg)=>{expect(()=>loadDeployment(cfg,'onyx-1')).toThrow()});
 it('requires explicit authorization for mainnet and keeps the aggregate budget',()=>{
  expect(loadDeployment({...active,network:'gnoland-1',mainnetAuthorized:true},'gnoland-1').network).toBe('gnoland-1');
  expect(BigInt(budgetUgnot.historicalObservedDebit)+BigInt(budgetUgnot.remainingUpperBound)).toBe(BigInt(budgetUgnot.aggregateAuthorized));
 });
 it('loads the shipped active canonical.json for onyx-1 only',async()=>{
  const {readFileSync}=await import('node:fs');
  const cfg=JSON.parse(readFileSync('deployment/canonical.json','utf8'));
  const d=loadDeployment(cfg,'onyx-1');
  expect(d.owner).toBe('g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er');expect(d.owner).not.toBe(historicalAddress);
  expect(Object.keys(d.sourceDigests).sort()).toEqual(['dokimiOutcomes','outcomes','registry']);
  expect(()=>loadDeployment(cfg,'gnoland-1')).toThrow();
 });
});
