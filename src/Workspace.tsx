import {useState} from 'react';
import {exportWorkspace,parseWorkspace,permissionsOf} from '@motive-gno/sdk';
/** Device workspace: export, validated import and an honest permissions view. No keys or wallet data exist in a workspace. */
export function Workspace(){
 const [msg,setMsg]=useState('');const [pending,setPending]=useState<{writes:Record<string,string>;summary:string}|null>(null);
 const read=(k:string)=>{try{return localStorage.getItem(k)}catch{return null}};
 const ws=exportWorkspace(read);const apps=[...ws.installed['onyx-1'],...ws.installed['gnoland-1']];
 function exportFile(){const url=URL.createObjectURL(new Blob([JSON.stringify(ws,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='motive-workspace.json';a.click();URL.revokeObjectURL(url);setMsg('Workspace exported. It contains no keys or wallet data.')}
 async function pick(f:File|undefined){setPending(null);if(!f)return;if(f.size>2_000_000){setMsg('File is too large to be a MOTIVE workspace.');return}
  const r=parseWorkspace(await f.text());if(!r.ok){setMsg(r.reason);return}setPending(r);setMsg('Valid workspace: '+r.summary+'. Importing replaces what is saved on this device.')}
 function apply(){if(!pending)return;try{for(const [k,v] of Object.entries(pending.writes))localStorage.setItem(k,v);setMsg('Imported: '+pending.summary+'. Reload to see it everywhere.');setPending(null)}catch{setMsg('Device storage is unavailable; nothing was changed.')}}
 return <div className="empty stack" aria-label="Workspace"><strong>Workspace on this device</strong>
  <p>{ws.pins.length} pinned realms · {apps.length} installed apps · {ws.activity['onyx-1'].length+ws.activity['gnoland-1'].length} observed transactions.</p>
  <button className="secondary" onClick={exportFile}>Export workspace</button>
  <label>Import workspace<input type="file" accept="application/json,.json" onChange={e=>void pick(e.currentTarget.files?.[0])}/></label>
  {pending&&<button className="primary" onClick={apply}>Replace this device’s workspace</button>}
  <p role="status">{msg}</p>
  <h2>App permissions</h2>
  {apps.length===0?<p>No installed apps. Installed apps can never sign, send or hold keys; they only propose reviewed actions.</p>:<ul>{apps.map(a=>{const p=permissionsOf(a);return <li key={a.network+a.id+a.version}><b>{a.name}</b> v{a.version} · {a.network}<br/><small>{p.reads} reads · {p.actions.length} actions · cannot sign · cannot hold keys. {p.note}</small></li>})}</ul>}
 </div>
}
