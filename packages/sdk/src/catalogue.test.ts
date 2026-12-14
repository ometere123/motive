import {describe,expect,it} from 'vitest';
import {groupProjects,availabilityCounts,searchCatalogue,projectKey} from './catalogue.ts';
const o='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er';
const guard=`gno.land/r/${o}/motive/outcomes/v1`,reg=`gno.land/r/${o}/motive/registry/v1`;
const paths=[guard,reg,'gno.land/r/gnoland/wugnot','gno.land/r/acme/swap/v1','gno.land/r/acme/swap/v2','gno.land/r/acme/swap/pool','gno.land/p/demo/avl','gno.land/r/zed/x'];
const k={motivePaths:[guard,reg],knownIntegrations:{'gno.land/r/gnoland/wugnot':'Finance'}};
describe('catalogue',()=>{
 it('groups packages into projects and collapses versions',()=>{
  const g=groupProjects(paths,k);expect(g.find(p=>p.key.endsWith('/acme/swap'))).toMatchObject({versions:['v1','v2']});
  expect(g.find(p=>p.key.endsWith('/acme/swap'))!.packages).toHaveLength(3);
  const c=availabilityCounts(g);expect(c.packages).toBeLessThan(8);expect(c.projects).toBeLessThan(c.packages);
 });
 it('labels provenance and availability honestly',()=>{
  const g=groupProjects(paths,k);expect(g.find(p=>p.name==='motive')).toMatchObject({provenance:'motive-release',availability:'verified-active'});
  expect(g.find(p=>p.name==='wugnot')).toMatchObject({provenance:'known-integration',availability:'deployed-activation-unknown'});
  expect(g.find(p=>p.name==='x')).toMatchObject({provenance:'unverified',availability:'deployed-activation-unknown'});
 });
 it('ignores non-realm paths and a path cannot spoof provenance via lookalike',()=>{
  expect(projectKey('gno.land/p/demo/avl')).toBeUndefined();expect(projectKey('gno.land/r/../x')).toBeUndefined();
  const g=groupProjects([`gno.land/r/evil/motive/outcomes/v1`],k);expect(g[0]!.provenance).toBe('unverified');
 });
 it('searches projects, actions and recipes',()=>{
  const s={projects:groupProjects(paths,k),actions:[{name:'Wrap GNOT',description:'Deposit into WUGNOT',project:'wugnot'}],recipes:[{name:'Wrap and pay',description:'wrap then send'}]};
  expect(searchCatalogue(s,'wrap').actions).toHaveLength(1);expect(searchCatalogue(s,'wrap').recipes).toHaveLength(1);
  expect(searchCatalogue(s,'acme swap').projects).toHaveLength(1);expect(searchCatalogue(s,'finance').projects).toHaveLength(1);expect(searchCatalogue(s,'nothing-here').projects).toHaveLength(0);
 });
});
