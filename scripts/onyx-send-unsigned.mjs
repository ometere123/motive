#!/usr/bin/env node
// Third-party flow (no release-signer policy): sign an already-built unsigned tx with a named local key and broadcast to onyx-1.
// Usage: node scripts/onyx-send-unsigned.mjs <unsigned-tx.json> <key-name>
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {tmpdir,homedir} from 'node:os';import {join} from 'node:path';
const [file,key]=process.argv.slice(2);const RPC='https://rpc.onyx.testnets.gno.land';
const tx=JSON.parse(readFileSync(file,"utf8"));
const signer=tx.msg[0].caller??tx.msg[0].from_address;
const abci=async(p,d)=>{const u=new URL(RPC+'/abci_query');u.searchParams.set('path',JSON.stringify(p));u.searchParams.set('data','0x'+Buffer.from(d).toString('hex'));return Buffer.from((await (await fetch(u)).json()).result.response.ResponseBase.Data??'','base64').toString()};
const acct=JSON.parse(await abci('auth/accounts/'+signer,'')).BaseAccount;
const dir=mkdtempSync(join(tmpdir(),'pub-'));const p=join(dir,'tx.json');writeFileSync(p,JSON.stringify(tx));
const gk=new URL('../.tools/bin/gnokey',import.meta.url).pathname,home=process.env.MOTIVE_KEY_HOME??join(homedir(),'.motive','keys');
const run=(a,i)=>spawnSync(gk,a,{input:i,encoding:'utf8',env:{PATH:process.env.PATH,HOME:process.env.HOME}});
const s=run(['sign','-home',home,'-tx-path',p,'-chainid','onyx-1','-account-number',acct.account_number,'-account-sequence',acct.sequence,'-insecure-password-stdin',key],process.env.MOTIVE_KEY_PASSPHRASE+'\n');
if(s.status!==0){console.error('sign failed');process.exit(1)}
const b=run(['broadcast','-remote',RPC,p]);console.log(((b.stdout??'')+(b.stderr??'')).split('\n').filter(l=>/OK!|TX HASH|HEIGHT|GAS USED|rror/.test(l)).join('\n'));
