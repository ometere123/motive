import {useRef,useState} from 'react';
import {download} from './Composer';
import {observeTransaction,type Network} from '../packages/core/rpc';
export function ActivityPanel({network}:{network:Network}) {
 const key='motive.activity.'+network;
 type Attempt={height:string;hash:string;result:'success'|'failure';observedAt:string};
 const [history,saveHistory]=useState<Attempt[]>(()=>{
  try{
   const data=JSON.parse(localStorage.getItem(key)??'[]');
   return Array.isArray(data)?data.filter((v):v is Attempt=>v&&/^[1-9][0-9]{0,18}$/.test(v.height)&&/^[A-Za-z0-9+/]{43}=$/.test(v.hash)&&['success','failure'].includes(v.result)&&typeof v.observedAt==='string').slice(0,30):[];
  }catch{return []}
 });
 const [height,setHeight]=useState('');const [hash,setHash]=useState('');
 const [result,setResult]=useState<Awaited<ReturnType<typeof observeTransaction>> | null>(null);
 const [error,setError]=useState('');const [busy,setBusy]=useState(false);const request=useRef(0);
 function clear(){request.current++;setBusy(false);setError('');setResult(null)}
 async function observe(){const id=++request.current;setBusy(true);setError('');setResult(null);try{const next=await observeTransaction(network,height,hash);if(id===request.current){
 setResult(next);
 const items=[{height:next.height,hash:next.hashBase64,result:next.nodeReportedResult as Attempt['result'],observedAt:next.observedAt},...history.filter(v=>v.hash!==next.hashBase64)].slice(0,30);
 saveHistory(items);
 try{localStorage.setItem(key,JSON.stringify(items))}catch{setError('Observation loaded. Device history could not be saved.')}
 }}catch(e){if(id===request.current)setError(e instanceof Error?e.message:'Unable to inspect transaction')}finally{if(id===request.current)setBusy(false)}}
 return <section className="simple"><span className="eyebrow">ACTIVITY</span><h1>Inspect an attempt.</h1><p>Look up a transaction by block height and hash on the selected network. This is a public node observation, not a verified outcome receipt.</p><div className="empty">{network==='onyx-1'&&<button className="secondary" onClick={()=>{clear();setHeight('1859104');setHash('hSmkMVPMa7Texh9W2UMllk/GHbAGHV4APuTd7f90E6c=')}}>Load historical guard observation</button>}<form className="account-form" onSubmit={e=>{e.preventDefault();void observe()}}><label htmlFor="block-height">Block height</label><input id="block-height" inputMode="numeric" value={height} onChange={e=>{clear();setHeight(e.target.value)}} placeholder="Block height"/><label htmlFor="transaction-hash">Transaction hash</label><input id="transaction-hash" value={hash} onChange={e=>{clear();setHash(e.target.value)}} placeholder="Base64 or hexadecimal hash" autoComplete="off"/><button className="primary" disabled={busy}>{busy?'Checking…':'Inspect transaction'}</button></form>{error&&<p className="error" role="alert">{error}</p>}{result&&<div className="account-result" role="status"><span className="eyebrow">NODE OBSERVATION · {result.network}</span><h2>Node reported {result.nodeReportedResult}</h2><p>Block {result.height} · transaction index {result.index}</p><p className="mono">{result.hashBase64}</p><p>{result.limitation}</p><button className="secondary" onClick={()=>download("motive-node-observation.json",result)}>Export node observation</button></div>}</div><div className="empty account-settings"><strong>Recent observations</strong>
 {history.length?<><ul>{history.map(v=><li key={v.hash}><button className="text-button" onClick={()=>{clear();setHeight(v.height);setHash(v.hash)}}>{v.result} · block {v.height}</button><p className="mono">{v.hash}</p></li>)}</ul><button className="secondary" onClick={()=>{try{localStorage.removeItem(key);saveHistory([])}catch{setError('Device history could not be cleared.')}}}>Clear device history</button></>:<p>No saved observations on this network.</p>}<strong>Receipt verification</strong><p>Use the desktop receipt verifier with the original approved review to match messages and signature. Saved node observations do not verify the intended outcome.</p></div></section>
}
