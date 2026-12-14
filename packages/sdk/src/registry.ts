import type {Deployment} from './release.ts';
import {manifestSchema, type Manifest} from '@motive-gno/schema';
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
