import {describe,it,expect} from 'vitest';
import {deploymentPaths} from './deployment';
describe('candidate deployment namespace',()=>{
 it('derives both paths from one checksum-validated public owner',()=>{
  const address='g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';const paths=deploymentPaths(address);
  expect(paths.guard).toBe(`gno.land/r/${address}/motive/outcomes/v1`);
  expect(paths.dokimiGuard).toBe(`gno.land/r/${address}/motive/dokimioutcomes/v1`);
  expect(paths.registry).toBe(`gno.land/r/${address}/motive/registry/v1`);
 });
 it('rejects traversal and invalid checksum',()=>{for(const x of ['../escape','g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf6'])expect(()=>deploymentPaths(x)).toThrow()});
});

import {releaseIdentity,requireCanonicalDeployment} from './release';
it('retires the prior signer without resetting the approved budget',()=>{
 expect(releaseIdentity.canonicalAddress).toBeNull();
 expect(BigInt(releaseIdentity.historicalObservedDebitUgnot)+BigInt(releaseIdentity.remainingOnyxBudgetUgnot)).toBe(BigInt(releaseIdentity.aggregateOnyxBudgetUgnot));
 expect(()=>requireCanonicalDeployment()).toThrow('previous deployment is historical');
});
