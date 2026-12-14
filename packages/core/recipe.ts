import {z} from 'zod';
import {isGnoAddress} from './address.ts';
const id=z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
const binding=z.object({input:id,parameter:id}).strict();
const operation=z.object({id,adapterId:id,bindings:z.array(binding).max(16)}).strict();
const parameter=z.object({id,type:z.enum(['address','uint','text']),required:z.literal(true)}).strict();
export const recipeSchema=z.object({
 schemaVersion:z.literal(1),id,version:z.number().int().positive(),title:z.string().min(1).max(120),
 author:z.string().refine(isGnoAddress),networks:z.array(z.enum(['onyx-1','gnoland-1'])).min(1).max(2),
 parameters:z.array(parameter).max(32),steps:z.array(operation).min(1).max(16),conditions:z.array(operation).min(1).max(16),
}).strict().superRefine((value,ctx)=>{
 const params=new Set<string>();
 for(const p of value.parameters){if(params.has(p.id))ctx.addIssue({code:'custom',message:`Duplicate parameter ${p.id}`});params.add(p.id)}
 const ids=new Set<string>();
 for(const op of [...value.steps,...value.conditions]){
  if(ids.has(op.id))ctx.addIssue({code:'custom',message:`Duplicate operation ${op.id}`});ids.add(op.id);
  const inputs=new Set<string>();for(const binding of op.bindings){if(inputs.has(binding.input))ctx.addIssue({code:'custom',message:`Duplicate input ${binding.input}`});inputs.add(binding.input);if(!params.has(binding.parameter))ctx.addIssue({code:'custom',message:`Unknown parameter ${binding.parameter}`})}
 }
 if(new Set(value.networks).size!==value.networks.length)ctx.addIssue({code:'custom',message:'Duplicate networks'});
});
export type Recipe=z.infer<typeof recipeSchema>;
export function validateRecipe(input:unknown){return recipeSchema.safeParse(input)}
/** Availability is host-owned and versioned; this function does not construct or authorize transactions. */
export function resolveRecipe(recipe:Recipe,network:'onyx-1'|'gnoland-1',approved:ReadonlySet<string>){
 const unresolved=[...recipe.steps,...recipe.conditions].filter(op=>!approved.has(`${network}:${op.adapterId}`)).map(op=>op.id);
 return {available:recipe.networks.includes(network)&&unresolved.length===0,unresolved};
}
