import type {Deployment} from './release.ts';
import {z} from 'zod';
import {isGnoAddress} from '@motive-gno/schema';
import {dokimiCount,getNativeAccount, getRealmSource, getStatus, renderRealm} from './rpc.ts';

export const token='gno.land/r/gnoland/wugnot';
export const dokimi='gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1';
const address=z.string().refine(isGnoAddress);
const units=z.string().regex(/^(0|[1-9][0-9]{0,18})$/).refine(x=>BigInt(x)<=9223372036854775807n);
const text=(max:number)=>z.string().regex(/^[ -~]+$/).max(max).refine(v=>v===v.trim());
const experiment=z.object({
  title:text(60),hypothesis:text(400),metric:text(60),control:text(60),variant:text(60),
  direction:z.enum(['increase','decrease']),target:z.string().regex(/^[1-9][0-9]?$/),
  sample:z.string().regex(/^[1-9][0-9]{0,6}$/)
}).strict().refine(v=>v.control!==v.variant);
const transfer=z.object({recipient:address, amount:units}).strict();
const intent=z.object({
  network:z.literal('onyx-1'), signer:address, wrap:units,experiment:experiment.optional(),
  payment:transfer.optional(),team:z.array(transfer).min(1).max(3).optional(),reserve:units.optional(),
  order:z.array(z.enum(['register','wrap','send'])).min(1).max(3).refine(o=>new Set(o).size===o.length,'Each step may appear once').optional()
}).strict();
const state=z.object({height:units,count:z.string().regex(/^(0|[1-9][0-9]{0,8})$/).optional(),native:units,wrapped:units,recipientBalance:units.optional(),teamBalances:z.array(units).max(3).optional()}).strict();

