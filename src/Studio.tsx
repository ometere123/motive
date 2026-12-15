import {useEffect,useState} from 'react';
import {manifestSchema,type Manifest} from '@motive-gno/schema';
import {digest,canonicalJson,publication,recipePublication,importRecipe,exampleRecipe,manifestDigest,registryPage,registryHistory,forkPublication,deprecation,isGnoAddress,type HistoryRow} from '@motive-gno/sdk';
import {requireDeployment} from './deployment';
import {download} from './Composer';
import {Authorize} from './WalletAuth';

export function Studio({open}:{open:(app:Manifest)=>void}){
  const [draft,setDraft]=useState<Manifest>();
  const [message,report]=useState('');
  const [page,setPage]=useState<Awaited<ReturnType<typeof registryPage>>>();
  const [start,setStart]=useState(0);
  const [hist,setHist]=useState<HistoryRow[]>([]);const [me,setMe]=useState('');
  const [recipeText,setRecipeText]=useState('');const [who,setWho]=useState('');
  const [busy,wait]=useState(false);
  type Staged={kind:string;signer:string;tx:Awaited<ReturnType<typeof publication>>;sha:string;lines:string[];rebuild:()=>Promise<unknown>;file:string};
  const [staged,setStaged]=useState<Staged>();
  async function stage(kind:string,signer:string,lines:string[],rebuild:()=>Promise<unknown>,file:string){const tx=await rebuild() as Staged['tx'];const sha=await digest(canonicalJson(tx));setStaged({kind,signer,tx,sha,lines,rebuild,file});report('Review the transaction below. Nothing has been sent to any wallet.')}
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
    <PublishGuide draft={draft} staged={!!staged} listed={!!draft&&!!page?.apps.some(x=>x.id===draft.id&&x.publisher===draft.publisher&&x.version===draft.version)}/>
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
      <button className="secondary" onClick={()=>open(draft)}>Preview this app</button>
      <button className="secondary" onClick={()=>download('manifest.json',draft)}>Download manifest</button>
      <button className="primary" disabled={busy} onClick={()=>void run(async()=>{const d=requireDeployment('onyx-1');await stage('studio:publish-app',draft.publisher,[`Publish app ${draft.id} v${draft.version} as ${draft.publisher}`,`Manifest digest ${await manifestDigest(draft)}`,'Fee 0.1 GNOT; registry storage deposit capped at 3 GNOT','Public and permanent text'],()=>publication(draft,d),'publish.unsigned.json')})}>Review publication</button></>}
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
    <button type="button" className="primary" disabled={busy||!recipeText} onClick={()=>void run(async()=>{const chk=importRecipe(recipeText);if(!chk.ok)throw Error(chk.reason);const rec=JSON.parse(recipeText) as {id:string;version:number;author:string};const d=requireDeployment('onyx-1');await stage('studio:publish-recipe',rec.author,[`Publish recipe ${rec.id} v${rec.version} as ${rec.author}`,`Recipe digest ${await digest(canonicalJson(rec))}`,'Names reviewed adapters only; grants no authority'],()=>recipePublication(rec,d),'recipe-publication.unsigned.json')})}>Review recipe publication</button>
    <h3>Version history, forks and deprecation</h3>
    <label>Your address (needed to fork or deprecate)<input value={me} onChange={e=>setMe(e.target.value.trim())} placeholder="g1…"/></label>
    <label>Publisher profile (filter by publisher address)<input value={who} onChange={e=>setWho(e.target.value.trim())} placeholder="g1…"/></label>
    {who&&(()=>{const mine=hist.filter(r=>r.publisher===who);return <p role="status">{isGnoAddress(who)?`${mine.length} entries on this page from ${who}: ${mine.filter(r=>r.kind==='app').length} apps, ${mine.filter(r=>r.kind==='recipe').length} recipes, ${mine.filter(r=>r.deprecated).length} deprecated. Publisher identity is the on-chain caller of the registry call; it is not an endorsement.`:'Enter a full Gno address.'}</p>})()}
    {hist.length===0?<p>No entries on this page.</p>:<ul>{hist.filter(r=>!who||r.publisher===who).map(r=><li key={r.identity}><b>{r.id}</b> v{r.version} · {r.publisher.slice(0,10)}… · {r.deprecated?'deprecated':'current'}{r.valid?r.recipe?' · recipe':'':r.kind==='recipe'?' · recipe entry (not an importable recipe)':' · not a valid canonical app payload (ignored)'}{r.parent?` · fork of ${r.parent.id} v${r.parent.version}`:''}
      {r.valid&&r.recipe&&!r.deprecated&&<button className="text-button" onClick={()=>{try{sessionStorage.setItem('motive.recipeImport',JSON.stringify(r.recipe));location.assign('/compose')}catch{report('Session storage unavailable.')}}}>Use recipe</button>}
      {r.valid&&r.app&&!r.deprecated&&<button className="text-button" disabled={busy||!isGnoAddress(me)||me===r.publisher} title={me===r.publisher?'Publish a new version instead of forking your own app':''} onClick={()=>void run(async()=>{const a=r.app!;const d=requireDeployment('onyx-1');const parent={publisher:r.publisher,id:r.id,version:r.version,digest:await manifestDigest(a)};const child={...a,id:(a.id+'-fork').slice(0,48),version:1,publisher:me,name:(a.name+' (fork)').slice(0,100)};await stage('studio:fork',me,[`Fork ${r.id} v${r.version} by ${r.publisher} as ${child.id} v1 under ${me}`,`Parent digest bound on-chain: ${parent.digest}`,'Fee 0.1 GNOT; storage capped at 3 GNOT'],()=>forkPublication(child,parent,d),'fork.unsigned.json')})}>Fork</button>}
      {!r.deprecated&&<button className="text-button" disabled={busy||me!==r.publisher} title={me!==r.publisher?'Only the publisher can deprecate':''} onClick={()=>void run(async()=>{const d=requireDeployment('onyx-1');await stage('studio:deprecate-'+r.kind,r.publisher,[`Deprecate ${r.kind} ${r.id} v${r.version} published by ${r.publisher}`,'The registry accepts this only from the original publisher'],()=>deprecation(r.publisher,r.id,r.version,d,r.kind==='recipe'?'recipe':'app'),'deprecate.unsigned.json')})}>Deprecate</button>}</li>)}</ul>}
    {staged&&<article className="empty stack" aria-label="Registry transaction review"><span className="eyebrow">REVIEW · SIGNATURE REQUIRED</span><h3>{staged.kind}</h3>
      <ul>{staged.lines.map(l=><li key={l}>{l}</li>)}</ul>
      <p>Signer {staged.signer} · gas limit {staged.tx.fee.gas_wanted} · fee {staged.tx.fee.gas_fee}. Review SHA-256 <code>{staged.sha}</code></p>
      <details><summary>Exact unsigned transaction</summary><pre className="render">{JSON.stringify(staged.tx,null,2)}</pre></details>
      <Authorize tx={staged.tx as never} signer={staged.signer} sha={staged.sha} kind={staged.kind} before={async()=>{const again=await staged.rebuild();return canonicalJson(again)===canonicalJson(staged.tx)?undefined:'The registry or inputs changed since this review. Review again; nothing was sent to the wallet.'}} onDone={()=>load(start)}/>
      <button className="text-button" onClick={()=>download(staged.file,staged.tx)}>Advanced: export unsigned transaction instead</button>
      <button className="text-button" onClick={()=>setStaged(undefined)}>Discard review</button></article>}
    <p role="status">{busy?'Checking live Onyx data…':message}</p>
  </section>
}

