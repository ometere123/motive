#!/usr/bin/env node
// Independent check: on-chain qfile source digests equal deployment/canonical.json for each package. Read-only.
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const c=JSON.parse(readFileSync(new URL('../deployment/canonical.json',import.meta.url)));const RPC='https://rpc.onyx.testnets.gno.land';
const q=async(path,data)=>{const u=new URL(RPC+'/abci_query');u.searchParams.set('path',JSON.stringify(path));u.searchParams.set('data','0x'+Buffer.from(data).toString('hex'));const r=(await (await fetch(u)).json()).result.response.ResponseBase;if(r.Error)throw new Error(JSON.stringify(r.Error));return Buffer.from(r.Data??'','base64')};
if(JSON.parse((await (await fetch(RPC+'/status')).text())).result.node_info.network!=='onyx-1')throw new Error('not onyx-1');
let bad=0;for(const [k,sub,file] of [['outcomes','outcomes','outcomes.gno'],['dokimiOutcomes','dokimioutcomes','guard.gno'],['registry','registry','registry.gno']]){
 const src=await q('vm/qfile',`gno.land/r/${c.canonicalAddress}/motive/${sub}/v1/${file}`);const h=createHash('sha256').update(src).digest('hex');
 const ok=h===c.packages[k];if(!ok)bad++;console.log(ok?'MATCH':'MISMATCH',sub,h)}
process.exit(bad?1:0);
