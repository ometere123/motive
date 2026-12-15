import type {Deployment} from './release.ts';
import {manifestSchema, recipeSchema, type Manifest, type Recipe} from '@motive-gno/schema';
import {checkFile, digest, token} from './onyx.ts';
import {getStatus, renderRealm} from './rpc.ts';

async function registryReady(deployment:Deployment){
  const fingerprint=deployment.sourceDigests.registry;
  if(!fingerprint)throw Error('Deployment lacks a verified registry source digest');
  const status=await getStatus('onyx-1');
  if(status.catchingUp)throw Error('Onyx is catching up');
  await checkFile(deployment.paths.registry,'registry.gno',fingerprint);
}

export async function publication(input:unknown,deployment:Deployment){
  const paths=deployment.paths;
  const app=manifestSchema.parse(input);
  const body=JSON.stringify(app);
  if(app.network!=='onyx-1'||app.id.length>48||new TextEncoder().encode(body).length>8192)throw Error('Unsupported manifest size, network or ID');
  if(app.components.some(c=>(c.type==='action'&&(app.realm!==token||c.adapterId!=='wugnot-wrap-v1'))||(c.type==='read'&&c.readId!=='realm-render')))throw Error('Unsupported adapter');
  await registryReady(deployment);
  await renderRealm(app.network,app.realm);
  const args=['app',app.id,String(app.version),await digest(body),body];
  return {msg:[{'@type':'/vm.m_call',caller:app.publisher,pkg_path:paths.registry,func:'Publish',args,send:'',max_deposit:'3000000ugnot'}],
    fee:{gas_wanted:'50000000',gas_fee:'100000ugnot'},memo:'',signatures:null};
}

export async function decodePage(text:string){
  const [count,...rows]=text.split('\n');
  if(!/^([0-9]{1,6})$/.test(count)||Number(count)>100000||rows.length>5)throw Error('Invalid registry page');
  const apps:Manifest[]=[];
  for(const row of rows){
    const [identity,hash,deprecated,,hex,...rest]=row.split('|');
    if(rest.length||deprecated!=='false'||!/^([0-9a-f]{2}){1,8192}$/.test(hex))continue;
    try{
      const payload=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(hex.match(/../g)!,v=>parseInt(v,16)));
      if(await digest(payload)!==hash)continue;
      const app=manifestSchema.parse(JSON.parse(payload));
      if(identity!==[app.publisher,'app',app.id,app.version].join(':')||app.network!=='onyx-1'||JSON.stringify(app)!==payload)continue;
      apps.push(app);
    }catch{continue}
  }
  return {apps,total:Number(count)};
}
export async function registryPage(start:number,deployment:Deployment){
  await registryReady(deployment);
  return decodePage(await renderRealm('onyx-1',deployment.paths.registry,fetch,8000,String(start)));
}

/** Digest the registry stores for a manifest: SHA-256 of the normalized, strictly validated JSON. */
export async function manifestDigest(input:unknown){
  return digest(JSON.stringify(manifestSchema.parse(input)));
}

