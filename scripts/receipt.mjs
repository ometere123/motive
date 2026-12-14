import {parseDocument} from '@motive-gno/sdk';
// Read only. Use the hash from the final review on the signing device.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {verifyReview} from '@motive-gno/sdk';
import {deployment} from './deployment.mjs';
import {observeTransaction} from '@motive-gno/sdk';

const [file,approvedHash,height,hash]=process.argv.slice(2);
if(!hash||statSync(file).size>32768)throw Error('Expected review.json approved-sha256 height tx-hash');
const review=await verifyReview(parseDocument(readFileSync(file,'utf8')),approvedHash,deployment());
const obs=await observeTransaction('onyx-1',height,hash);
const dir=mkdtempSync(join(tmpdir(),'motive-receipt-'));
try{
 const go=(...args)=>execFileSync(resolve('.tools/go/bin/go'),['-C','tools/txinspect','run',...args],{encoding:'utf8'});
 const raw=join(dir,'raw'),signed=join(dir,'signed'),approval=join(dir,'approval');
 writeFileSync(raw,obs.transactionBase64);
 const decoded=JSON.parse(go('.','--decode-base64',raw));
 if(decoded.hashBase64!==obs.hashBase64)throw Error('Nonmatching transaction');
 writeFileSync(signed,JSON.stringify(decoded.transaction));
 writeFileSync(approval,JSON.stringify(review.tx));
 go('./cmd/txverify','-chain','onyx-1','-account',review.account,'-sequence',review.sequence,'-signer',review.intent.signer,approval,signed);
 if(obs.nodeReportedResult==='success'&&BigInt(height)>BigInt(review.deadline))throw Error('Unexpected result beyond deadline');
 console.log(JSON.stringify({network:obs.network,height,blockHash:obs.blockHash,hash:obs.hashBase64,index:obs.index,
   approvedHash,signer:review.intent.signer,matchedSignedMessages:review.tx.msg,
   nodeReportedResult:obs.nodeReportedResult,observedAt:obs.observedAt,
   limitation:'Public RPC trust. No consensus proof, independent post-state proof or attribution of failure to a particular assertion.'},null,2));
}finally{rmSync(dir,{recursive:true})}
