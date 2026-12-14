#!/usr/bin/env node
// Baseline for E24: the same intent executed as SEPARATE transactions (no atomic guard). stage=send builds the payment alone;
// stage=assert builds the failing balance assertion alone. Compare with payment-failing (atomic: the send is reverted).
import {readFileSync,writeFileSync} from 'node:fs';
const [stage,out]=process.argv.slice(2);
const o=JSON.parse(readFileSync(new URL('../deployment/canonical.json',import.meta.url))).canonicalAddress;
const r=readFileSync(new URL('../deployment/demo-recipient.address',import.meta.url),'utf8').trim();
const g=`gno.land/r/${o}/motive/outcomes/v1`;
const send={'@type':'/bank.MsgSend',from_address:o,to_address:r,amount:'100000ugnot'};
const assert={'@type':'/vm.m_call',caller:o,send:'',pkg_path:g,func:'AssertNativeExact',args:[o,r,'1'],max_deposit:''};
writeFileSync(out,JSON.stringify({msg:[stage==='send'?send:assert],fee:{gas_wanted:'30000000',gas_fee:'500000ugnot'},signatures:null,memo:'motive sequential baseline '+stage}));
