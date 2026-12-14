import {validateRecipe, resolveRecipe, isGnoAddress, type Recipe} from '@motive-gno/schema';
import type {Handoff} from './wallet.ts';
/** Host-owned adapters a recipe may reference on Onyx. A recipe supplies names and bindings only; it never supplies messages, packages or guards. */
export const approvedAdapters=new Set(['onyx-1:wugnot-wrap-v1','onyx-1:native-send-v1','onyx-1:final-balance-guard-v1']);
export const exampleRecipe:Recipe={schemaVersion:1,id:'wrap-and-pay',version:1,title:'Wrap GNOT and pay a recipient',author:'g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er',networks:['onyx-1'],
 parameters:[{id:'wrap-amount',type:'uint',required:true},{id:'who',type:'address',required:true},{id:'pay-amount',type:'uint',required:true}],
 steps:[{id:'wrap',adapterId:'wugnot-wrap-v1',bindings:[{input:'amount',parameter:'wrap-amount'}]},{id:'pay',adapterId:'native-send-v1',bindings:[{input:'recipient',parameter:'who'},{input:'amount',parameter:'pay-amount'}]}],
 conditions:[{id:'final',adapterId:'final-balance-guard-v1',bindings:[]}]};
export type RecipePlan={ok:true;title:string;parameters:Recipe['parameters'];intent:(values:Record<string,string>,signer:string)=>{ok:true;handoff:Handoff}|{ok:false;reason:string}}|{ok:false;reason:string};
/** Imports untrusted recipe JSON. Fails closed when any step or condition names an adapter the host has not approved. */
export function importRecipe(text:string):RecipePlan{
 if(text.length>64_000)return {ok:false,reason:'Recipe file is too large.'};
 let raw:unknown;try{raw=JSON.parse(text)}catch{return {ok:false,reason:'Not valid JSON.'}}
 const v=validateRecipe(raw);if(!v.success)return {ok:false,reason:'Not a valid MOTIVE recipe: '+(v.error.issues[0]?.message??'unexpected content')};
 const r=v.data;const res=resolveRecipe(r,'onyx-1',approvedAdapters);
 if(!res.available)return {ok:false,reason:r.networks.includes('onyx-1')?`Steps not supported by this host: ${res.unresolved.join(', ')}`:'This recipe does not target Onyx.'};
 const wraps=r.steps.filter(s=>s.adapterId==='wugnot-wrap-v1'),sends=r.steps.filter(s=>s.adapterId==='native-send-v1');
 if(wraps.length!==1||sends.length>1||r.steps.length!==wraps.length+sends.length)return {ok:false,reason:'This host supports exactly one wrap step and at most one send step.'};
 if(!r.conditions.every(c=>c.adapterId==='final-balance-guard-v1'))return {ok:false,reason:'Unsupported condition.'};
 const bind=(step:Recipe['steps'][number],input:string)=>step.bindings.find(b=>b.input===input)?.parameter;
 const type=(id:string|undefined)=>r.parameters.find(p=>p.id===id)?.type;
 const wrapParam=bind(wraps[0]!,'amount');
 if(!wrapParam||type(wrapParam)!=='uint')return {ok:false,reason:'The wrap step needs a numeric amount parameter.'};
 let sendParams:[string,string]|undefined;
 if(sends[0]){const a=bind(sends[0],'recipient'),b=bind(sends[0],'amount');if(!a||!b||type(a)!=='address'||type(b)!=='uint')return {ok:false,reason:'The send step needs an address recipient and a numeric amount.'};sendParams=[a,b]}
 return {ok:true,title:r.title,parameters:r.parameters,intent:(values,signer)=>{
  if(!isGnoAddress(signer))return {ok:false,reason:'Enter a valid signer address.'};
  const uint=(k:string)=>/^[1-9][0-9]{0,18}$/.test(values[k]??'');
  for(const p of r.parameters){const x=values[p.id]??'';if(p.type==='uint'&&!uint(p.id))return {ok:false,reason:`${p.id} must be a positive whole number.`};if(p.type==='address'&&!isGnoAddress(x))return {ok:false,reason:`${p.id} must be a valid Gno address.`}}
  const h:Handoff={signer,wrap:values[wrapParam]!};
  if(sendParams){h.recipient=values[sendParams[0]]!;h.amount=values[sendParams[1]]!}
  return {ok:true,handoff:h};
 }};
}
