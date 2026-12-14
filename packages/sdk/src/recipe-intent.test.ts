import {describe,expect,it} from 'vitest';
import {importRecipe,exampleRecipe} from './recipe-intent.ts';
const signer='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er',who='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr';
describe('recipe import and reuse',()=>{
 it('imports the example, edits parameters and produces an intent for host review',()=>{
  const r=importRecipe(JSON.stringify(exampleRecipe));expect(r.ok).toBe(true);if(!r.ok)return;
  const a=r.intent({'wrap-amount':'5000',who,'pay-amount':'1000'},signer),b=r.intent({'wrap-amount':'9000',who,'pay-amount':'2000'},signer);
  expect(a).toEqual({ok:true,handoff:{signer,wrap:'5000',recipient:who,amount:'1000'}});expect(b).toMatchObject({ok:true,handoff:{wrap:'9000',amount:'2000'}});
 });
 it('rejects bad parameter values',()=>{
  const r=importRecipe(JSON.stringify(exampleRecipe));if(!r.ok)throw 0;
  for(const v of [{'wrap-amount':'0',who,'pay-amount':'1'},{'wrap-amount':'1',who:'g1bad','pay-amount':'1'},{'wrap-amount':'-1',who,'pay-amount':'1'},{'wrap-amount':'1e3',who,'pay-amount':'1'}])expect(r.intent(v,signer).ok).toBe(false);
  expect(r.intent({'wrap-amount':'1',who,'pay-amount':'1'},'nope').ok).toBe(false);
 });
 it('fails closed on unapproved adapters, wrong network and malformed input',()=>{
  const bad=(f:(r:typeof exampleRecipe)=>unknown)=>importRecipe(JSON.stringify(f(structuredClone(exampleRecipe)))).ok;
  expect(bad(r=>({...r,steps:[...r.steps,{id:'x',adapterId:'drain-wallet-v1',bindings:[]}]}))).toBe(false);
  expect(bad(r=>({...r,networks:['gnoland-1']}))).toBe(false);
  expect(bad(r=>({...r,extra:1}))).toBe(false);
  expect(bad(r=>({...r,conditions:[{id:'c',adapterId:'native-send-v1',bindings:[]}]}))).toBe(false);
  expect(importRecipe('not json').ok).toBe(false);expect(importRecipe('x'.repeat(70000)).ok).toBe(false);
 });
});
