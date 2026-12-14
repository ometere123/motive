import {z} from 'zod';
import {isGnoAddress} from '@motive-gno/schema';
import {isRealmPath} from '@motive-gno/schema';
const address=z.string().refine(isGnoAddress);
const units=z.string().regex(/^(0|[1-9][0-9]{0,18})$/);
const coins=z.string().regex(/^(?:[1-9][0-9]{0,18}ugnot)?$/);
const call=z.object({'@type':z.literal('/vm.m_call'),caller:address,send:coins,max_deposit:coins,pkg_path:z.string().refine(isRealmPath),func:z.string().regex(/^[A-Z][A-Za-z0-9_]{0,63}$/),args:z.array(z.string().max(1024)).max(32).default([])}).strict();
const bank=z.object({'@type':z.literal('/bank.MsgSend'),from_address:address,to_address:address,amount:z.string().regex(/^[1-9][0-9]{0,18}ugnot$/)}).strict();
const msg=z.discriminatedUnion('@type',[call,bank]);
export const transactionBodySchema=z.object({msg:z.array(msg).min(1).max(32),fee:z.object({gas_wanted:units,gas_fee:z.string().regex(/^[1-9][0-9]{0,18}ugnot$/)}).strict(),memo:z.string().max(256)}).strict();
const wire=transactionBodySchema.extend({signatures:z.unknown()}).strict();
export type ComparableTransaction=z.infer<typeof transactionBodySchema>;

/** Compare already-decoded fields only; never establishes inclusion, signature validity or success. */
export function compareDecodedTransaction(expected:unknown, observed:unknown, signer:unknown): {matches:boolean;reason:string} {
 const a=transactionBodySchema.safeParse(expected), b=wire.safeParse(observed);
 if(!a.success || !b.success || !isGnoAddress(signer)) return {matches:false,reason:'Invalid or unsupported transaction fields'};
 const permitted=(tx:ComparableTransaction)=>tx.msg.every(m=>m['@type']==='/vm.m_call'?m.caller===signer:m.from_address===signer);
 if(!permitted(a.data)||!permitted(b.data))return {matches:false,reason:'Signer differs from transaction messages'};
 const {signatures:ignored,...actual}=b.data; void ignored;
 if(JSON.stringify(a.data)!==JSON.stringify(actual))return {matches:false,reason:'Messages, order, fees or memo differ'};
 return {matches:true,reason:'Decoded fields match; chain, signature, inclusion and outcome remain unverified'};
}
