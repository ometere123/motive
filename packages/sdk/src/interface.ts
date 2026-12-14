import {z} from 'zod';
import {isGnoAddress} from '@motive-gno/schema';
const name=z.string().regex(/^[A-Za-z_][A-Za-z_0-9]{0,79}$/);
const metadata=z.object({FuncName:name,Params:z.array(z.object({Name:name,Type:z.string().max(1024)})).max(24).nullish()});
export function interfaces(raw:unknown){
 if(!Array.isArray(raw)||raw.length>512)return [];
 return raw.flatMap(item=>{
   const parsed=metadata.safeParse(item);
   if(!parsed.success)return [];
   const args=parsed.data.Params??[];
   const fields=args[0]?.Type.startsWith('interface {.seal func(); Address func() .uverse.address;')?args.slice(1):args;
   return [{name:parsed.data.FuncName,fields,manual:parsed.data.Params!==undefined&&fields.every(f=>/^(string|bool|address|\.uverse\.address|u?int(8|16|32|64)?)$/.test(f.Type))}];
 });
}
export function typedValue(type:string,value:string){
 if(type==='string')return value.length<=512&&!/[\x00-\x1f\x7f]/.test(value);
 if(type==='address'||type==='.uverse.address')return isGnoAddress(value);
 if(type==='bool')return value==='true'||value==='false';
 const bits=/^(u?)int(8|16|32|64)?$/.exec(type);
 if(!bits||! /^(0|-?[1-9][0-9]{0,19})$/.test(value))return false;
 const limit=1n<<BigInt(Number(bits[2]??64)-(bits[1]?0:1));
 return BigInt(value)>=(bits[1]?0n:-limit)&&BigInt(value)<limit;
}
