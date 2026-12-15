// Regenerates vectors/plan-digests.json from the TypeScript implementation.
import {composePlan} from '../packages/sdk/src/plan.ts';import {writeFileSync} from 'node:fs';
const s='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er',r='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr';
const guard=`gno.land/r/${s}/motive/outcomes/v1`;
const base={network:'onyx-1',signer:s,guard,before:[{func:'AssertCaller',args:[s]}],actions:[{'@type':'/bank.MsgSend',to_address:r,amount:'1000ugnot'}],after:[{func:'AssertNativeAtLeast',args:[s,'1']}],fee:{gasWanted:'30000000',gasFeeUgnot:'100000'},memo:''};
const cases={
 'baseline':base,
 'different-fee':{...base,fee:{gasWanted:'30000000',gasFeeUgnot:'100001'}},
 'different-network':{...base,network:'gnoland-1'},
 'different-signer':{...base,signer:r,before:[{func:'AssertCaller',args:[r]}],after:[{func:'AssertNativeAtLeast',args:[r,'1']}]},
 'unicode-memo':{...base,memo:'café ✓ \u0000 "quoted" \\ back'},
 'two-actions-order-a':{...base,actions:[{'@type':'/bank.MsgSend',to_address:r,amount:'1000ugnot'},{'@type':'/bank.MsgSend',to_address:s,amount:'2ugnot'}]},
 'two-actions-order-b':{...base,actions:[{'@type':'/bank.MsgSend',to_address:s,amount:'2ugnot'},{'@type':'/bank.MsgSend',to_address:r,amount:'1000ugnot'}]},
 'large-amount':{...base,actions:[{'@type':'/bank.MsgSend',to_address:r,amount:'9223372036854775807ugnot'}]},
};
const out=[];for(const [name,input] of Object.entries(cases)){const plan=await composePlan(input);const {digest,...body}=plan;out.push({name,body,digest})}
writeFileSync('vectors/plan-digests.json',JSON.stringify({description:'canonical plan body (sorted keys, no whitespace, UTF-8) -> SHA-256 hex',vectors:out},null,1)+'\n');console.log(out.length,'vectors');
