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
 'baseline-sequential-assert':['Baseline: balance assertion as a separate transaction','failure','E24 baseline. The assertion failed, but the earlier separate send stays committed: nothing was reverted.'],
};
const items=[];
for(const f of readdirSync(dir).filter(x=>x.endsWith('.receipt.txt'))){
 const id=f.replace('.receipt.txt','');if(!meta[id])continue;const t=readFileSync(new URL(f,dir),'utf8');
 const g=r=>r.exec(t)?.[1];
 let intended=null;if(existsSync(new URL(id+'.signed.json',dir))){const j=JSON.parse(readFileSync(new URL(id+'.signed.json',dir),'utf8'));intended={msg:j.msg,fee:j.fee,memo:j.memo}}
 items.push({id,intended,title:meta[id][0],expected:meta[id][1],summary:meta[id][2],height:g(/HEIGHT:\s+(\d+)/),hash:g(/TX HASH:\s+(\S+)/),sequence:g(/sequence=(\d+)/),gasUsed:g(/GAS USED:\s+(\d+)/),spentUgnot:g(/spentUgnot=(\d+)/)});
}
items.sort((a,b)=>Number(a.height)-Number(b.height));
mkdirSync(new URL('../src/evidence/',import.meta.url),{recursive:true});
writeFileSync(new URL('../src/evidence/onyx.json',import.meta.url),JSON.stringify({network:'onyx-1',items},null,1)+'\n');
console.log(items.length,'items');
