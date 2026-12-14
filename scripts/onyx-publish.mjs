#!/usr/bin/env node
// Third-party publisher flow (no release-signer policy): build the canonical registry Publish tx with the SDK, sign with a
// named local key, broadcast to onyx-1. Usage: node scripts/onyx-publish.mjs <manifest.json> <key-name>
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {tmpdir,homedir} from 'node:os';import {join} from 'node:path';
import {loadDeployment, publication} from '@motive-gno/sdk';
const [file,key]=process.argv.slice(2);const RPC='https://rpc.onyx.testnets.gno.land';
const dep=loadDeployment(JSON.parse(readFileSync(new URL('../deployment/canonical.json',import.meta.url))),'onyx-1');
const tx=await publication(JSON.parse(readFileSync(file,'utf8')),dep);
const signer=tx.msg[0].caller;
const abci=async(p,d)=>{const u=new URL(RPC+'/abci_query');u.searchParams.set('path',JSON.stringify(p));u.searchParams.set('data','0x'+Buffer.from(d).toString('hex'));return Buffer.from((await (await fetch(u)).json()).result.response.ResponseBase.Data??'','base64').toString()};
const acct=JSON.parse(await abci('auth/accounts/'+signer,'')).BaseAccount;
const dir=mkdtempSync(join(tmpdir(),'pub-'));const p=join(dir,'tx.json');writeFileSync(p,JSON.stringify(tx));
const gk=new URL('../.tools/bin/gnokey',import.meta.url).pathname,home=process.env.MOTIVE_KEY_HOME??join(homedir(),'.motive','keys');
const run=(a,i)=>spawnSync(gk,a,{input:i,encoding:'utf8',env:{PATH:process.env.PATH,HOME:process.env.HOME}});
const s=run(['sign','-home',home,'-tx-path',p,'-chainid','onyx-1','-account-number',acct.account_number,'-account-sequence',acct.sequence,'-insecure-password-stdin',key],process.env.MOTIVE_KEY_PASSPHRASE+'\n');
if(s.status!==0){console.error('sign failed');process.exit(1)}
const b=run(['broadcast','-remote',RPC,p]);console.log(((b.stdout??'')+(b.stderr??'')).split('\n').filter(l=>/OK!|TX HASH|HEIGHT|GAS USED|rror/.test(l)).join('\n'));
