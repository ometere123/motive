#!/usr/bin/env node
// Produces local review artifacts only. No signer, secrets, RPC or broadcast.
import {mkdir,readFile,writeFile,lstat,realpath} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {deploymentPaths} from '../packages/core/deployment.ts';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
try {
 const args=process.argv.slice(2);
 if(args.length!==2 || args[0]!=='--owner')throw new Error('Usage: node scripts/prepare-deployment.mjs --owner <public-g1-address>');
 const paths=deploymentPaths(args[1]);
 const base=join(root,'release-artifacts');
 await mkdir(base,{recursive:true});
 if((await lstat(base)).isSymbolicLink() || (await realpath(base))!==base)throw new Error('release-artifacts must be a real directory within the repository');
 const target=join(base,paths.owner);
 await mkdir(target); // Refuse overwrite of an earlier review bundle.
 const files=[];
 for(const [name,source,path] of [['outcomes','contracts/outcomes/outcomes.gno',paths.guard],['dokimi','contracts/dokimi-outcomes/guard.gno',paths.dokimiGuard],['registry','contracts/registry/registry.gno',paths.registry]]) {
  const dir=join(target,name);await mkdir(dir);
  const code=await readFile(join(root,source));
  const mod=Buffer.from(`module = "${path}"\ngno = "0.9"\n`);
  const filename=name==='outcomes'?'outcomes.gno':name==='dokimi'?'guard.gno':'registry.gno';
  await writeFile(join(dir,filename),code,{flag:'wx'});await writeFile(join(dir,'gnomod.toml'),mod,{flag:'wx'});
  files.push({packagePath:path,source:filename,sourceSha256:createHash('sha256').update(code).digest('hex'),gnomodSha256:createHash('sha256').update(mod).digest('hex')});
 }
 await writeFile(join(target,'manifest.json'),JSON.stringify({status:'UNREVIEWED_LOCAL_ARTIFACT',owner:paths.owner,networks:['onyx-1','gnoland-1'],files,warning:'Prototype sources only. No deployment, ownership, GPAS activation, package compatibility or costs are established.'},null,2)+'\n',{flag:'wx'});
 console.log(`Prepared unreviewed source bundle at ${target}`);
 console.log('No transaction was created or sent; public deployment and signing require further review.');
} catch(e) {console.error(e instanceof Error?e.message:'Unable to prepare');process.exitCode=1}
