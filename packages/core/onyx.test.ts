import {describe, expect, it} from 'vitest';
import {compilePayment, digest, owner, paths} from './onyx.ts';
import {decodePage} from './registry.ts';
import {compareDecodedTransaction} from './transaction-comparison.ts';

const recipient='g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx';
const intent={network:'onyx-1',signer:owner,wrap:'1000',payment:{recipient,amount:'17'}};
const state={height:'42',native:'2000000',wrapped:'9007199254740993',recipientBalance:'100'};
describe('Onyx payment review',()=>{
 it('uses exact balances above Number precision and terminates in both guards',()=>{
  const review=compilePayment(intent,state);
  expect(review).toEqual(compilePayment(intent,state));
  expect(review.tx.msg.slice(-2)).toMatchObject([
    {pkg_path:paths.guard,func:'AssertNativeExact',args:[owner,recipient,'117']},
    {pkg_path:paths.guard,func:'AssertWugnotExact',args:[owner,owner,'9007199254741993']}
  ]);
  expect(review.maxCost).toBe('1101022');
  const {signatures,...expected}=review.tx;
  expect(compareDecodedTransaction(expected,review.tx,owner).matches).toBe(true);
  const changed=structuredClone(review.tx);
  Object.assign(changed.msg[4],{to_address:owner});
  expect(compareDecodedTransaction(expected,changed,owner).matches).toBe(false);
  expect(compareDecodedTransaction(expected,{...review.tx,msg:review.tx.msg.slice().reverse()},owner).matches).toBe(false);
 });
 it('blocks wrong chain, overflows, short funds and arbitrary actions',()=>{
  for(const patch of [{network:'gnoland-1'},{wrap:'999'},{wrap:'01'},{func:'Send'},{payment:{recipient:owner,amount:'1'}}])
    expect(()=>compilePayment({...intent,...patch},state)).toThrow();
  for(const patch of [{wrapped:'9223372036854775807'},{native:'1101021'},{height:'0'}])
    expect(()=>compilePayment(intent,{...state,...patch})).toThrow();
 });
});
it('filters spoofed publisher, altered, and deprecated registry payloads',async()=>{
 const body=JSON.stringify({schemaVersion:1,id:'alpha',version:1,name:'Alpha',network:'onyx-1',realm:'gno.land/r/example/app',publisher:owner,components:[{type:'read',label:'Open',readId:'realm-render'}]});
 const row=owner+':app:alpha:1|'+await digest(body)+'|false||'+Buffer.from(body).toString('hex');
 const page=await decodePage(['4',row,row.replace(owner,recipient),row.replace('false','true'),row+'20'].join('\n'));
 expect(page.apps).toEqual([JSON.parse(body)]);
});

it('binds the next Dokimi ID, owner and exact plan and rejects unsupported combinations',()=>{
 const experiment={title:'Navigation',hypothesis:'Fewer steps',metric:'Completion',control:'Classic',variant:'Short',direction:'increase',target:'5',sample:'100'};
 const plan={...intent,payment:undefined,experiment};
 const observed={...state,native:'4000000',count:'7'};
 const review=compilePayment(plan,observed);
 expect(review.tx.msg.map(m=>'func' in m&&m.func)).toEqual(['AssertDeadline','AssertWugnotExact','AssertCount','Register','Deposit','AssertOwner','AssertPlan','AssertWugnotExact']);
 expect(review.tx.msg[6]).toMatchObject({args:[owner,'8',...Object.values(experiment)]});
 expect(review.maxCost).toBe('3101006');
 for(const bad of [{...intent,experiment},{...plan,experiment:{...experiment,control:'Short'}},{...plan,experiment:{...experiment,target:'1e5'}}])expect(()=>compilePayment(bad,observed)).toThrow();
 expect(()=>compilePayment(plan,state)).toThrow();
 expect(()=>compilePayment(plan,{...observed,native:'3101005'})).toThrow();
});

it('requires the original review hash, nonce and exact ordered transaction',async()=>{
 const {verifyReview}=await import('./onyx.ts');
 const base={version:1,...compilePayment(intent,state),account:'9214',sequence:'1'};
 const hash=await digest(JSON.stringify(base));
 const review=JSON.parse(JSON.stringify({...base,sha256:hash}));
 await expect(verifyReview(review,hash)).resolves.toMatchObject({sequence:'1'});
 for(const change of [{account:'1'},{sequence:'2'},{version:2},{deadline:'999'}, {tx:{...review.tx,msg:[...review.tx.msg].reverse()}},{tx:{...review.tx,fee:{gas_fee:'1ugnot'}}}]){
   await expect(verifyReview({...review,...change},hash)).rejects.toThrow();
 }
 await expect(verifyReview(review,'0'.repeat(64))).rejects.toThrow();
});

it('stops on stale state, deadline, wrong signer and sequence reuse',async()=>{
 const {requireFresh}=await import('./onyx.ts');
 const approved={version:1,...compilePayment(intent,state),account:'9214',sequence:'1'};
 const fresh={...approved,sha256:'unused',observed:{...approved.observed,height:'44'}};
 requireFresh(approved,fresh);
 for(const change of [{sequence:'2'},{intent:{...approved.intent,signer:recipient}},{observed:{...fresh.observed,height:'102'}},{observed:{...fresh.observed,wrapped:'1'}}])expect(()=>requireFresh(approved,{...fresh,...change})).toThrow();
});

it('guards each team delta in order and requires the retained reserve',()=>{
 const second='g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
 const plan={...intent,team:[{recipient:second,amount:'23'}],reserve:'200000'};
 const observed={...state,teamBalances:['43']};
 const r=compilePayment(plan,observed);
 expect(r.tx.msg.slice(5,7)).toMatchObject([{to_address:recipient,amount:'17ugnot'},{to_address:second,amount:'23ugnot'}]);
 expect(r.tx.msg.slice(-4)).toMatchObject([{args:[owner,recipient,'117']},{args:[owner,second,'66']},{func:'AssertWugnotExact'},{func:'AssertNativeAtLeast',args:[owner,owner,'200000']}]);
 expect(r.maxCost).toBe('1101048');
 for(const patch of [{reserve:'900000'},{team:[intent.payment]},{team:[{recipient:second,amount:'0'}]},{payment:undefined}])expect(()=>compilePayment({...plan,...patch},observed)).toThrow();
 expect(()=>compilePayment(plan,state)).toThrow();
});
