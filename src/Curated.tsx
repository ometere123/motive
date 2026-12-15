import {useEffect,useState} from 'react';
import {registryPage,type Network} from '@motive-gno/sdk';
import type {Manifest} from '@motive-gno/schema';
import {requireDeployment} from './deployment';

type Item={id:string;name:string;category:string;blurb:string;actions:string[];goal?:string;realm?:string;source:'MOTIVE reviewed'|'Independent publisher'};
const builtin:Item[]=[
  {id:'wugnot',name:'WUGNOT',category:'Finance',blurb:'Wrapped GNOT: the token form of GNOT that other apps accept.',actions:['Wrap GNOT'],goal:'wrap',realm:'gno.land/r/gnoland/wugnot',source:'MOTIVE reviewed'},
  {id:'native-pay',name:'Payments',category:'Finance',blurb:'Send GNOT to one person or a small team, with the final balances guaranteed or everything undone.',actions:['Send GNOT','Pay a team'],goal:'pay',source:'MOTIVE reviewed'},
  {id:'dokimi',name:'Dokimi',category:'Research',blurb:'Public, permanent records of research experiment plans.',actions:['Register an experiment'],goal:'experiment',realm:'gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1',source:'MOTIVE reviewed'},
];
const cats=['All','Finance','Research','Community'];
const favKey='motive.favorites';
const loadFav=():string[]=>{try{const v=JSON.parse(localStorage.getItem(favKey)??'[]');return Array.isArray(v)?v.filter((x):x is string=>typeof x==='string').slice(0,50):[]}catch{return []}};

/** Curated apps: only things that have actually been reviewed and used end to end appear with an action. Everything else is the read-only directory below. */
export function Curated({network,go,openRealm,openApp}:{network:Network;go:(goal:string)=>void;openRealm:(p:string)=>void;openApp:(m:Manifest)=>void}){
  const [q,setQ]=useState('');const [cat,setCat]=useState('All');const [fav,setFav]=useState<string[]>(loadFav);
  const [reg,setReg]=useState<Item[]>([]);const [apps,setApps]=useState<Record<string,Manifest>>({});const [note,setNote]=useState('');
  useEffect(()=>{try{localStorage.setItem(favKey,JSON.stringify(fav))}catch{/* optional */}},[fav]);
  useEffect(()=>{if(network!=='onyx-1')return;let on=true;registryPage(0,requireDeployment('onyx-1')).then(p=>{if(!on)return;const m:Record<string,Manifest>={};setReg(p.apps.map(a=>{const id=`${a.publisher}:${a.id}:${a.version}`;m[id]=a;return {id,name:a.name,category:'Community',blurb:(a.components.find(c=>c.type==='text') as {text?:string}|undefined)?.text??'Published to the on-chain registry.',actions:a.components.some(c=>c.type==='action')?['Review a wrap']:['Read only'],source:'Independent publisher' as const}}));setApps(m)}).catch(()=>{if(on)setNote('Community apps are unavailable right now.')});return()=>{on=false}},[network]);
  if(network!=='onyx-1')return <div className="empty"><strong>Curated apps run on Onyx testnet.</strong><p>Mainnet has no reviewed apps yet. You can still read realms in the directory below.</p></div>;
  const all=[...builtin,...reg].filter(i=>(cat==='All'||i.category===cat)&&(!q||(i.name+i.blurb+i.actions.join(' ')).toLowerCase().includes(q.toLowerCase())));
  const toggle=(id:string)=>setFav(f=>f.includes(id)?f.filter(x=>x!==id):[id,...f].slice(0,50));
  const sorted=[...all.filter(i=>fav.includes(i.id)),...all.filter(i=>!fav.includes(i.id))];
  return <section aria-labelledby="cur-h" className="stack"><div className="section-title"><div><span className="eyebrow">CURATED</span><h2 id="cur-h">Apps that work in MOTIVE</h2></div></div>
    <p className="muted">These have been reviewed and used end to end on Onyx. Anything else on Gno.land is shown further down as a read-only directory: you can look, but MOTIVE does not run it.</p>
    <label>Search apps<input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="wrap, research, payments…"/></label>
    <div className="chips" role="group" aria-label="Categories">{cats.map(c=><button key={c} aria-pressed={cat===c} onClick={()=>setCat(c)}>{c}</button>)}</div>
    {note&&<p role="status">{note}</p>}
    {sorted.length===0&&<div className="empty"><strong>No apps match.</strong><p>Try another word or category.</p></div>}
    <div className="stack">{sorted.map(i=><article key={i.id} className="suggestion app-row"><div className="app-icon" aria-hidden="true">{i.name[0]}</div>
      <div><strong>{i.name}</strong> <span className="badge">{i.category}</span><span className={'badge '+(i.goal||i.actions[0]!=='Read only'?'ok':'ro')}>{i.actions.join(' · ')}</span>
        <p>{i.blurb}</p><small>{i.source}{i.source==='Independent publisher'?' · published to the on-chain registry; not endorsed by MOTIVE':''}</small></div>
      <div className="stack">
        {i.goal&&<button className="primary" onClick={()=>go(i.goal!)}>{i.actions[0]}</button>}
        {i.realm&&<button className="secondary" onClick={()=>openRealm(i.realm!)}>Inspect {i.name}</button>}
        {apps[i.id]&&<button className="secondary" onClick={()=>openApp(apps[i.id]!)}>Open {i.name}</button>}
        <button className="star" aria-pressed={fav.includes(i.id)} aria-label={(fav.includes(i.id)?'Remove ':'Add ')+i.name+(fav.includes(i.id)?' from favorites':' to favorites')} onClick={()=>toggle(i.id)}>{fav.includes(i.id)?'★':'☆'}</button></div></article>)}</div></section>;
}
