/** Local-chain-only proof compiler. Not an authorization or broadcast API. */
import { z } from 'zod';
import { isGnoAddress } from '@motive-gno/schema';
const address = z.string().refine(isGnoAddress, 'Invalid Gno address checksum');
const units = z.string().regex(/^(0|[1-9][0-9]{0,18})$/);
const recipe = z.object({
  network: z.literal('dev'), signer: address, startingWugnot: units,
  wrapUgnot: units, maxHeight: units,
}).strict();
const maxInt64 = 9223372036854775807n;
export type LocalCall = {'@type':'/vm.m_call';caller:string;send:string;max_deposit:string;pkg_path:string;func:string;args:string[]};
export function compileLocalWugnot(input: unknown): {network:'dev';messages:LocalCall[];principal:string;warning:string} {
  const r=recipe.parse(input); const start=BigInt(r.startingWugnot), wrap=BigInt(r.wrapUgnot), height=BigInt(r.maxHeight);
  if (wrap<1000n || wrap>maxInt64 || start>maxInt64 || start+wrap>maxInt64 || height<1n || height>maxInt64) throw new Error('Amount or deadline outside supported range');
  // Current account state and deployment identity remain required before signing.
  const guard='gno.land/r/motivefixture/outcomes';
  const call=(pkg_path:string,func:string,args:string[],send=''):LocalCall=>({'@type':'/vm.m_call',caller:r.signer,send,max_deposit:'',pkg_path,func,args});
  return {network:'dev',principal:`${wrap}ugnot`,warning:'Local fixture only; state, fee, source and transaction must be reviewed before use.',messages:[
    call(guard,'AssertDeadline',[r.signer,r.maxHeight]),
    call(guard,'AssertWugnotExact',[r.signer,r.signer,r.startingWugnot]),
    call('gno.land/r/gnoland/wugnot','Deposit',[],`${wrap}ugnot`),
    call(guard,'AssertWugnotExact',[r.signer,r.signer,String(start+wrap)]),
  ]};
}

export type LocalBankSend = {'@type':'/bank.MsgSend';from_address:string;to_address:string;amount:string};
const composition = recipe.extend({recipient: address, recipientStartingUgnot:units, sendUgnot:units}).strict();
/** A local proof plan only; recipient and account observations must be independently checked. */
export function compileLocalWrapAndSend(input:unknown): {network:'dev';messages:(LocalCall|LocalBankSend)[];principal:string;warning:string} {
  const r=composition.parse(input); const nativeStart=BigInt(r.recipientStartingUgnot), send=BigInt(r.sendUgnot);
  if (send<1n || send>maxInt64 || nativeStart>maxInt64 || nativeStart+send>maxInt64 || r.recipient===r.signer) throw new Error('Native amount or recipient outside supported range');
  const wrapPlan=compileLocalWugnot({network:r.network,signer:r.signer,startingWugnot:r.startingWugnot,wrapUgnot:r.wrapUgnot,maxHeight:r.maxHeight});
  const guard='gno.land/r/motivefixture/outcomes';
  const check=(expected:string):LocalCall=>({'@type':'/vm.m_call',caller:r.signer,send:'',max_deposit:'',pkg_path:guard,func:'AssertNativeExact',args:[r.signer,r.recipient,expected]});
  const [deadline,initial,deposit,final]=wrapPlan.messages;
  return {network:'dev',principal:`${BigInt(r.wrapUgnot)+send}ugnot`,warning:wrapPlan.warning,messages:[deadline,initial,check(r.recipientStartingUgnot),deposit,{'@type':'/bank.MsgSend',from_address:r.signer,to_address:r.recipient,amount:`${send}ugnot`},check(String(nativeStart+send)),final]};
}

const experimentText=z.string().min(1).max(60).refine(x=>x.trim()===x && !/[\u0000-\u001f\u007f]/.test(x));
const experimentLong=z.string().min(1).max(400).refine(x=>x.trim()===x && !/[\u0000-\u001f\u007f]/.test(x));
const experiment=z.object({
 network:z.literal('dev'),signer:address,startingWugnot:units,wrapUgnot:units,maxHeight:units,
 startingCount:z.number().int().min(0).max(1_000_000),title:experimentText,hypothesis:experimentLong,
 metric:experimentText,control:experimentText,variant:experimentText,direction:z.enum(['increase','decrease']),
 target:z.string().regex(/^(0|[1-9][0-9]{0,3})(?:\.[0-9]{1,2})?$/),minSample:z.number().int().min(1).max(10_000_000),
}).strict();
/** Local proof only: count-to-next-ID assumption is valid only for the pinned, freshly initialised fixture. */
export function compileLocalDokimiAndWugnot(input:unknown):{network:'dev';messages:LocalCall[];principal:string;warning:string} {
 const r=experiment.parse(input);
 if(r.control===r.variant)throw new Error('Control and variant must differ');
 const [whole,decimal='']=r.target.split('.');const bps=BigInt(whole)*100n+BigInt(decimal.padEnd(2,'0'));
 if(bps<1n||bps>100000n)throw new Error('Target percentage outside supported range');
 const wrap=compileLocalWugnot({network:r.network,signer:r.signer,startingWugnot:r.startingWugnot,wrapUgnot:r.wrapUgnot,maxHeight:r.maxHeight});
 const d='gno.land/r/motivefixture/dokimioutcomes';const app='gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1';
 const call=(pkg_path:string,func:string,args:string[]):LocalCall=>({'@type':'/vm.m_call',caller:r.signer,send:'',max_deposit:'',pkg_path,func,args});
 const data=[r.title,r.hypothesis,r.metric,r.control,r.variant,r.direction,r.target,String(r.minSample)];
 const id=String(r.startingCount+1);const [deadline,initial,deposit,final]=wrap.messages;
 return {network:'dev',principal:wrap.principal,warning:'Local pinned-source proof only; next ID, source, state, costs and authority must not be inferred on a public chain.',messages:[deadline,call(d,'AssertCount',[r.signer,String(r.startingCount)]),initial,call(app,'Register',data),deposit,call(d,'AssertOwner',[r.signer,id]),call(d,'AssertPlan',[r.signer,id,...data]),final]};
}
