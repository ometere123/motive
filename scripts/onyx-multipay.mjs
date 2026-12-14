#!/usr/bin/env node
// Multi-recipient protected native payment on Onyx: baseline guards, two sends, exact final guards. stage=fail uses a wrong final amount.
import {readFileSync,writeFileSync} from "node:fs";
const [stage,out]=process.argv.slice(2);const RPC="https://rpc.onyx.testnets.gno.land";
const o=JSON.parse(readFileSync(new URL("../deployment/canonical.json",import.meta.url))).canonicalAddress;
const recips=[readFileSync(new URL("../deployment/demo-publisher.address",import.meta.url),"utf8").trim(),readFileSync(new URL("../deployment/demo-recipient.address",import.meta.url),"utf8").trim()];
const abci=async(p,d)=>{const u=new URL(RPC+"/abci_query");u.searchParams.set("path",JSON.stringify(p));u.searchParams.set("data","0x"+Buffer.from(d).toString("hex"));return Buffer.from((await (await fetch(u)).json()).result.response.ResponseBase.Data??"","base64").toString()};
const bal=async a=>BigInt(JSON.parse(await abci("bank/balances/"+a,"")).replace("ugnot","")||0);
const h=BigInt(JSON.parse(await (await fetch(RPC+"/status")).text()).result.sync_info.latest_block_height);
const g="gno.land/r/"+o+"/motive/outcomes/v1";const amt=[150000n,250000n];const start=[];for(const r of recips)start.push(await bal(r).catch(()=>0n));
const call=(f,args)=>({"@type":"/vm.m_call",caller:o,send:"",pkg_path:g,func:f,args,max_deposit:""});
const send=(to,n)=>({"@type":"/bank.MsgSend",from_address:o,to_address:to,amount:n+"ugnot"});
const msg=[call("AssertDeadline",[o,String(h+400n)]),...recips.map((r,i)=>call("AssertNativeExact",[o,r,String(start[i])])),...recips.map((r,i)=>send(r,amt[i])),
 ...recips.map((r,i)=>call("AssertNativeExact",[o,r,String(start[i]+amt[i]+(stage==="fail"&&i===1?1n:0n))]))];
writeFileSync(out,JSON.stringify({msg,fee:{gas_wanted:"30000000",gas_fee:"500000ugnot"},signatures:null,memo:"motive multi-recipient "+stage}));console.log(JSON.stringify({start:start.map(String)}));
