import {describe,expect,it} from 'vitest';
import {isGnoAddress} from './address';
describe('Gno address encoding',()=>{
 it('accepts a valid Gno address and rejects corrupt, mixed-case and wrong-prefix values',()=>{
  expect(isGnoAddress('g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5')).toBe(true);
  for(const value of ['g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf6','G1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5','cosmos1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5','g1example',null]) expect(isGnoAddress(value)).toBe(false);
 });
});