/** Ten-step publishing checklist with live status; each step maps to a control below. */
function PublishGuide({draft,staged,listed}:{draft?:Manifest;staged:boolean;listed:boolean}){
  const steps:[string,string,boolean][]=[
    ['Know what is supported','MOTIVE hosts declarative apps: a public realm view plus reviewed adapters (today: the WUGNOT wrap review). Apps cannot run arbitrary code or request write access.',true],
    ['Create or import a manifest','Fill in the form below, or load a manifest file in “Preview a manifest”.',!!draft],
    ['Validate the schema','Building the manifest validates it against the version 1 schema.',!!draft],
    ['Check the realm and adapters','The realm path must be a real gno.land realm; the wrap adapter is only allowed on the WUGNOT realm.',!!draft],
    ['Preview the app','Use “Preview this app” to see what users will see.',!!draft],
    ['Understand the cost','Publishing is one registry transaction signed in your wallet: a network fee (up to 0.1 GNOT) plus a small storage deposit, shown in the review.',staged],
    ['Review the transaction','The exact unsigned registry transaction is shown before anything is requested.',staged],
    ['Authorize in your wallet','Adena shows the same messages. MOTIVE never holds your keys.',staged],
    ['Verify the registry entry','After the transaction is confirmed, refresh the registry and look for your app and version.',listed],
    ['Be discovered','Listed apps appear for every MOTIVE user without redeploying the host.',listed]];
  const cur=steps.findIndex(x=>!x[2]);
  return <section aria-label="Publishing guide" className="stack"><strong>Publishing guide</strong><ol className="actions">{steps.map(([t,d,done],i)=><li key={t} aria-current={i===cur?'step':undefined}><span><b>{i+1}. {t}</b> <span className={done?'badge ok':'badge'}>{done?'Done':i===cur?'Next':'Later'}</span><br/><small>{d}</small></span></li>)}</ol></section>;
}
