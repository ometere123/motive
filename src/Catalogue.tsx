import coverage from './evidence/coverage.json';
import {useMemo,useState} from 'react';
import {token,dokimi,groupProjects,availabilityCounts,searchCatalogue,type Network} from '@motive-gno/sdk';
import {activeDeployment} from './deployment';

const dep=activeDeployment('onyx-1');
const motivePaths=dep?Object.values(dep.paths).filter(p=>typeof p==='string'&&p.startsWith('gno.land/r/')) as string[]:[];
const known:Record<string,string>={[token]:'Finance',[dokimi]:'Research'};
// Host actions and recipes the MOTIVE release can review and compile today.
const actions=[
 {name:'Wrap GNOT',description:'Deposit native GNOT into WUGNOT with an exact final balance guard',project:token},
 {name:'Send GNOT',description:'Native payment, single or multi-recipient, guarded by exact before/after balances',project:'bank'},
 {name:'Register Dokimi experiment',description:'Lock a research plan and verify the registered count',project:dokimi},
 {name:'Publish app or recipe',description:'Independent registry publication, fork or deprecation',project:'registry'},
];
const recipes=[
 {name:'Wrap and pay',description:'Wrap GNOT, send native GNOT and assert both final balances in one transaction'},
 {name:'Dokimi + WUGNOT',description:'Register an experiment and wrap GNOT; the final guard reverts both if either is wrong'},
 {name:'Team payout',description:'Pay up to three recipients with exact balances'},
];
export function Catalogue({paths,open,network}:{paths:string[],open:(realm:string)=>void,network?:Network}){
  const [search,filter]=useState('');
  const [category,choose]=useState('');
  const [limit,show]=useState(30);
  const projects=useMemo(()=>groupProjects(paths,{motivePaths:network==='gnoland-1'?[]:motivePaths,knownIntegrations:known}),[paths,network]);
  const counts=useMemo(()=>availabilityCounts(projects),[projects]);
  const res=useMemo(()=>searchCatalogue({projects,actions,recipes},search,category),[projects,search,category]);
  const prov={'motive-release':'MOTIVE release · source digest verified','known-integration':'Known integration · reviewed adapter','registry-publisher':'Registry publisher','unverified':'Unverified publisher'} as const;
  return <div className="stack">
    <label>Search projects, actions and recipes<input type="search" value={search} onChange={e=>{filter(e.target.value);show(30)}}/></label>
    <label>Category<select value={category} onChange={e=>{choose(e.target.value);show(30)}}>{['','Finance','Research','Tools','Unclassified'].map(c=><option key={c} value={c}>{c||'All categories'}</option>)}</select></label>
    <small>{counts.packages} packages grouped into {counts.projects} projects across {counts.namespaces} namespaces · {counts.verifiedActive} verified active (source digest checked, GPAS passed) · {counts.activationUnknown} deployed with activation status not checked here. Package count is not app count; ownership is unverified unless labelled.</small>
    {network==='onyx-1'&&<details><summary>Availability breakdown for Onyx (measured {coverage.summary.observedAt.slice(0,10)}, block {coverage.summary.height})</summary><ul>
      <li>Distinct raw packages: {coverage.summary.packages} in {coverage.summary.namespaces} namespaces.</li>
      <li>Readable (sampled, one realm per namespace): {coverage.summary.readable} of {coverage.summary.sampled}; exporting functions: {coverage.summary.withExportedFunctions}. A sample, not a census.</li>
      <li>Tested write: {coverage.summary.testedWriteRealms.length} MOTIVE-reviewed integrations executed on Onyx ({coverage.summary.testedWriteRealms.join('; ')}).</li>
      <li>Rich interface: realms whose Render output uses the safe rich subset; browsing is read-only.</li>
      <li>Composable: WUGNOT and Dokimi together in one guarded transaction (see Proof). Nothing else is claimed composable.</li></ul></details>}
    {(res.actions.length>0||res.recipes.length>0)&&<div className="empty stack"><strong>Actions and recipes you can review</strong>
      <ul>{res.actions.map(a=><li key={a.name}><b>{a.name}</b> — {a.description}</li>)}{res.recipes.map(r=><li key={r.name}><b>Recipe · {r.name}</b> — {r.description}</li>)}</ul></div>}
    <div className="catalog-list">{res.projects.slice(0,limit).map(p=><button key={p.key} onClick={()=>open(p.packages[0]!)}>
      <span><b>{p.name}</b> <small>{p.packages.length} package{p.packages.length>1?'s':''}{p.versions.length?` · ${p.versions.join(', ')}`:''} · {p.key.split('/')[2]!.slice(0,12)}… · {prov[p.provenance]} · {p.availability==='verified-active'?'verified active':'activation not checked'}</small></span><b aria-hidden="true">↗</b></button>)}</div>
    {limit<res.projects.length&&<button className="secondary" onClick={()=>show(limit+30)}>Show more projects</button>}
    {res.projects.length===0&&res.actions.length===0&&res.recipes.length===0&&<p>No match.</p>}
  </div>
}
