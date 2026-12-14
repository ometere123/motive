import {describe,expect,it} from 'vitest';
import {exportWorkspace,parseWorkspace,permissionsOf} from './workspace.ts';
const o='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er';
const app={schemaVersion:1,id:'demo',version:1,name:'Demo',network:'onyx-1',realm:`gno.land/r/${o}/motive/registry/v1`,publisher:o,components:[{type:'text',text:'hi'},{type:'action',label:'Wrap',adapterId:'wrap'}]};
const store:Record<string,string>={'motive.pins':JSON.stringify([`gno.land/r/${o}/motive/outcomes/v1`,'javascript:alert(1)']),'motive.installed.onyx-1':JSON.stringify([app,{evil:1}]),'motive.draft':'secret-ish'};
describe('workspace',()=>{
 it('exports only validated, non-secret entries and round-trips',()=>{
  const w=exportWorkspace(k=>store[k]??null);expect(w.pins).toHaveLength(1);expect(w.installed['onyx-1']).toHaveLength(1);expect(JSON.stringify(w)).not.toContain('secret-ish');
  const r=parseWorkspace(JSON.stringify(w));expect(r.ok).toBe(true);if(r.ok)expect(JSON.parse(r.writes['motive.pins']!)).toEqual(w.pins);
 });
 it('rejects malformed, oversized, unknown-field and cross-network content atomically',()=>{
  const w=exportWorkspace(k=>store[k]??null);
  for(const bad of ['nope','{}',JSON.stringify({...w,extra:1}),JSON.stringify({...w,pins:['gno.land/r/../x']}),JSON.stringify({...w,installed:{...w.installed,'gnoland-1':[app]}}),'x'.repeat(2_000_001)])expect(parseWorkspace(bad).ok).toBe(false);
 });
 it('permissions never include signing or key custody',()=>{
  const p=permissionsOf(app as never);expect(p.canSign).toBe(false);expect(p.canHoldKeys).toBe(false);expect(p.actions).toEqual(['wrap']);
  expect(permissionsOf({...app,components:[{type:'text',text:'x'}]} as never).note).toMatch(/Read-only/);
 });
});
