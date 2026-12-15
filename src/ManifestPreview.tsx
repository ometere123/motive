import {parseDocument} from '@motive-gno/schema';
import {Composer} from './Composer';
import {token} from '@motive-gno/sdk';
import {Studio} from './Studio';
import { useEffect, useState } from 'react';
import { validateManifest, type Manifest } from '@motive-gno/schema';
import { renderRealm, getStatus, type Network } from '@motive-gno/sdk';

// A local preview, not registry publication or permission to execute an action.
export function ManifestPreview({network}: {network:Network}) {
  const [manifest,setManifest]=useState<Manifest | null>(null);
  const [message,setMessage]=useState('');
  const [view,setView]=useState('');
  const [fromRegistry,setFromRegistry]=useState(false);
  const [busy,setBusy]=useState(false);
  const key='motive.installed.'+network;
  const [installed,setInstalled]=useState<Manifest[]>(()=>{
    try{
      const items=JSON.parse(localStorage.getItem(key)??'[]');
      return items.slice(0,24).map((x:unknown)=>validateManifest(x)).flatMap((v:ReturnType<typeof validateManifest>)=>v.success&&v.data.network===network?[v.data]:[]);
    }catch{return []}
  });
  function change(items:Manifest[]){
    try{
      if(items.length>24)throw Error();
      localStorage.setItem(key,JSON.stringify(items));setInstalled(items);setMessage('');
    }catch{setMessage('Device storage unavailable or the 24 app limit was reached.')}
  }
  function select(app:Manifest,registry=false){
    if(busy)return;
    setFromRegistry(registry);setManifest(app);setMessage('');setView('');
    document.querySelector('.manifest-preview')?.scrollIntoView();
  }
  useEffect(()=>{const f=(e:Event)=>{const m=(e as CustomEvent<Manifest>).detail;if(m)select(m,true)};window.addEventListener('motive:open-app',f);return()=>window.removeEventListener('motive:open-app',f)});// eslint-disable-line react-hooks/exhaustive-deps
  async function load(file: File | undefined) {
    setManifest(null);setFromRegistry(false);setMessage('');setView('');
    if (!file) return;
    if (file.size > 32768) { setMessage('Manifest exceeds the 32 KB preview limit.'); return; }
    try {
      setBusy(true);const parsed=validateManifest(parseDocument(await file.text()));
      if(!parsed.success) {setMessage('Invalid manifest: check its version, fields and component limits.');return}
      setManifest(parsed.data);
    } catch {setMessage('The selected file is not valid JSON.')}finally{setBusy(false)}
  }
  const supported = manifest?.network === network;
  async function read() {
    if(!manifest || !supported)return;
    setBusy(true);setMessage('');setView('');
    try {const status=await getStatus(network);if(status.catchingUp)throw new Error('Node is catching up.');setView(await renderRealm(network,manifest.realm))}
    catch {setMessage('Unable to read the realm. Check the network and try again.')}
    finally{setBusy(false)}
  }
  return <><section className="manifest-preview"><span className="eyebrow">DEVELOPER PREVIEW</span><h2>Preview a manifest</h2><p>Load a local version 1 manifest. Publisher identity and publication are not verified; files do not grant write access.</p>{installed.length>0&&<><h3>Installed on this device</h3>{installed.map((app,i)=><article key={i}>
    <button className="secondary" disabled={busy} onClick={()=>select(app)}>{app.name} · v{app.version}</button>
    <button className="text-button" onClick={()=>change(installed.filter(x=>x!==app))}>Remove {app.name}</button>
    <p className="mono">{app.publisher} · {app.id}</p>
  </article>)}</>}<label htmlFor="manifest-file">Manifest JSON</label><input disabled={busy} id="manifest-file" type="file" accept="application/json,.json" onChange={e=>void load(e.currentTarget.files?.[0])}/>{message&&<p className="error" role="alert">{message}</p>}{manifest&&<div className="manifest-output" key={JSON.stringify(manifest)}><h3>{manifest.name} · v{manifest.version}</h3><p className="mono">{fromRegistry?'Registry publisher (bound to the publishing account on-chain)':'Declared publisher (local file, unverified)'} · {manifest.publisher}</p>
  {supported&&<button className="secondary" disabled={busy} onClick={()=>{
    const prior=installed.find(v=>v.publisher===manifest.publisher&&v.id===manifest.id&&v.version===manifest.version);
    if(prior){setMessage(JSON.stringify(prior)===JSON.stringify(manifest)?'This version is installed.':'This version conflicts with an installed copy.');return}
    change([...installed,manifest])
  }}>Install this version</button>}<p className="mono">{manifest.realm} · {manifest.network}</p>{manifest.network!==network&&<p className="error">Switch to the manifest’s network to preview supported reads.</p>}{manifest.components.map((component,i)=>component.type==='text'?<p key={i}>{component.text}</p>:component.type==='read'?<div key={i}><strong>{component.label}</strong><p>{supported&&component.readId==='realm-render'?'This reviewed read can be requested below.':'Read adapter unavailable.'}</p>{supported&&component.readId==='realm-render'&&<button className="secondary" disabled={busy} onClick={()=>void read()}>{busy?'Reading…':'Read realm view'}</button>}</div>:<div key={i}><strong>{component.label}</strong> {supported&&network==='onyx-1'&&manifest.realm===token&&component.adapterId==='wugnot-wrap-v1'?<details><summary>Open MOTIVE wrap review</summary><Composer network={network} entry="wrap"/></details>:<p>Action adapter unavailable; no transaction can be prepared.</p>}</div>)}{view&&<pre className="render">{view}</pre>}</div>}</section>
  {network==='onyx-1'&&<Studio open={a=>select(a,true)}/>}</>
}
