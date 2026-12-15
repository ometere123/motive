import {describe,it,expect} from 'vitest';
import {requireFresh} from './onyx';
const base={observed:{height:'100',a:'1'},deadline:'160',sequence:'7',account:'5',intent:{signer:'g1x',wrap:'1000'}};
const r=(o:Record<string,unknown>={})=>({...base,...o}) as never;
describe('replay and stale-state protection (S03)',()=>{
  it('accepts an unchanged review observed later but before the deadline',()=>{expect(()=>requireFresh(r(),r({observed:{height:'105',a:'1'}}))).not.toThrow()});
  it('rejects a review whose account sequence has moved (a replayed or already-used review)',()=>{expect(()=>requireFresh(r(),r({sequence:'8'}))).toThrow(/Stale review/)});
  it('rejects a different account',()=>{expect(()=>requireFresh(r(),r({account:'6'}))).toThrow(/Stale review/)});
  it('rejects when the deadline is within three blocks or passed',()=>{expect(()=>requireFresh(r(),r({observed:{height:'157',a:'1'}}))).toThrow(/Stale review/);expect(()=>requireFresh(r(),r({observed:{height:'200',a:'1'}}))).toThrow(/Stale review/)});
  it('rejects chain state that moved under the guards',()=>{expect(()=>requireFresh(r(),r({observed:{height:'105',a:'2'}}))).toThrow(/Stale review/)});
  it('rejects a changed intent (tampered amount)',()=>{expect(()=>requireFresh(r(),r({intent:{signer:'g1x',wrap:'999999'}}))).toThrow(/Stale review/)});
  it('rejects a node that went backwards in height',()=>{expect(()=>requireFresh(r({observed:{height:'110',a:'1'}}),r({observed:{height:'105',a:'1'}}))).toThrow(/Stale review/)});
});
