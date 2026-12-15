// E25: one test per required negative case, against the real plan/compare/decode code.
import {describe,expect,it} from 'vitest';
import {composePlan,verifyAgainstPlan} from './plan.ts';
import {compareDecodedTransaction} from './transaction-comparison.ts';
import {compilePayment} from './onyx.ts';
import {loadDeployment} from './release.ts';
import {validateManifest} from '@motive-gno/schema';
import {parseMarkdown,safeHref} from './markdown.ts';
const s='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er',r='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr',x='g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const guard=`gno.land/r/${s}/motive/outcomes/v1`;
const input={network:'onyx-1',signer:s,guard,before:[],actions:[{'@type':'/bank.MsgSend',to_address:r,amount:'1000ugnot'}],after:[{func:'AssertNativeAtLeast',args:[s,'1']}],fee:{gasWanted:'30000000',gasFeeUgnot:'100000'}};
const dep=loadDeployment({schemaVersion:1,status:'ACTIVE',network:'onyx-1',canonicalAddress:s,packages:{}},'onyx-1');
const body=async()=>JSON.parse(JSON.stringify((await composePlan(input)).tx));
describe('E25 negative cases',()=>{
  it('wrong recipient is detected',async()=>{const t=await body();t.msg[0].to_address=x;expect(compareDecodedTransaction((await composePlan(input)).tx,t,s).matches).toBe(false)});
  it('wrong token / realm is detected',async()=>{const t=await body();t.msg.at(-1).pkg_path=`gno.land/r/${x}/other/v1`;expect(compareDecodedTransaction((await composePlan(input)).tx,t,s).matches).toBe(false)});
  it('changed version of the guard is detected',async()=>{const t=await body();t.msg.at(-1).pkg_path=guard.replace('/v1','/v2');expect(compareDecodedTransaction((await composePlan(input)).tx,t,s).matches).toBe(false)});
  it('an appended message is detected',async()=>{const t=await body();t.msg.push({...t.msg[0]});expect(compareDecodedTransaction((await composePlan(input)).tx,t,s).matches).toBe(false)});
  it('reordered messages are detected',async()=>{const t=await body();t.msg.reverse();expect(compareDecodedTransaction((await composePlan(input)).tx,t,s).matches).toBe(false)});
  it('a wrong fee is detected',async()=>{const t=await body();t.fee.gas_fee='1ugnot';expect(compareDecodedTransaction((await composePlan(input)).tx,t,s).matches).toBe(false)});
  it('allowance excess: the compiler never emits an approval message',()=>{
    const tx=compilePayment({network:'onyx-1',signer:s,wrap:'1000',payment:{recipient:r,amount:'17'}},{height:'42',native:'2000000',wrapped:'0',recipientBalance:'0'},dep);
    expect(JSON.stringify(tx)).not.toMatch(/Approve|IncreaseAllowance|TransferFrom/)});
  it('an expired plan is rejected: past the deadline the review is stale',async()=>{
    const {requireFresh}=await import('./onyx.ts');
    const a:any={version:1,...compilePayment({network:'onyx-1',signer:s,wrap:'1000',payment:{recipient:r,amount:'17'}},{height:'42',native:'2000000',wrapped:'0',recipientBalance:'0'},dep),account:'1',sequence:'1'};
    const later={...a,sha256:'x',observed:{...a.observed,height:'102'}};
    expect(()=>requireFresh(a,later)).toThrow()});
  it('wrong network is rejected on verification',async()=>{const p=await composePlan(input);const v=await verifyAgainstPlan(p,p.tx,{network:'gnoland-1',height:'1',nodeReportedResult:'success'});expect(v.verdict).toBe('wrong-network')});
  it('unsupported context (mainnet without authorization) is refused',()=>{expect(()=>loadDeployment({schemaVersion:1,status:'ACTIVE',network:'gnoland-1',canonicalAddress:s,packages:{}},'gnoland-1')).toThrow(/not authorized/)});
  it('malicious manifest components, hosts and links are refused',()=>{
    const m={schemaVersion:1,id:'a',version:1,name:'A',network:'onyx-1',realm:guard,publisher:s};
    for(const c of [{type:'iframe',src:'https://evil.example'},{type:'script',text:'alert(1)'},{type:'action',label:'x',adapterId:'../../etc'}])expect(validateManifest({...m,components:[c]}).success).toBe(false);
    expect(safeHref('javascript:alert(1)')).toBeUndefined();expect(JSON.stringify(parseMarkdown('[x](javascript:alert(1))'))).not.toMatch(/javascript:/)});
});
