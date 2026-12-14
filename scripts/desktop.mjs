import {parseDocument} from '@motive-gno/sdk';
// Interactive Onyx-only signer. No broadcast on review, signing, or simulation.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,statSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {homedir} from 'node:os';
import {createInterface} from 'node:readline/promises';
import {verifyReview,requireFresh,reviewPayment} from '@motive-gno/sdk';
import {deployment} from './deployment.mjs';
const dep=deployment();
const [file,hash,mode]=process.argv.slice(2);
if(!file||!hash||!['check','sign','submit'].includes(mode)||statSync(file).size>32768)throw Error('Expected review.json trusted-review-hash check|sign|submit');
const approved=await verifyReview(parseDocument(readFileSync(file,'utf8')),hash,dep);
const {intent,account,sequence,tx}=approved;
const refresh=async()=>requireFresh(approved,await reviewPayment(intent,dep));
await refresh();
console.log(JSON.stringify(approved,null,2));
if(mode==='check')process.exit(0);
if(!process.stdin.isTTY||!process.stdout.isTTY)throw Error('Use an interactive desktop terminal');
if(intent.signer===dep.owner)throw Error('Deployment account reserved for budget-reviewed batches. Use a separate test account for personal transactions.');
const remote='https://rpc.latest.testnets.gno.land:443';
const dir=join(homedir(),'.motive','onyx-1',intent.signer,account+'-'+sequence);
mkdirSync(dir,{recursive:true,mode:0o700});
const unsigned=join(dir,'approval.json'),signed=join(dir,'tx.signed.json');
const run=(args,stdio='pipe')=>execFileSync(resolve('.tools/bin/gnokey'),args,{encoding:'utf8',stdio,timeout:120000});
const go=(...args)=>execFileSync(resolve('.tools/go/bin/go'),['-C','tools/txinspect','run',...args],{encoding:'utf8'});
const confirm=async word=>{
 const terminal=createInterface({input:process.stdin,output:process.stdout});
 try{
  const answer=await terminal.question('Type '+word+' '+hash.slice(0,12)+' for this Onyx transaction or press Enter to cancel: ');
  if(answer!==word+' '+hash.slice(0,12))throw Error('Cancelled');
 }finally{terminal.close()}
};
const save=(name,data)=>writeFileSync(name,data,{flag:'wx',mode:0o600});
if(mode==='sign'){
 await confirm('SIGN');
 await refresh();
 save(unsigned,JSON.stringify(tx));
 save(signed,JSON.stringify(tx));
 run(['sign','-chainid','onyx-1','-account-number',account,'-account-sequence',sequence,'-tx-path',signed,intent.signer],'inherit');
}
if(readFileSync(unsigned,'utf8')!==JSON.stringify(tx))throw Error('Approval mismatch');
const verify=()=>go('./cmd/txverify','-chain','onyx-1','-account',account,'-sequence',sequence,'-signer',intent.signer,unsigned,signed);
verify();
const id=go('.',signed).match(/^hash_base64=(.+)$/m)?.[1];
if(!id)throw Error('Missing transaction hash');
console.log('Expected transaction hash',id);
await refresh();
const result=run(['broadcast','-dry-run','-remote',remote,signed]);
const gas=Number(result.match(/^GAS USED:\s*(\d+)$/m)?.[1]);
if(!/^OK!$/m.test(result)||!(gas>0&&gas<=Number(tx.fee.gas_wanted)))throw Error('Simulation failed or unknown');
console.log('gnokey dry-run gas',gas,'No transaction sent.');
if(mode==='submit'){
 await confirm('BROADCAST');
 await refresh();
 verify();
 if(!go('.',signed).includes('hash_base64='+id))throw Error('Signed document changed');
 save(join(dir,'attempt'),id);
 try{
  const response=run(['broadcast','-remote',remote,signed]);
  const height=response.match(/^HEIGHT:\s*([1-9]\d*)$/m)?.[1];
  if(!height||!response.includes(id)||!/^OK!$/m.test(response))throw Error();
  console.log('Node returned height',height,'Verify with scripts/receipt.mjs before relying on the result.');
 }catch{throw Error('Failure or unknown result. Reconcile '+id+' before any further action. Do not retry.')}
}
