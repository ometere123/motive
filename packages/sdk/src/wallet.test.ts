import {describe,expect,it,vi} from 'vitest';
import {toAdenaRequest,encodeHandoff,decodeHandoff,signWithAdena,isPending,type ReviewedTx} from './wallet.ts';
const s='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er', r='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr';
const tx:ReviewedTx={msg:[{'@type':'/vm.m_call',caller:s,send:'',pkg_path:'gno.land/r/x',func:'F',args:['a'],max_deposit:''},{'@type':'/bank.MsgSend',from_address:s,to_address:r,amount:'5ugnot'}],fee:{gas_wanted:'30000000',gas_fee:'500000ugnot'},memo:'m'};
describe('wallet boundary',()=>{
 it('preserves message order and content in the Adena request',()=>{const q=toAdenaRequest(tx);expect(q.messages.map(m=>m.type)).toEqual(['/vm.m_call','/bank.MsgSend']);expect(q.gasFee).toBe(500000);expect(q.messages[1]).toEqual({type:'/bank.MsgSend',value:{from_address:s,to_address:r,amount:'5ugnot'}})});
 it('round-trips a handoff and rejects tampered fragments',()=>{const h={signer:s,wrap:'1000',recipient:r,amount:'5'};const link=encodeHandoff(h,'https://x.test');expect(decodeHandoff(link.slice(link.indexOf('#')))).toEqual(h);
  for(const bad of ['#handoff=!!!','#other=1','#handoff='+btoa('{"signer":"x","wrap":"1"}'),'#handoff=eyJzaWduZXIiOiJnMSJ9'])expect(decodeHandoff(bad)).toBeUndefined()});
 it('refuses without a wallet',async()=>{expect((await signWithAdena(tx,s)).ok).toBe(false)});
 const withWallet=(account:object,result:object|Error)=>{(globalThis as unknown as {window:unknown}).window={adena:{GetAccount:async()=>({data:account}),DoContract:vi.fn(async()=>{if(result instanceof Error)throw result;return result})}}};
 it('refuses wrong account or wrong network without signing',async()=>{withWallet({address:r,chainId:'onyx-1'},{});expect((await signWithAdena(tx,s)).ok).toBe(false);withWallet({address:s,chainId:'gnoland-1'},{});expect((await signWithAdena(tx,s)).ok).toBe(false);});
 it('reports rejection and interruption distinctly and success with hash',async()=>{
  withWallet({address:s,chainId:'onyx-1'},{status:'failure',message:'User rejected'});expect(await signWithAdena(tx,s)).toMatchObject({ok:false,reason:expect.stringMatching(/rejected/)});
  withWallet({address:s,chainId:'onyx-1'},new Error('x'));expect(await signWithAdena(tx,s)).toMatchObject({ok:false,reason:expect.stringMatching(/interrupted/)});
  withWallet({address:s,chainId:'onyx-1'},{status:'success',data:{hash:'H'}});expect(await signWithAdena(tx,s)).toEqual({ok:true,hash:'H'})});
 it('refuses a transaction with a foreign signer message',async()=>{withWallet({address:s,chainId:'onyx-1'},{status:'success'});const bad={...tx,msg:[{...tx.msg[1]!,from_address:r} as never]};expect((await signWithAdena(bad,s)).ok).toBe(false)});
 it('refuses a second authorization while the first is unresolved',async()=>{
  let release:(v:object)=>void=()=>{};const DoContract=vi.fn(()=>new Promise<object>(res=>{release=res}));
  (globalThis as unknown as {window:unknown}).window={adena:{GetAccount:async()=>({data:{address:s,chainId:'onyx-1'}}),DoContract}};
  const first=signWithAdena(tx,s);await new Promise(r=>setTimeout(r,0));
  expect(isPending(tx)).toBe(true);
  const second=await signWithAdena(tx,s);expect(second).toMatchObject({ok:false,reason:expect.stringMatching(/still unresolved/)});expect(DoContract).toHaveBeenCalledTimes(1);
  release({status:'success',data:{hash:'H'}});expect(await first).toEqual({ok:true,hash:'H'});expect(isPending(tx)).toBe(false);
 });
});
