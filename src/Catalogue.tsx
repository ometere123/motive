import {useState} from 'react';
import {token,dokimi} from '@motive-gno/sdk';
import {activeDeployment} from './deployment';

const groups=new Map([[token,'Finance'],[dokimi,'Research'],...(activeDeployment('onyx-1')?[[activeDeployment('onyx-1')!.paths.guard,'Tools'] as [string,string]]:[])]);
export function Catalogue({paths:items,open}:{paths:string[],open:(realm:string)=>void}){
  const [search,filter]=useState('');
  const [category,choose]=useState('');
  const [limit,show]=useState(30);
  const results=items.filter(item=>item.includes(search.toLowerCase())&&(!category||(groups.get(item)??'Unclassified')===category));
  return <div className="stack">
    <label>Search realm paths<input type="search" value={search} onChange={e=>{filter(e.target.value);show(30)}}/></label>
    <label>Category<select value={category} onChange={e=>{choose(e.target.value);show(30)}}>{['','Finance','Research','Tools','Unclassified'].map(c=><option key={c} value={c}>{c||'All categories'}</option>)}</select></label>
    <small>{results.length} paths · {new Set(results.map(p=>p.split('/')[2])).size} namespaces · project ownership unverified</small>
    <div className="catalog-list">{results.slice(0,limit).map(p=><button key={p} onClick={()=>open(p)}><span>{p}</span><b aria-hidden="true">↗</b></button>)}</div>
    {limit<results.length&&<button className="secondary" onClick={()=>show(limit+30)}>Show more paths</button>}
  </div>
}
