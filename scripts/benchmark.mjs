import {compilePayment,loadDeployment} from '@motive-gno/sdk';
import {fixtureOwner as owner} from './deployment.mjs';
const dep=loadDeployment({schemaVersion:1,status:'ACTIVE',network:'onyx-1',canonicalAddress:owner,packages:{}},'onyx-1');
const samples=[];
for(let i=0;i<1000;i++){
 const start=performance.now();
 compilePayment({network:'onyx-1',signer:owner,wrap:'1000'},{native:'300000000',height:'1',wrapped:'0'},dep);
 samples.push(performance.now()-start);
}
samples.sort((a,b)=>a-b);
console.log(JSON.stringify({scope:'local compiler only, synthetic inputs',node:process.version,samples:samples.length,medianMs:samples[499],p95Ms:samples[949]}));
