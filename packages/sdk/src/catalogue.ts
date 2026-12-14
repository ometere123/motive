import {isRealmPath} from '@motive-gno/schema';
/** Project-level grouping, provenance and availability classification of observed realm paths. Pure; no network access. */
export type Provenance='motive-release'|'known-integration'|'registry-publisher'|'unverified';
export type Availability='verified-active'|'deployed-activation-unknown';
export type Project={key:string;namespace:string;name:string;packages:string[];versions:string[];provenance:Provenance;availability:Availability;category:string};
export type KnownSets={motivePaths:string[];knownIntegrations:Record<string,string>;registryPublishers?:string[];verifiedActive?:string[]};
const VERSION=/^v[0-9]{1,3}$/;
/** gno.land/r/<ns>/<project>[/sub…][/vN] → project key gno.land/r/<ns>/<project>. Package count never equals app count. */
export function projectKey(path:string):{key:string;namespace:string;name:string;version?:string}|undefined{
 if(!isRealmPath(path))return undefined;
 const parts=path.split('/');const ns=parts[2]!;const rest=parts.slice(3);
 const last=rest[rest.length-1];const version=last&&VERSION.test(last)?last:undefined;
 const core=version?rest.slice(0,-1):rest;
 const name=core[0]??ns;
 return {key:`gno.land/r/${ns}/${core[0]??''}`.replace(/\/$/,''),namespace:ns,name,version};
}
export function groupProjects(paths:string[],k:KnownSets):Project[]{
 const map=new Map<string,Project>();const motive=new Set(k.motivePaths),active=new Set(k.verifiedActive??k.motivePaths);
 for(const p of paths){
  const g=projectKey(p);if(!g)continue;
  let pr=map.get(g.key);
  if(!pr){pr={key:g.key,namespace:g.namespace,name:g.name,packages:[],versions:[],provenance:'unverified',availability:'deployed-activation-unknown',category:'Unclassified'};map.set(g.key,pr)}
  if(!pr.packages.includes(p))pr.packages.push(p);
  if(g.version&&!pr.versions.includes(g.version))pr.versions.push(g.version);
  if(motive.has(p)){pr.provenance='motive-release';pr.category='Tools'}
  else if(k.knownIntegrations[p]&&pr.provenance!=='motive-release'){pr.provenance='known-integration';pr.category=k.knownIntegrations[p]!}
  else if(pr.provenance==='unverified'&&k.registryPublishers?.includes(g.namespace))pr.provenance='registry-publisher';
  if(active.has(p))pr.availability='verified-active';
 }
 return [...map.values()].sort((a,b)=>b.packages.length-a.packages.length||a.key.localeCompare(b.key));
}
export type Counts={packages:number;projects:number;namespaces:number;verifiedActive:number;activationUnknown:number};
export function availabilityCounts(projects:Project[]):Counts{
 return {packages:projects.reduce((n,p)=>n+p.packages.length,0),projects:projects.length,namespaces:new Set(projects.map(p=>p.namespace)).size,
  verifiedActive:projects.filter(p=>p.availability==='verified-active').length,activationUnknown:projects.filter(p=>p.availability!=='verified-active').length};
}
export type Searchable={projects:Project[];actions:{name:string;description:string;project:string}[];recipes:{name:string;description:string}[]};
/** Search across projects (path, namespace, category), host actions and recipes. All terms must match (AND), case-insensitive. */
export function searchCatalogue(s:Searchable,query:string,category=''){
 const terms=query.toLowerCase().split(/\s+/).filter(Boolean);
 const hit=(h:string)=>terms.every(t=>h.toLowerCase().includes(t));
 return {
  projects:s.projects.filter(p=>(!category||p.category===category)&&hit(`${p.key} ${p.namespace} ${p.category} ${p.provenance} ${p.packages.join(' ')}`)),
  actions:category?[]:s.actions.filter(a=>hit(`${a.name} ${a.description} ${a.project}`)),
  recipes:category?[]:s.recipes.filter(r=>hit(`${r.name} ${r.description}`)),
 };
}
