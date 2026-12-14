import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {compareDecodedTransaction} from './transaction-comparison';
const actual=JSON.parse(readFileSync('evidence/wugnot-local/composition-success-tx.json','utf8'));
const {signatures,...expected}=actual;
const signer=actual.msg[0].caller;
describe('decoded transaction comparison',()=>{
 it('accepts matching captured local message fields without claiming success or signature verification',()=>{
  expect(compareDecodedTransaction(expected,actual,signer)).toEqual({matches:true,reason:'Decoded fields match; chain, signature, inclusion and outcome remain unverified'});
 });
 it('rejects reordered, extra, altered fee or altered sender data',()=>{
  for(const mutated of [
   {...actual,msg:[...actual.msg].reverse()},
   {...actual,msg:[...actual.msg,{...actual.msg[0]}]},
   {...actual,fee:{...actual.fee,gas_fee:'1ugnot'}},
   {...actual,msg:actual.msg.map((m:Record<string,unknown>,i:number)=>i===0?{...m,caller:'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5'}:m)},
   {...actual,unknown:'hidden'},
  ])expect(compareDecodedTransaction(expected,mutated,signer).matches).toBe(false);
 });
 it('rejects empty messages and malformed signer',()=>{
  expect(compareDecodedTransaction({...expected,msg:[]},{...actual,msg:[]},signer).matches).toBe(false);
  expect(compareDecodedTransaction(expected,actual,'g1bad').matches).toBe(false);
 });
});
