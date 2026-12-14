import {useRef,useState} from 'react';
import {token,checkFile} from "../packages/core/onyx";
import {renderRealm,getNativeAccount,type Network} from '../packages/core/rpc';
function formatUgnot(units:string){const n=BigInt(units);const whole=n/1_000_000n;const fraction=(n%1_000_000n).toString().padStart(6,'0').replace(/0+$/,'');return fraction?`${whole}.${fraction}`:String(whole)}
export function AccountPanel({network,onTheme,theme}:{network:Network;onTheme:()=>void;theme:string}) {
 const [wrapped,showWrapped]=useState('');
 const [address,setAddress]=useState('');const [result,setResult]=useState<Awaited<ReturnType<typeof getNativeAccount>> | null>(null);const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);const [hidden,setHidden]=useState(false);const request=useRef(0);
 async function lookup(){const id=++request.current;setBusy(true);showWrapped("");setMessage('');setResult(null);try{const data=await getNativeAccount(network,address);if(id!==request.current)return;
  setResult(data);
  if(data.exists&&network==='onyx-1'){
    try{
      await checkFile(token,'wugnot.gno','c8c23da9f01b7bb7c5daf2766e7cb726143df03eac0e532b628c05135fd125ec');
      const balance=await renderRealm(network,token,fetch,8000,'balance/'+address);
      if(!/^(0|[1-9][0-9]{0,18})$/.test(balance))throw Error();
      if(id===request.current)showWrapped(balance+' WUGNOT units');
    }catch{if(id===request.current)showWrapped('WUGNOT unavailable')}
  }}catch(e){if(id===request.current)setMessage(e instanceof Error?e.message:'Account query unavailable')}finally{if(id===request.current)setBusy(false)}}
 return <section className="simple"><span className="eyebrow">YOUR ACCOUNT</span><h1>Make it yours.</h1><div className="empty"><strong>View a public address</strong><p>Address-only viewing does not connect a wallet or prove ownership. Never share a recovery phrase with MOTIVE.</p><form className="account-form" onSubmit={e=>{e.preventDefault();void lookup()}}><label htmlFor="public-address">Gno public address</label><input id="public-address" value={address} onChange={e=>{request.current++;setBusy(false);setAddress(e.target.value);setResult(null);setMessage('')}} placeholder="g1…" autoComplete="off"/><button className="primary" disabled={busy}>{busy?'Checking…':'View account'}</button></form>{message&&<p className="error" role="alert">{message}</p>}{result&&<div className="account-result"><span className="eyebrow">{result.network} · ADDRESS ONLY</span><p className="mono">{result.address}</p>{result.exists?<><span className="eyebrow">NATIVE BALANCE</span><p className="balance">{hidden?'••••':`${formatUgnot(result.nativeUgnot)} GNOT`}</p>{wrapped&&<p>{hidden?'••••':wrapped}</p>}<button className="text-button" onClick={()=>setHidden(!hidden)}>{hidden?'Show balance':'Hide balance'}</button><p>Observed {result.observedAt}. This is a node response, not a verified proof or a complete token portfolio.</p></>:<p>No account was returned for this address on the selected network.</p>}</div>}</div><div className="empty account-settings"><strong>Settings</strong><p>Workspace favourites and theme are stored on this device.</p><button className="secondary" onClick={onTheme}>Switch to {theme==='light'?'dark':'light'} theme</button></div></section>
}