export async function digest(value:string) {
  const bytes=await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function checkFile(realm:string,file:string,hash:string){
  const source=await getRealmSource('onyx-1',realm,file);
  if(await digest(source)!==hash)throw new Error('Source changed for '+realm);
}

export function compilePayment(input:unknown, snapshot:unknown, deployment:Deployment) {
  const paths=deployment.paths;
  const plan=intent.parse(input);
  if(plan.network!==deployment.network||false)throw Error('Deployment network mismatch');
  const observed=state.parse(snapshot);
  const {signer, payment}=plan;
  const wrap=BigInt(plan.wrap);
  const team=plan.team??[];
  const reserve=BigInt(plan.reserve??0);
  if(team.length&&(!payment||team.length!==observed.teamBalances?.length))throw Error('Missing recipient balances');
  if(new Set([signer,payment?.recipient,...team.map(x=>x.recipient)]).size!==2+team.length)throw Error('Each recipient must be unique and different from the signer.');
  const amount=team.reduce((sum,t)=>sum+BigInt(t.amount),BigInt(payment?.amount??0));
  const fee=100000n;
  const deposit=1000000n;
  const maximum=wrap+amount+fee+deposit;
  if(wrap<1000n || maximum>BigInt(observed.native))throw new Error('Minimum wrap is 1000 ugnot. Check available funds including fees and storage.');
  if(payment && (payment.recipient===signer || !BigInt(payment.amount) || observed.recipientBalance===undefined))throw new Error('Payment requires another account and a positive amount.');
  if(!BigInt(observed.height))throw new Error('Invalid observation height');
  const deadline=units.parse(String(BigInt(observed.height)+60n));
  const finalWrapped=units.parse(String(BigInt(observed.wrapped)+wrap));
  const call=(func:string,args:string[])=>({'@type':'/vm.m_call' as const,caller:signer,pkg_path:paths.guard as string,func,args,send:'',max_deposit:'1ugnot'});
  const before=[call('AssertDeadline',[signer,deadline]),call('AssertWugnotExact',[signer,signer,observed.wrapped])];
  const after=[call('AssertWugnotExact',[signer,signer,finalWrapped])];
  const actions=[{...call('Deposit',[]),pkg_path:token,send:wrap+'ugnot',max_deposit:deposit+'ugnot'}];
  const sends=[];
  if(payment){
    const recipients=[payment,...team];
    const balances=[observed.recipientBalance!,...observed.teamBalances??[]];
    for(const [i,t] of recipients.entries()){
      if(!BigInt(t.amount))throw Error('Every payment must be positive.');
      const start=balances[i];
      const end=units.parse(String(BigInt(start)+BigInt(t.amount)));
      before.push(call('AssertNativeExact',[signer,t.recipient,start]));
      sends.push({'@type':'/bank.MsgSend' as const,from_address:signer,to_address:t.recipient,amount:t.amount+'ugnot'});
      after.splice(after.length-1,0,call('AssertNativeExact',[signer,t.recipient,end]));
    }
  }
  if(reserve)after.push(call('AssertNativeAtLeast',[signer,signer,String(reserve)]));
  const exp=plan.experiment;
  if(exp){
    if(payment||observed.count===undefined)throw Error('Separate experiment registration from team payments. A verified count is required.');
    const id=String(BigInt(observed.count)+1n);
    const args=[exp.title,exp.hypothesis,exp.metric,exp.control,exp.variant,exp.direction,exp.target,exp.sample];
    const check=(name:string,values:string[])=>({...call(name,[signer,...values]),pkg_path:paths.dokimiGuard});
    before.push(check('AssertCount',[observed.count]));
    actions.unshift({...call('Register',args),pkg_path:dokimi,max_deposit:'2000000ugnot'});
    after.unshift(check('AssertOwner',[id]),check('AssertPlan',[id,...args]));
  }
  const maxCost=maximum+(exp?2000000n:0n)+BigInt(before.length+after.length);
  if(maxCost+reserve>BigInt(observed.native))throw new Error('Insufficient funds for reserve and storage ceilings');
  // Step order is user-visible and user-controlled; guards are order-independent because they assert final balances.
  const blocks:Record<'register'|'wrap'|'send',(typeof actions[number]|typeof sends[number])[]>={register:exp?[actions[0]!]:[],wrap:[actions[actions.length-1]!],send:sends};
  const present=(['register','wrap','send'] as const).filter(k=>blocks[k].length>0);
  const order=plan.order??present;
  if(order.length!==present.length||!present.every(k=>order.includes(k)))throw Error('Step order must list exactly the steps in this plan.');
  const tx={msg:[...before,...order.flatMap(k=>blocks[k]),...after],fee:{gas_wanted:team.length>1?'90000000':'50000000',gas_fee:fee+'ugnot'},memo:'',signatures:null};
  return {intent:plan,observed,deadline,finalWrapped,maxCost:String(maxCost),tx};
}

export async function reviewPayment(input:unknown,deployment:Deployment){
  const paths=deployment.paths;
  const plan=intent.parse(input);
  if(plan.network!==deployment.network)throw Error('Deployment network mismatch');
  const guardDigest=deployment.sourceDigests.outcomes;
  if(!guardDigest)throw Error('Deployment lacks a verified guard source digest');
  const status=await getStatus(plan.network);
  if(status.catchingUp)throw new Error('Onyx is catching up');
  const [from,to,wrapped,others]=await Promise.all([
    getNativeAccount(plan.network,plan.signer),
    plan.payment?getNativeAccount(plan.network,plan.payment.recipient):undefined,
    renderRealm(plan.network,token,fetch,8000,'balance/'+plan.signer),
    Promise.all((plan.team??[]).map(t=>getNativeAccount(plan.network,t.recipient))),
    checkFile(paths.guard,'outcomes.gno',guardDigest),
    checkFile(token,'wugnot.gno','c8c23da9f01b7bb7c5daf2766e7cb726143df03eac0e532b628c05135fd125ec')
  ]);
  if(!from.exists || others.some(t=>!t.exists) || (to&&!to.exists))throw new Error('An account could not be verified');
  let count;
  if(plan.experiment){
    try{
      if(!deployment.sourceDigests.dokimiOutcomes)throw Error('missing digest');
      await checkFile(paths.dokimiGuard,'guard.gno',deployment.sourceDigests.dokimiOutcomes);
    }catch{throw Error('Cannot verify the Onyx Dokimi guard. Registration blocked until its deployment and activation are confirmed.')}
    await checkFile(dokimi,'dokimi.gno','877871b61380924179300d62091524574d52b3cb01e4f8dcfbfd951c1c99594c');
    count=await dokimiCount();
  }
  const review={version:1,...compilePayment(plan,{count,height:status.height,native:from.nativeUgnot,wrapped,recipientBalance:to?.nativeUgnot,teamBalances:plan.team?others.map(t=>t.nativeUgnot):undefined},deployment),account:units.parse(from.account),sequence:units.parse(from.sequence)};
  return {...review,sha256:await digest(JSON.stringify(review))};
}

// Rebuild from typed inputs. No fields of a dropped transaction are trusted.
export async function verifyReview(input:unknown,approvedHash:string,deployment:Deployment){
  const saved=z.object({version:z.literal(1),intent,observed:state,account:units,sequence:units,sha256:z.string(),tx:z.unknown(),deadline:units,finalWrapped:units,maxCost:units}).strict().parse(input);
  const canonical={version:1,...compilePayment(saved.intent,saved.observed,deployment),account:saved.account,sequence:saved.sequence};
  if(!/^[a-f0-9]{64}$/.test(approvedHash)||saved.sha256!==approvedHash||await digest(JSON.stringify(canonical))!==approvedHash||
    saved.maxCost!==canonical.maxCost||saved.deadline!==canonical.deadline||saved.finalWrapped!==canonical.finalWrapped||JSON.stringify(saved.tx)!==JSON.stringify(canonical.tx))throw Error('Review changed or unsupported');
  return canonical;
}

export function requireFresh(approved:Awaited<ReturnType<typeof verifyReview>>,fresh:Awaited<ReturnType<typeof reviewPayment>>){
 const now=BigInt(fresh.observed.height);
 const {height:_,...start}=approved.observed;
 const {height:__,...current}=fresh.observed;
 if(now<BigInt(approved.observed.height)||now+3n>=BigInt(approved.deadline)||
   approved.sequence!==fresh.sequence||approved.account!==fresh.account||
   JSON.stringify(start)!==JSON.stringify(current)||JSON.stringify(approved.intent)!==JSON.stringify(fresh.intent))
   throw Error('Stale review. Refresh the review and reconcile prior activity first.');
}
