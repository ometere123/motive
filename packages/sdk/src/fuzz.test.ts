import {describe,expect,it} from 'vitest';
import {decodePage,decodeHistory} from './index.ts';
import {parseMarkdown} from './markdown.ts';
import {parseWorkspace} from './workspace.ts';
import {importRecipe,exampleRecipe} from './recipe-intent.ts';
import {decodeTransaction} from './tx-decode.ts';
import {decodeHandoff,encodeHandoff} from './wallet.ts';
import {observeTransaction,getNativeAccount} from './rpc.ts';
// Deterministic mutation fuzzing (xorshift): every parser must either succeed or throw/return a controlled failure, within a time bound.
let seed=0x9e3779b9;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2**32};
const pick=<T,>(a:T[])=>a[Math.floor(rnd()*a.length)]!;
const junk=['','\u0000','\n','|','{','}','[',']','"','\\','null','0','-1','9'.repeat(40),'\u202e','😀','%','\r\n','g1','--','0x','=','😀'.repeat(50)];
function mutate(s:string){let o=s;for(let i=0,n=1+Math.floor(rnd()*6);i<n;i++){const at=Math.floor(rnd()*(o.length+1)),k=rnd();
 o=k<.3?o.slice(0,at)+pick(junk)+o.slice(at):k<.6?o.slice(0,at)+o.slice(at+1+Math.floor(rnd()*8)):k<.8?o.slice(0,Math.floor(rnd()*o.length)):o+pick(junk).repeat(1+Math.floor(rnd()*20))}return o}
const bounded=async(f:()=>unknown|Promise<unknown>)=>{const t=Date.now();try{await f()}catch(e){expect(e).toBeInstanceOf(Error)}expect(Date.now()-t).toBeLessThan(1500)};
const N=300;
describe('mutation fuzzing',()=>{
 const o='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er';
 it('registry decoders never crash',async()=>{const base=`2\n${o}:app:demo:1|${'a'.repeat(64)}|false||7b7d`;for(let i=0;i<N;i++){const m=mutate(base);await bounded(()=>decodePage(m));await bounded(()=>decodeHistory(m))}});
 it('markdown parser never throws and is size-bounded',()=>{for(let i=0;i<N;i++){const r=parseMarkdown(mutate('# t\n\n**b** [l](https://x.y) `c`\n- i\n```\nc\n```'));expect(r.blocks.length).toBeLessThanOrEqual(400)}});
 it('workspace and recipe importers fail closed',()=>{for(let i=0;i<N;i++){const w=parseWorkspace(mutate(JSON.stringify({format:'motive-workspace',version:1,pins:[],installed:{'onyx-1':[],'gnoland-1':[]},activity:{'onyx-1':[],'gnoland-1':[]}})));if(w.ok)expect(Object.keys(w.writes)).toHaveLength(5);
  const r=importRecipe(mutate(JSON.stringify(exampleRecipe)));expect(typeof r.ok).toBe('boolean')}});
 it('transaction decoder rejects or decodes any bytes safely',async()=>{const valid=btoa(String.fromCharCode(0x0a,0x00));for(let i=0;i<N;i++){const bytes=Uint8Array.from({length:Math.floor(rnd()*80)},()=>Math.floor(rnd()*256));await bounded(()=>decodeTransaction(btoa(String.fromCharCode(...bytes))));await bounded(()=>decodeTransaction(mutate(valid)))}});
 it('handoff decoder ignores malformed fragments',()=>{const link=encodeHandoff({signer:o,wrap:'1000'},'https://x.test');const frag=link.slice(link.indexOf('#'));for(let i=0;i<N;i++){const r=decodeHandoff(mutate(frag));if(r)expect(r.signer).toMatch(/^g1[0-9a-z]{38}$/)}});
 it('RPC readers survive hostile responses',async()=>{
  const bad=(body:string,status=200):typeof fetch=>(async()=>new Response(body,{status}))as typeof fetch;
  for(let i=0;i<60;i++){const body=mutate('{"result":{"response":{"ResponseBase":{"Data":"AAAA","Error":null}}}}');
   await bounded(()=>getNativeAccount('onyx-1',o,bad(body)));await bounded(()=>observeTransaction('onyx-1','100','A'.repeat(43)+'=',bad(body)));}
  for(const status of [404,429,500,502])await bounded(()=>getNativeAccount('onyx-1',o,bad('x',status)));
 });
 it('RPC readers bound a never-ending response',async()=>{const hang:typeof fetch=((_u:unknown,init?:RequestInit)=>new Promise((_,rej)=>init?.signal?.addEventListener('abort',()=>rej(new Error('aborted')))))as typeof fetch;
  const t=Date.now();await expect(getNativeAccount('onyx-1',o,hang,200)).rejects.toThrow();expect(Date.now()-t).toBeLessThan(3000)});
});
