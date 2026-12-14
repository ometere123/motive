#!/usr/bin/env node
import {parseDocument} from '../packages/core/document.ts';
// Read-only CLI. No transaction construction, key access or broadcast.
import {writeFile,readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compareDecodedTransaction} from '../packages/core/transaction-comparison.ts';
import {validateManifest} from '../packages/core/contracts.ts';
import {validateRecipe} from '../packages/core/recipe.ts';
import {getStatus, getRealmFunctions, discoverRealms, getNativeAccount, observeTransaction, getRealmSource} from '../packages/core/rpc.ts';
const usage='Usage: motive doctor --network <onyx-1|gnoland-1> | discover --network <network> --out <file> | inspect <realm> --network <network> | source <realm> --network <network> --file <name.gno> | account --network <network> --address <g1> | observe --network <network> --height <height> --hash <hash> --out <file> | validate --kind <manifest|recipe> --file <file> | compare-decoded --expected <file> --actual <file> --signer <address>';
try {
 const args=process.argv.slice(2); const command=args.shift(); let realm;
 if(command==='inspect' || command==='source') realm=args.shift();
 const options={};
 while(args.length){const key=args.shift();const val=args.shift();if(!key?.startsWith('--')||!val||key in options)throw new Error(usage);options[key]=val}
 if(!['doctor','discover','inspect','source','account','observe','validate','compare-decoded'].includes(command)) throw new Error(usage);
 if(command!=='compare-decoded' && command!=='validate' && !['onyx-1','gnoland-1'].includes(options['--network'])) throw new Error(usage);
 const allowed=command==='compare-decoded'?['--expected','--actual','--signer']:command==='validate'?['--kind','--file']:command==='account'?['--network','--address']:command==='observe'?['--network','--height','--hash','--out']:command==='discover'?['--network','--out']:command==='source'?['--network','--file']:['--network'];
 if(Object.keys(options).some(x=>!allowed.includes(x)))throw new Error(usage);
 const network=options['--network'];
 if(command==='validate') {if(!['manifest','recipe'].includes(options['--kind'])||!options['--file'])throw new Error(usage);const meta=await stat(options['--file']);if(!meta.isFile()||meta.size>32768)throw new Error('Invalid or oversized input file');const value=parseDocument(await readFile(options['--file'],'utf8'));const result=options['--kind']==='manifest'?validateManifest(value):validateRecipe(value);if(!result.success)throw new Error('Invalid schema: '+result.error.issues.map(x=>x.message).join('; '));console.log('Schema valid; publisher, adapters, state and execution are not verified.')}
 if(command==='compare-decoded') {
  if(!options['--expected'] || !options['--actual'] || !options['--signer'])throw new Error(usage);
  async function readBounded(path){const meta=await stat(path);if(!meta.isFile() || meta.size>1048576)throw new Error('Invalid or oversized input file');return JSON.parse(await readFile(path,'utf8'))}
  const result=compareDecodedTransaction(await readBounded(options['--expected']),await readBounded(options['--actual']),options['--signer']);
  console.log(JSON.stringify(result,null,2));if(!result.matches)process.exitCode=1;
 }
 if(command==='observe') {if(!options['--height']||!options['--hash']||!options['--out'])throw new Error(usage);const observation=await observeTransaction(network,options['--height'],options['--hash']);await writeFile(options['--out'],JSON.stringify(observation,null,2)+'\n',{flag:'wx'});console.log('Wrote node-reported block observation; inclusion proof, signature, review and outcome remain unverified.')}
 if(command==='account') {if(!options['--address'])throw new Error(usage);console.log(JSON.stringify(await getNativeAccount(network,options['--address']),null,2))}
 if(command==='doctor') {const status=await getStatus(network); console.log(JSON.stringify({...status,scope:'public status observation; not a state proof'},null,2))}
 if(command==='inspect') {if(!realm) throw new Error(usage);const status=await getStatus(network);if(status.catchingUp)throw new Error('RPC node is catching up');const functions=await getRealmFunctions(network,realm);console.log(JSON.stringify({network,realm,nodeHeightBeforeQuery:status.height,functions,scope:'read observation; writes not authorized'},null,2))}
 if(command==='source') {if(!realm || !options['--file'])throw new Error(usage);const status=await getStatus(network);if(status.catchingUp)throw new Error('RPC node is catching up');const source=await getRealmSource(network,realm,options['--file']);console.log(JSON.stringify({network,realm,file:options['--file'],nodeHeightBeforeQuery:status.height,sha256:createHash('sha256').update(source,'utf8').digest('hex'),scope:'node observation; not a state proof'},null,2))}
 if(command==='discover') {if(!options['--out'])throw new Error(usage);const result=await discoverRealms(network);await writeFile(options['--out'],JSON.stringify({...result,scope:'bounded observed paths; presence does not establish active applications'},null,2)+'\n',{flag:'wx'});console.log(`Wrote ${result.paths.length} observed paths to ${options['--out']}${result.mayBeIncomplete?' (may be incomplete)':''}`)}
} catch(error) {console.error(error instanceof Error?error.message:'Command failed');process.exitCode=1}
