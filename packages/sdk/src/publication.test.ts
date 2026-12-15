import {afterEach,describe,expect,it,vi} from 'vitest';
import {publication} from './registry.ts';
import {digest,token} from './onyx.ts';
import {loadDeployment} from './release.ts';
const o='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er',p='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr';
const src='package registry // fixture source';
let registrySrc=src;let renderOk=true;let catching=false;
const abci=(data:string|null,err:unknown=null)=>new Response(JSON.stringify({result:{response:{ResponseBase:{Error:err,Data:data}}}}));
function chain(){vi.stubGlobal('fetch',async(u:string)=>{
  if(u.endsWith('/status'))return new Response(JSON.stringify({result:{node_info:{network:'onyx-1'},sync_info:{latest_block_height:'5',catching_up:catching}}}));
  if(u.includes('vm%2Fqfile'))return abci(btoa(registrySrc));
  if(u.includes('vm%2Fqrender'))return renderOk?abci(btoa('# live')):abci(null,{x:1});
  throw Error('unexpected '+u)});}
const mk=async(over:object={})=>({schemaVersion:1,id:'demo',version:1,name:'Demo',network:'onyx-1',realm:`gno.land/r/${o}/motive/registry/v1`,publisher:p,components:[{type:'text',text:'t'},{type:'read',label:'View',readId:'realm-render'}],...over});
const dep=async(registry?:string)=>loadDeployment({schemaVersion:1,status:'ACTIVE',network:'onyx-1',canonicalAddress:o,packages:registry?{registry}:{}},'onyx-1');
afterEach(()=>{vi.unstubAllGlobals();registrySrc=src;renderOk=true;catching=false});
describe('publisher validation matrix',()=>{
  it('accepts a valid manifest against a verified registry and live realm',async()=>{chain();const tx=await publication(await mk(),await dep(await digest(src)));expect(tx.msg[0].func).toBe('Publish');expect(tx.msg[0].send).toBe('')});
  it('rejects source/version mismatch (registry source changed)',async()=>{chain();registrySrc=src+'//x';await expect(publication(await mk(),await dep(await digest(src)))).rejects.toThrow(/Source changed/)});
  it('rejects a deployment without a verified source digest',async()=>{chain();await expect(publication(await mk(),await dep())).rejects.toThrow(/source digest/)});
  it('rejects an inactive or unreadable realm',async()=>{chain();renderOk=false;await expect(publication(await mk(),await dep(await digest(src)))).rejects.toThrow(/unavailable/)});
  it('refuses while the node is catching up',async()=>{chain();catching=true;await expect(publication(await mk(),await dep(await digest(src)))).rejects.toThrow(/catching up/)});
  it('rejects invalid argument types and shapes',async()=>{chain();const d=await dep(await digest(src));
    for(const bad of [null,'x',[],{},await mk({version:0}),await mk({version:'1'}),await mk({id:'Bad ID'}),await mk({publisher:'g1bad'}),await mk({realm:'javascript:alert(1)'}),await mk({components:[]}),await mk({extra:1}),await mk({components:[{type:'iframe',src:'x'}]})])
      await expect(publication(bad,d)).rejects.toThrow()});
  it('rejects unsupported networks, adapters, reads and oversized bodies',async()=>{chain();const d=await dep(await digest(src));
    await expect(publication(await mk({network:'gnoland-1'}),d)).rejects.toThrow();
    await expect(publication(await mk({components:[{type:'action',label:'Swap',adapterId:'gnoswap-swap'}]}),d)).rejects.toThrow(/Unsupported adapter/);
    await expect(publication(await mk({components:[{type:'action',label:'Wrap',adapterId:'wugnot-wrap-v1'}]}),d)).rejects.toThrow(/Unsupported adapter/); // wrong realm
    await expect(publication(await mk({realm:token,components:[{type:'read',label:'x',readId:'balances'}]}),d)).rejects.toThrow(/Unsupported adapter/);
    await expect(publication(await mk({id:'a'.repeat(60)}),d)).rejects.toThrow();
    await expect(publication(await mk({components:Array(30).fill({type:'text',text:'x'.repeat(2000)})}),d)).rejects.toThrow()});
  it('exports a call that sends no coins and cannot be widened by the manifest',async()=>{chain();const tx=await publication(await mk(),await dep(await digest(src)));expect(tx.msg).toHaveLength(1);expect(tx.msg[0].send).toBe('');expect(tx.msg[0].caller).toBe(p)});
});
