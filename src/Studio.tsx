import {useEffect,useState} from 'react';
import {manifestSchema,type Manifest} from '@motive-gno/schema';
import {publication,recipePublication,importRecipe,exampleRecipe,manifestDigest,registryPage,registryHistory,forkPublication,deprecation,isGnoAddress,type HistoryRow} from '@motive-gno/sdk';
import {requireDeployment} from './deployment';
import {download} from './Composer';

export function Studio({open}:{open:(app:Manifest)=>void}){
  const [draft,setDraft]=useState<Manifest>();
  const [message,report]=useState('');
  const [page,setPage]=useState<Awaited<ReturnType<typeof registryPage>>>();
  const [start,setStart]=useState(0);
  const [hist,setHist]=useState<HistoryRow[]>([]);const [me,setMe]=useState('');
  const [recipeText,setRecipeText]=useState('');const [who,setWho]=useState('');
  const [busy,wait]=useState(false);
  async function run(task:()=>Promise<void>){
    wait(true);report('');
    try{await task()}catch(e){report(e instanceof Error?e.message:'Operation unavailable')}
    finally{wait(false)}
  }
  function load(offset:number){
    void run(async()=>{const d=requireDeployment('onyx-1');const result=await registryPage(offset,d);setPage(result);setStart(offset);setHist((await registryHistory(offset,d)).rows)});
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
    <h3>Publish a recipe</h3>
    <p>A recipe only names reviewed adapters and parameters; publishing it grants no authority. The unsigned publication is signed on your own device.</p>
    <label>Recipe JSON<textarea value={recipeText} onChange={e=>setRecipeText(e.target.value.slice(0,8000))} rows={4} className="mono"/></label>
    <button type="button" className="text-button" onClick={()=>setRecipeText(JSON.stringify(exampleRecipe))}>Load example recipe</button>
    <button type="button" className="secondary" disabled={busy||!recipeText} onClick={()=>void run(async()=>{const chk=importRecipe(recipeText);if(!chk.ok)throw Error(chk.reason);const tx=await recipePublication(JSON.parse(recipeText),requireDeployment('onyx-1'));download('recipe-publication.unsigned.json',tx);report('Unsigned recipe publication downloaded. Review author, ID and digest before signing.')})}>Check and export recipe publication</button>
    <h3>Version history, forks and deprecation</h3>
    <label>Your address (needed to fork or deprecate)<input value={me} onChange={e=>setMe(e.target.value.trim())} placeholder="g1…"/></label>
    <label>Publisher profile (filter by publisher address)<input value={who} onChange={e=>setWho(e.target.value.trim())} placeholder="g1…"/></label>
    {who&&(()=>{const mine=hist.filter(r=>r.publisher===who);return <p role="status">{isGnoAddress(who)?`${mine.length} entries on this page from ${who}: ${mine.filter(r=>r.kind==='app').length} apps, ${mine.filter(r=>r.kind==='recipe').length} recipes, ${mine.filter(r=>r.deprecated).length} deprecated. Publisher identity is the on-chain caller of the registry call; it is not an endorsement.`:'Enter a full Gno address.'}</p>})()}
    {hist.length===0?<p>No entries on this page.</p>:<ul>{hist.filter(r=>!who||r.publisher===who).map(r=><li key={r.identity}><b>{r.id}</b> v{r.version} · {r.publisher.slice(0,10)}… · {r.deprecated?'deprecated':'current'}{r.valid?r.recipe?' · recipe':'':r.kind==='recipe'?' · recipe entry (not an importable recipe)':' · not a valid canonical app payload (ignored)'}{r.parent?` · fork of ${r.parent.id} v${r.parent.version}`:''}
      {r.valid&&r.recipe&&!r.deprecated&&<button className="text-button" onClick={()=>{try{sessionStorage.setItem('motive.recipeImport',JSON.stringify(r.recipe));location.assign('/compose')}catch{report('Session storage unavailable.')}}}>Use recipe</button>}
      {r.valid&&r.app&&!r.deprecated&&<button className="text-button" disabled={busy||!isGnoAddress(me)||me===r.publisher} title={me===r.publisher?'Publish a new version instead of forking your own app':''} onClick={()=>void run(async()=>{const a=r.app!;const tx=await forkPublication({...a,id:(a.id+'-fork').slice(0,48),version:1,publisher:me,name:(a.name+' (fork)').slice(0,100)},{publisher:r.publisher,id:r.id,version:r.version,digest:await manifestDigest(a)},requireDeployment('onyx-1'));download('fork.unsigned.json',tx);report('Unsigned fork downloaded. It binds the parent digest on-chain; review before signing.')})}>Fork</button>}
      {!r.deprecated&&<button className="text-button" disabled={busy||me!==r.publisher} title={me!==r.publisher?'Only the publisher can deprecate':''} onClick={()=>void run(async()=>{download('deprecate.unsigned.json',await deprecation(r.publisher,r.id,r.version,requireDeployment('onyx-1')));report('Unsigned deprecation downloaded. The registry only accepts it from the original publisher.')})}>Deprecate</button>}</li>)}</ul>}
    <p role="status">{busy?'Checking live Onyx data…':message}</p>
  </section>
}
