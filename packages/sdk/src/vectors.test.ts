import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {verifyPlanIntegrity,type ProtectedPlan} from './plan.ts';
const v=JSON.parse(readFileSync(new URL('../../../vectors/plan-digests.json',import.meta.url),'utf8')) as {vectors:{name:string;body:object;digest:string}[]};
describe('cross-language plan digest vectors',()=>{
  for(const x of v.vectors)it(`${x.name} matches the committed digest`,async()=>{expect(await verifyPlanIntegrity({...x.body,digest:x.digest} as ProtectedPlan)).toBe(true)});
  it('a changed digest is rejected',async()=>{const x=v.vectors[0];expect(await verifyPlanIntegrity({...x.body,digest:'0'.repeat(64)} as ProtectedPlan)).toBe(false)});
});