export type HistoryRow={identity:string;kind:'app'|'recipe';publisher:string;id:string;version:number;deprecated:boolean;parent?:{publisher:string;kind:string;id:string;version:number;digest:string};valid:boolean;app?:Manifest;recipe?:Recipe};
/** Every registry row including deprecated ones and forks, with per-row validity. Used for version history and provenance; never grants authority. */
export async function decodeHistory(text:string):Promise<{rows:HistoryRow[];total:number}>{
 const [count,...lines]=text.split('\n');
 if(!/^([0-9]{1,6})$/.test(count)||Number(count)>100000||lines.length>5)throw Error('Invalid registry page');
 const rows:HistoryRow[]=[];
 for(const line of lines){
  const [identity,hash,dep,parent,hex,...rest]=line.split('|');
  const m=/^(g1[0-9a-z]{38}):(app|recipe):([a-z][a-z0-9-]{0,47}):([1-9][0-9]{0,5})$/.exec(identity??'');
  if(rest.length||!m||!/^[0-9a-f]{64}$/.test(hash??'')||!['true','false'].includes(dep??''))continue;
  const row:HistoryRow={identity:identity!,kind:m[2] as 'app'|'recipe',publisher:m[1]!,id:m[3]!,version:Number(m[4]),deprecated:dep==='true',valid:false};
  const pm=/^(g1[0-9a-z]{38}):(app|recipe):([a-z][a-z0-9-]{0,47}):([1-9][0-9]{0,5}):([0-9a-f]{64})$/.exec(parent??'');
  if(pm)row.parent={publisher:pm[1]!,kind:pm[2]!,id:pm[3]!,version:Number(pm[4]),digest:pm[5]!};
  try{
   if(m[2]==='app'&&/^([0-9a-f]{2}){1,8192}$/.test(hex??'')){
    const payload=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(hex!.match(/../g)!,v=>parseInt(v,16)));
    const app=manifestSchema.parse(JSON.parse(payload));
    row.valid=await digest(payload)===hash&&app.publisher===row.publisher&&app.id===row.id&&app.version===row.version&&app.network==='onyx-1'&&JSON.stringify(app)===payload;
    if(row.valid)row.app=app;
   }
   if(m[2]==='recipe'&&/^([0-9a-f]{2}){1,8192}$/.test(hex??'')){
    const payload=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(hex!.match(/../g)!,v=>parseInt(v,16)));
    const recipe=recipeSchema.parse(JSON.parse(payload));
    row.valid=await digest(payload)===hash&&recipe.author===row.publisher&&recipe.id===row.id&&recipe.version===row.version&&recipe.networks.includes('onyx-1')&&JSON.stringify(recipe)===payload;
    if(row.valid)row.recipe=recipe;
   }
  }catch{row.valid=false}
  rows.push(row);
 }
 return {rows,total:Number(count)};
}
export async function registryHistory(start:number,deployment:Deployment){
 await registryReady(deployment);
 return decodeHistory(await renderRealm('onyx-1',deployment.paths.registry,fetch,8000,String(start)));
}
/** Unsigned fork of an existing, non-deprecated app. The new app is version 1 under the forker; the parent digest binds provenance on-chain. */
export async function forkPublication(child:unknown,parent:{publisher:string;id:string;version:number;digest:string},deployment:Deployment){
 const app=manifestSchema.parse(child);const body=JSON.stringify(app);
 if(app.network!=='onyx-1'||app.version!==1||new TextEncoder().encode(body).length>8192||!/^[0-9a-f]{64}$/.test(parent.digest))throw Error('A fork is version 1 on Onyx with a valid parent digest');
 await registryReady(deployment);
 return {msg:[{'@type':'/vm.m_call',caller:app.publisher,pkg_path:deployment.paths.registry,func:'Fork',args:['app',app.id,await digest(body),body,parent.publisher,parent.id,String(parent.version),parent.digest],send:'',max_deposit:'3000000ugnot'}],
  fee:{gas_wanted:'50000000',gas_fee:'100000ugnot'},memo:'',signatures:null};
}
/** Unsigned deprecation. Only the original publisher can deprecate; the registry enforces it by caller. */
export function deprecationTx(publisher:string,id:string,version:number,registryPath:string,kind:'app'|'recipe'='app'){
 if(!/^g1[0-9a-z]{38}$/.test(publisher)||!/^[a-z][a-z0-9-]{0,47}$/.test(id)||!Number.isInteger(version)||version<1||(kind!=='app'&&kind!=='recipe'))throw Error('Invalid identity');
 return {msg:[{'@type':'/vm.m_call' as const,caller:publisher,pkg_path:registryPath,func:'Deprecate',args:[kind,id,String(version)],send:'',max_deposit:''}],
  fee:{gas_wanted:'30000000',gas_fee:'100000ugnot'},memo:'',signatures:null};
}
export async function deprecation(publisher:string,id:string,version:number,deployment:Deployment,kind:'app'|'recipe'='app'){
 deprecationTx(publisher,id,version,deployment.paths.registry,kind);
 await registryReady(deployment);
 return deprecationTx(publisher,id,version,deployment.paths.registry,kind);
}

/** Unsigned registry publication of a reviewed recipe. Recipes only name reviewed adapters; publishing grants no authority. */
export async function recipePublication(input:unknown,deployment:Deployment){
  const recipe=recipeSchema.parse(input);
  const body=JSON.stringify(recipe);
  if(!recipe.networks.includes('onyx-1')||recipe.id.length>48||new TextEncoder().encode(body).length>8192)throw Error('Unsupported recipe size, network or ID');
  await registryReady(deployment);
  return {msg:[{'@type':'/vm.m_call',caller:recipe.author,pkg_path:deployment.paths.registry,func:'Publish',args:['recipe',recipe.id,String(recipe.version),await digest(body),body],send:'',max_deposit:'3000000ugnot'}],
    fee:{gas_wanted:'50000000',gas_fee:'100000ugnot'},memo:'',signatures:null};
}
