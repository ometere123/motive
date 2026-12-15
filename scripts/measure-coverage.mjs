#!/usr/bin/env node
// Bounded, read-only measurement of Onyx realm coverage. Samples one realm per distinct namespace (up to LIMIT) and records whether Render and exported functions are readable.
// Output is a public observation, not an endorsement, and says nothing about whether a realm is safe to write to.
import {discoverRealms,renderRealm,getRealmFunctions,getStatus} from '../packages/sdk/dist/index.js';
import {writeFileSync} from 'node:fs';
const LIMIT=Number(process.env.LIMIT??250);
const st=await getStatus('onyx-1');const all=await discoverRealms('onyx-1');
const paths=all.paths;
const ns=p=>p.split('/')[2];const first=new Map();for(const p of paths){const n=ns(p);if(!first.has(n))first.set(n,p)}
const sample=[...first.values()].slice(0,LIMIT);const out=[];let i=0;
async function work(){while(i<sample.length){const p=sample[i++];const row={path:p,render:false,functions:0};
 try{const r=await renderRealm('onyx-1',p);row.render=typeof r==='string'&&r.length>0}catch{}
 try{const f=await getRealmFunctions('onyx-1',p);row.functions=f.filter(x=>x&&typeof x.FuncName==='string'&&/^[A-Z]/.test(x.FuncName)).length}catch{}
 out.push(row)}}
await Promise.all(Array.from({length:6},work));
const readable=out.filter(r=>r.render).length,interactive=out.filter(r=>r.functions>0).length,both=out.filter(r=>r.render&&r.functions>0).length;
const summary={observedAt:new Date().toISOString(),height:st.height,packages:paths.length,namespaces:first.size,sampled:out.length,readable,withExportedFunctions:interactive,readableAndExportingFunctions:both,
 testedWriteRealms:['gno.land/r/gnoland/wugnot (Deposit, reviewed, executed)','Dokimi v1 (Register, reviewed, executed)','MOTIVE outcomes v1 / dokimioutcomes v1 (guards, executed)','MOTIVE registry v1 (Publish, Fork, Deprecate, recipe publish; executed)'],
 note:'Sampled one realm per namespace; counts are lower bounds of the sample, not of the chain. No write was attempted on sampled realms.'};
writeFileSync(new URL('../evidence/coverage-2026-12-15.json',import.meta.url),JSON.stringify({summary,rows:out.sort((a,b)=>a.path.localeCompare(b.path))},null,1));console.log(JSON.stringify(summary,null,1));
