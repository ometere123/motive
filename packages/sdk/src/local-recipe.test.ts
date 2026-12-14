import {describe,it,expect} from 'vitest';
import {compileLocalWugnot} from './local-recipe';
const base={network:'dev',signer:'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5',startingWugnot:'0',wrapUgnot:'1000',maxHeight:'100'};
describe('local WUGNOT recipe',()=>{
 it('pins ordered start checks, direct deposit and final check',()=>{
  const p=compileLocalWugnot(base); expect(p.messages.map(m=>m.func)).toEqual(['AssertDeadline','AssertWugnotExact','Deposit','AssertWugnotExact']);
  expect(p.messages[2].send).toBe('1000ugnot'); expect(p.messages[3].args.at(-1)).toBe('1000'); expect(p.messages.every(m=>m.caller===base.signer)).toBe(true);
 });
 it('refuses public networks, unknown fields, negative, fractional, low and overflowing amounts',()=>{
  for(const changes of [{network:'onyx-1'},{target:'evil'},{wrapUgnot:'-1'},{wrapUgnot:'1.2'},{wrapUgnot:'999'},{startingWugnot:'9223372036854775807'},{maxHeight:'0'}]) expect(()=>compileLocalWugnot({...base,...changes})).toThrow();
 });
});

describe('local wrap and send composition',()=>{
 it('checks both initial values and outcomes around the independent operations',async()=>{
  const {compileLocalWrapAndSend}=await import('./local-recipe');
  const p=compileLocalWrapAndSend({...base,recipient:'g14a0y9a64dugh3l7hneshdxr4w0rfkkww9ls35p',recipientStartingUgnot:'0',sendUgnot:'1'});
  expect(p.messages.map(m=>m['@type']==='/bank.MsgSend'?'send':m.func)).toEqual(['AssertDeadline','AssertWugnotExact','AssertNativeExact','Deposit','send','AssertNativeExact','AssertWugnotExact']);
  expect(p.principal).toBe('1001ugnot');
 });
 it('rejects sending to the signer or an overflowing amount',async()=>{
  const {compileLocalWrapAndSend}=await import('./local-recipe');
  expect(()=>compileLocalWrapAndSend({...base,recipient:base.signer,recipientStartingUgnot:'0',sendUgnot:'1'})).toThrow();
  expect(()=>compileLocalWrapAndSend({...base,recipient:'g14a0y9a64dugh3l7hneshdxr4w0rfkkww9ls35p',recipientStartingUgnot:'9223372036854775807',sendUgnot:'1'})).toThrow();
 });
});

describe('local Dokimi and WUGNOT recipe',()=>{
 const experiment={...base,startingCount:0,title:'MOTIVE local test',hypothesis:'A labelled local-only test',metric:'conversion',control:'baseline',variant:'candidate',direction:'increase',target:'1',minSample:10};
 it('pins the two independent targets and orders final checks after both writes',async()=>{
  const {compileLocalDokimiAndWugnot}=await import('./local-recipe');const plan=compileLocalDokimiAndWugnot(experiment);
  expect(plan.messages.map(m=>m.func)).toEqual(['AssertDeadline','AssertCount','AssertWugnotExact','Register','Deposit','AssertOwner','AssertPlan','AssertWugnotExact']);
  expect(plan.messages[3].pkg_path).toContain('/dokimi/v1');expect(plan.messages[4].pkg_path).toBe('gno.land/r/gnoland/wugnot');
 });
 it('rejects unsupported networks, invalid plans and unsafe target bounds',async()=>{
  const {compileLocalDokimiAndWugnot}=await import('./local-recipe');
  for(const changes of [{network:'onyx-1'},{target:'0'},{target:'1000.01'},{minSample:0},{control:'candidate'},{title:' '},{startingCount:-1}])expect(()=>compileLocalDokimiAndWugnot({...experiment,...changes})).toThrow();
 });
});
