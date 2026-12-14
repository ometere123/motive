import {describe,it,expect} from 'vitest';
import {validateRecipe,resolveRecipe} from './recipe';
const value={schemaVersion:1,id:'example',version:1,title:'Example',author:'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5',networks:['onyx-1'],parameters:[{id:'recipient',type:'address',required:true}],steps:[{id:'send',adapterId:'native-send',bindings:[{input:'to',parameter:'recipient'}]}],conditions:[{id:'check',adapterId:'native-floor',bindings:[{input:'owner',parameter:'recipient'}]}]};
describe('recipe contract',()=>{
 it('validates bindings but does not grant adapter authority',()=>{const result=validateRecipe(value);expect(result.success).toBe(true);if(result.success){expect(resolveRecipe(result.data,'onyx-1',new Set()).available).toBe(false);expect(resolveRecipe(result.data,'onyx-1',new Set(['onyx-1:native-send','onyx-1:native-floor'])).available).toBe(true)}});
 it('rejects unknown parameters, duplicate operations and untrusted code',()=>{
  expect(validateRecipe({...value,steps:[{...value.steps[0],bindings:[{input:'to',parameter:'missing'}]}]}).success).toBe(false);
  expect(validateRecipe({...value,conditions:[{...value.conditions[0],id:'send'}]}).success).toBe(false);
  expect(validateRecipe({...value,script:'alert(1)'}).success).toBe(false);
 });
});
