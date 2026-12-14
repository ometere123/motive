import {useEffect,useState} from 'react';
import {manifestSchema,type Manifest} from '@motive-gno/schema';
import {publication,registryPage} from '@motive-gno/sdk';
import {requireDeployment} from './deployment';
import {download} from './Composer';

export function Studio({open}:{open:(app:Manifest)=>void}){
  const [draft,setDraft]=useState<Manifest>();
  const [message,report]=useState('');
  const [page,setPage]=useState<Awaited<ReturnType<typeof registryPage>>>();
  const [start,setStart]=useState(0);
  const [busy,wait]=useState(false);
  async function run(task:()=>Promise<void>){
    wait(true);report('');
    try{await task()}catch(e){report(e instanceof Error?e.message:'Operation unavailable')}
    finally{wait(false)}
  }
  function load(offset:number){
    void run(async()=>{const result=await registryPage(offset,requireDeployment('onyx-1'));setPage(result);setStart(offset)});
  }
  useEffect(()=>{load(0)},[]);// live registry discovery on open; no host redeploy needed for new apps
  return <section className="catalog stack">
    <h2>Publisher studio</h2>
    <p>Create a versioned Onyx app using a public realm view. Publication requires an active registry and a separate desktop signature.</p>
    <form className="stack" onChange={()=>setDraft(undefined)} onSubmit={event=>{
      event.preventDefault();
      const data=new FormData(event.currentTarget);
      if(data.has('wrap')&&data.get('realm')!=='gno.land/r/gnoland/wugnot'){report('Use the verified WUGNOT realm for this adapter.');return}
      const result=manifestSchema.safeParse({schemaVersion:1,id:data.get('id'),version:Number(data.get('version')),publisher:data.get('publisher'),name:data.get('name'),network:'onyx-1',realm:data.get('realm'),components:[{type:'text',text:data.get('description')},{type:'read',label:'Live view',readId:'realm-render'},...(data.has('wrap')?[{type:'action',label:'Wrap GNOT',adapterId:'wugnot-wrap-v1'}]:[])]});
      if(!result.success){report('Check publisher checksum, realm path and app ID.');return}
      setDraft(result.data);report('');
    }}>
      <label>App name<input name="name" maxLength={100} required/></label>
      <label>App ID<input name="id" required pattern="[a-z][a-z0-9\-]*" maxLength={48} placeholder="my-app"/></label>
      <label>Version<input name="version" type="number" min={1} max={128} defaultValue={1} required/></label>
      <label>Publisher address<input name="publisher" required placeholder="g1…"/></label>
      <label>Realm<input name="realm" required placeholder="gno.land/r/…"/></label>
      <label>Description<textarea name="description" required maxLength={800}/></label>
      <label>Include Onyx WUGNOT wrap review (WUGNOT realm only)<input name="wrap" type="checkbox"/></label>
      <button className="primary">Build manifest</button>
    </form>
    {draft&&<><pre className="render">{JSON.stringify(draft,null,2)}</pre>
      <button className="secondary" onClick={()=>download('manifest.json',draft)}>Download manifest</button>
      <button className="secondary" disabled={busy} onClick={()=>void run(async()=>{
        const tx=await publication(draft,requireDeployment('onyx-1'));
        download('publish.unsigned.json',tx);
        report('Unsigned Onyx publication downloaded. Review public text, fee of 0.1 GNOT and storage limit of 3 GNOT before signing.');
      })}>Check registry and export publication</button></>}
    <h3>Published apps (live from the on-chain registry)</h3>
    <button className="secondary" disabled={busy} onClick={()=>load(0)}>Refresh registry</button>
    {page&&<><p>{page.total} total entries · {page.apps.length} compatible apps on this page</p>
      {page.apps.map(app=><button className="app-card" key={app.publisher+':'+app.id+':'+app.version} onClick={()=>open(app)}>{app.name} · v{app.version} · {app.publisher}</button>)}
      {start>0&&<button className="secondary" disabled={busy} onClick={()=>load(start-5)}>Previous entries</button>}
      {start+5<page.total&&<button className="secondary" disabled={busy} onClick={()=>load(start+5)}>Next entries</button>}</>}
    <p role="status">{busy?'Checking live Onyx data…':message}</p>
  </section>
}
