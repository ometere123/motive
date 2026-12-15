#!/usr/bin/env node
// Builds src/evidence/onyx.json (public, no secrets) from evidence/onyx/receipts. Each item is re-verifiable live from the Proof screen.
import {readFileSync,readdirSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
const dir=new URL('../evidence/onyx/receipts/',import.meta.url);
const meta={
 'deploy-outcomes':['Deploy outcomes guard','success','Package upload of the protected-outcome guard.'],
 'deploy-registry':['Deploy registry','success','Package upload of the app and recipe registry.'],
 'deploy-dokimioutcomes':['Deploy Dokimi guard','success','Package upload of the Dokimi outcome guard.'],
 'rollback-failing':['Registry publish + failing deadline guard','failure','Publish was applied, then the final guard panicked and the whole transaction was reverted.'],
 'rollback-corrected':['Corrected: registry publish + passing guard','success','Same publish with a valid deadline committed; it only succeeds as version 1 because the failed attempt was reverted.'],
 'payment-failing':['Native payment + failing balance guard','failure','A send followed by an impossible balance assertion; the send was reverted.'],
 'payment-corrected':['Corrected native payment','success','Same send with the right assertion committed.'],
 'dokimi-wugnot-failing':['Dokimi + WUGNOT with wrong final guard','failure','Two independent apps (Dokimi Register, WUGNOT Deposit) mutated state, then the final guard failed and both were reverted.'],
 'dokimi-wugnot-corrected':['Corrected Dokimi + WUGNOT composition','success','The corrected plan committed once: one experiment and one deposit.'],
 'multipay-failing':['Two-recipient payment, wrong final guard','failure','Two sends reverted by a failing final guard.'],
 'multipay-corrected':['Corrected two-recipient payment','success','Both sends committed with exact before/after balances.'],
 'baseline-sequential-send':['Baseline: payment as its own transaction','success','E24 baseline. The same kind of send without an atomic guard; it committed on its own.'],
 'recipe-publish-wrap-and-pay':['Registry: recipe published (wrap-and-pay v1)','success','A reusable recipe published by its author. It names reviewed adapters only and grants no authority.'],
 'registry-fork-wrap-review':['Registry: fork with parent digest','success','A fork published under a new ID, binding the digest of its parent version on-chain.'],
 'eq-atomic-failing':['Equivalent operations, ATOMIC: deposit + send + wrong final guard','failure','E24 equivalent comparison. The same deposit and send as the sequential run, in one transaction; the wrong final guard reverted both.'],
 'eq-seq-1-deposit':['Equivalent operations, SEQUENTIAL 1/3: deposit','success','E24 equivalent comparison. The deposit committed on its own.'],
 'eq-seq-2-send':['Equivalent operations, SEQUENTIAL 2/3: send','success','E24 equivalent comparison. The send committed on its own.'],
 'eq-seq-3-assert':['Equivalent operations, SEQUENTIAL 3/3: the same wrong assertion','failure','E24 equivalent comparison. The assertion failed, but the earlier deposit and send stay committed: nothing was reverted.'],
 'baseline-sequential-assert':['Baseline: balance assertion as a separate transaction','failure','E24 baseline. The assertion failed, but the earlier separate send stays committed: nothing was reverted.'],
};
const items=[];
for(const f of readdirSync(dir).filter(x=>x.endsWith('.receipt.txt'))){
 const id=f.replace('.receipt.txt','');if(!meta[id])continue;const t=readFileSync(new URL(f,dir),'utf8');
 const g=r=>r.exec(t)?.[1];
 let intended=null;if(existsSync(new URL(id+'.signed.json',dir))){const j=JSON.parse(readFileSync(new URL(id+'.signed.json',dir),'utf8'));intended={msg:j.msg,fee:j.fee,memo:j.memo}}
 items.push({id,intended,title:meta[id][0],expected:meta[id][1],summary:meta[id][2],height:g(/HEIGHT:\s+(\d+)/),hash:g(/TX HASH:\s+(\S+)/),sequence:g(/sequence=(\d+)/),gasUsed:g(/GAS USED:\s+(\d+)/),spentUgnot:g(/spentUgnot=(\d+)/)});
}
const rd=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const body=t=>({msg:t.msg,fee:t.fee,memo:t.memo});
const adena=rd('evidence/adena/run.json');
items.push({id:'adena-wallet-execution',intended:body(adena.reviewed),title:'Real Adena wallet execution (7 messages)',expected:'success',summary:'Isolated test account signed the reviewed seven-message transaction in the official Adena extension (the first request was rejected in the wallet). The wallet set a lower fee than reviewed (34,040 ugnot); MOTIVE accepts a lower fee only.',height:'1865115',hash:adena.hash,sequence:undefined,gasUsed:undefined,spentUgnot:'34040'});
items.push({id:'registry-deprecate-wugnot-wrap-review-v1',intended:{msg:[{'@type':'/vm.m_call',caller:'g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr',pkg_path:'gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/registry/v1',func:'Deprecate',args:['app','wugnot-wrap-review','1'],send:'',max_deposit:''}],fee:{gas_wanted:'30000000',gas_fee:'100000ugnot'},memo:''},title:'Registry: version deprecated by its publisher',expected:'success',summary:'The independent publisher deprecated version 1 of its own app; the registry accepts this only from the original publisher.',height:'1865823',hash:'aYY7YulRxkDKCb7N6Q1IY/XMUV035v7vAEQrwFzSr3Q=',gasUsed:'2421518'});
for(const n of [1,2]){const r=rd(`evidence/cli/run${n}/receipt.json`),v=rd(`evidence/cli/run${n}/review.json`),pr=rd(`evidence/cli/run${n}/params.json`);
 items.push({id:`cli-recipe-run-${n}`,intended:body(v.tx),title:`CLI execution of registry recipe wrap-and-pay v1 (run ${n}: wrap ${pr['wrap-amount']}, pay ${pr['pay-amount']})`,expected:'success',summary:'Recipe imported from the registry, parameters changed, fresh review approved by its SHA-256, signed with a local gnokey key, broadcast by the CLI and reconciled against the reviewed plan, with no web frontend.',height:r.height,hash:r.hash});}
items.sort((a,b)=>Number(a.height)-Number(b.height));
mkdirSync(new URL('../src/evidence/',import.meta.url),{recursive:true});
writeFileSync(new URL('../src/evidence/onyx.json',import.meta.url),JSON.stringify({network:'onyx-1',items},null,1)+'\n');
console.log(items.length,'items');
