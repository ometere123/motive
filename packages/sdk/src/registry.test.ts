import {describe,expect,it} from 'vitest';
import {decodeHistory,forkPublication,deprecation,deprecationTx} from './registry.ts';
import {digest} from './onyx.ts';
import {loadDeployment} from './release.ts';
const o='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er',p='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr';
const dep=loadDeployment({schemaVersion:1,status:'ACTIVE',network:'onyx-1',canonicalAddress:o,packages:{}},'onyx-1');
const app=(v:number,publisher=p,id='demo')=>({schemaVersion:1,id,version:v,name:'Demo',network:'onyx-1',realm:`gno.land/r/${o}/motive/registry/v1`,publisher,components:[{type:'text',text:'t'},{type:'read',label:'Live view',readId:'realm-render'}]});
const hex=(s:string)=>[...new TextEncoder().encode(s)].map(b=>b.toString(16).padStart(2,'0')).join('');
const row=async(a:ReturnType<typeof app>,deprecated=false,parent='')=>{const body=JSON.stringify(a);return `${a.publisher}:app:${a.id}:${a.version}|${await digest(body)}|${deprecated}|${parent}|${hex(body)}`};
describe('registry history',()=>{
 it('keeps deprecated versions and fork provenance visible',async()=>{
  const parentDigest=await digest(JSON.stringify(app(1)));
  const text=['3',await row(app(1),true),await row(app(2)),await row(app(1,o,'fork-of-demo'),false,`${p}:app:demo:1:${parentDigest}`)].join('\n');
  const {rows,total}=await decodeHistory(text);expect(total).toBe(3);
  expect(rows.map(r=>[r.id,r.version,r.deprecated,r.valid])).toEqual([['demo',1,true,true],['demo',2,false,true],['fork-of-demo',1,false,true]]);
  expect(rows[2]!.parent).toMatchObject({publisher:p,id:'demo',version:1,digest:parentDigest});
 });
 it('marks tampered, spoofed and malformed rows invalid or drops them',async()=>{
  const good=await row(app(1));const tampered=good.replace(/\|[0-9a-f]{64}\|/,'|'+'0'.repeat(64)+'|');
  const spoof=(await row(app(1,o))).replace(`${o}:app`,`${p}:app`);
  const {rows}=await decodeHistory(['3',tampered,spoof,'garbage|x|y'].join('\n'));
  expect(rows.map(r=>r.valid)).toEqual([false,false]);
 });
 it('rejects oversized pages',async()=>{await expect(decodeHistory('9\n1\n2\n3\n4\n5\n6')).rejects.toThrow();await expect(decodeHistory('x')).rejects.toThrow()});
});
describe('registry transaction builders validate before any network call',()=>{
 it('fork must be version 1 with a valid parent digest',async()=>{
  await expect(forkPublication(app(2),{publisher:p,id:'demo',version:1,digest:'0'.repeat(64)},dep)).rejects.toThrow();
  await expect(forkPublication(app(1),{publisher:p,id:'demo',version:1,digest:'zz'},dep)).rejects.toThrow();
 });
 it('deprecate rejects invalid identities',async()=>{
  expect(deprecationTx(p,'demo',1,'gno.land/r/x/registry','recipe').msg[0]!.args).toEqual(['recipe','demo','1']);
  expect(deprecationTx(p,'demo',1,'gno.land/r/x/registry').msg[0]!.args).toEqual(['app','demo','1']);
  for(const [pub,id,v] of [['x','demo',1],[p,'Demo',1],[p,'demo',0],[p,'demo',1.5]] as const)await expect(deprecation(pub,id,v,dep)).rejects.toThrow();
 });
});
describe('registry recipes',()=>{
 it('decodes a canonical recipe row, rejects a spoofed author and keeps the probe entry non-importable',async()=>{
  const {exampleRecipe}=await import('./recipe-intent.ts');const {recipePublication}=await import('./registry.ts');
  const dep2=loadDeployment({schemaVersion:1,status:'ACTIVE',network:'onyx-1',canonicalAddress:o,packages:{}},'onyx-1');void dep2;
  const r={...exampleRecipe,author:p};const body=JSON.stringify(r);
  const good=(await digest(body));
  const ok=await decodeHistory(['2',`${p}:recipe:${r.id}:1|${good}|false||${hex(body)}`].join('\n'));
  expect(ok.rows[0]).toMatchObject({kind:'recipe',valid:true});expect(ok.rows[0].recipe?.id).toBe(r.id);
  const spoof=await decodeHistory(['2',`${o}:recipe:${r.id}:1|${good}|false||${hex(body)}`].join('\n'));expect(spoof.rows[0].valid).toBe(false);
  const probe=JSON.stringify({schema:'motive.recipe/1',id:'rollback-probe'});
  const pr=await decodeHistory(['2',`${p}:recipe:rollback-probe:1|${await digest(probe)}|false||${hex(probe)}`].join('\n'));expect(pr.rows[0].valid).toBe(false);
  expect(typeof recipePublication).toBe('function');
 });
});
