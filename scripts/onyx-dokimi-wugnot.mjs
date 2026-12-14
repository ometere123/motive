#!/usr/bin/env node
// Builds the public Onyx composition of two independent apps (Dokimi experiment registration + WUGNOT wrap) protected by
// MOTIVE guards. stage=fail ends with a wrong final WUGNOT assertion (rolls back BOTH app mutations); stage=ok is the corrected plan.
// Usage: node scripts/onyx-dokimi-wugnot.mjs <fail|ok> <out.json>
import {readFileSync, writeFileSync} from 'node:fs';
const [stage,out]=process.argv.slice(2);const RPC='https://rpc.onyx.testnets.gno.land';
const c=JSON.parse(readFileSync(new URL('../deployment/canonical.json',import.meta.url)));const o=c.canonicalAddress;
const abci=async(p,d)=>{const u=new URL(RPC+'/abci_query');u.searchParams.set('path',JSON.stringify(p));u.searchParams.set('data','0x'+Buffer.from(d).toString('hex'));const r=(await (await fetch(u)).json()).result.response.ResponseBase;if(r.Error)throw Error(JSON.stringify(r.Error));return Buffer.from(r.Data??'','base64').toString()};
const evalInt=async e=>{const t=await abci('vm/qeval',e);const m=/\((\d+) u?int/.exec(t);if(!m)throw Error('unparseable '+t);return BigInt(m[1])};
const height=BigInt(JSON.parse(await (await fetch(RPC+'/status')).text()).result.sync_info.latest_block_height);
const dok='gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1';
const startWug=await evalInt(`gno.land/r/gnoland/wugnot.BalanceOf("${o}")`);const count=await evalInt(`${dok}.Count()`);
const wrap=100000n;const g=p=>`gno.land/r/${o}/motive/${p}/v1`;
const call=(pkg,func,args,send='',dep='')=>({'@type':'/vm.m_call',caller:o,send,pkg_path:pkg,func,args,max_deposit:dep});
const plan=['MOTIVE composition probe','Guards make independent app mutations atomic','completion-rate','manual','guarded','increase','5',String(100)];
const finalWug=stage==='fail'?startWug+wrap*2n:startWug+wrap;
const tx={msg:[call(g('outcomes'),'AssertDeadline',[o,String(height+400n)]),call(g('dokimioutcomes'),'AssertCount',[o,String(count)]),call(g('outcomes'),'AssertWugnotExact',[o,o,String(startWug)]),
 call(dok,'Register',plan,'','1000000ugnot'),call('gno.land/r/gnoland/wugnot','Deposit',[],`${wrap}ugnot`,'1000000ugnot'),
 call(g('dokimioutcomes'),'AssertPlan',[o,String(count+1n),...plan]),call(g('outcomes'),'AssertWugnotExact',[o,o,String(finalWug)])],
 fee:{gas_wanted:'50000000',gas_fee:'1000000ugnot'},signatures:null,memo:'motive dokimi+wugnot '+stage};
writeFileSync(out,JSON.stringify(tx));console.log(JSON.stringify({startWug:String(startWug),count:String(count),height:String(height)}));
