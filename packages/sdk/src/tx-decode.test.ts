import {describe,expect,it} from 'vitest';
import {decodeTransaction,verifyDecodedAgainstIntent} from './tx-decode.ts';
const hex='0a730a0d2f62616e6b2e4d736753656e6412620a286731797537666e30637767786b307a6e7972703967663379686a6e3936646d77793963386e366572122867313577663264347172753674367a753637666673336632336471383039767732397337383064721a0c3230303030303075676e6f740af3010a0a2f766d2e6d5f63616c6c12e4010a286731797537666e30637767786b307a6e7972703967663379686a6e3936646d77793963386e3665722246676e6f2e6c616e642f722f6731797537666e30637767786b307a6e7972703967663379686a6e3936646d77793963386e3665722f6d6f746976652f6f7574636f6d65732f76312a134173736572744e617469766541744c6561737432286731797537666e30637767786b307a6e7972703967663379686a6e3936646d77793963386e366572322867313577663264347172753674367a75363766667333663233647138303976773239733738306472320732303030303030121208808ece1c120b35303030303075676e6f741a7e0a3a0a132f746d2e5075624b6579536563703235366b3112230a2102b81ac2e97187509dddc8f5167fb326677b6b5e321d33aeaec69ddba28b93c04f1240876c6514b434f4bfadb3c46fde37a9af57c86b2fa4f8d2c5881d1348262e2a9d6d4b5946a62e81bc0bdcedef2c631cc129b7832c798204a18899d6ebcf279a5022226d6f746976652070726f746563746564206e6174697665207061796d656e74206f6b';
const b64=btoa(String.fromCharCode(...hex.match(/../g)!.map(x=>parseInt(x,16))));
const signer='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er';
const intended={msg:[{'@type':'/bank.MsgSend',from_address:signer,to_address:'g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr',amount:'2000000ugnot'},{'@type':'/vm.m_call',caller:signer,send:'',max_deposit:'',pkg_path:`gno.land/r/${signer}/motive/outcomes/v1`,func:'AssertNativeAtLeast',args:[signer,'g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr','2000000']}],fee:{gas_wanted:'30000000',gas_fee:'500000ugnot'},memo:'motive protected native payment ok'};
describe('decodeTransaction',()=>{
 it('decodes a real Onyx transaction',()=>{const d=decodeTransaction(b64);expect(d.msg).toHaveLength(2);expect(d.fee).toEqual({gas_wanted:'30000000',gas_fee:'500000ugnot'});expect(d.signatures[0].pubKeyType).toBe('/tm.PubKeySecp256k1')});
 it('matches intent and rejects changed amount, order, fee, signer',()=>{
  expect(verifyDecodedAgainstIntent(b64,intended,signer).matches).toBe(true);
  expect(verifyDecodedAgainstIntent(b64,{...intended,msg:[...intended.msg].reverse()},signer).matches).toBe(false);
  expect(verifyDecodedAgainstIntent(b64,{...intended,fee:{...intended.fee,gas_fee:'1ugnot'}},signer).matches).toBe(false);
  expect(verifyDecodedAgainstIntent(b64,intended,'g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr').matches).toBe(false);
 });
 it('rejects garbage',()=>{expect(verifyDecodedAgainstIntent(btoa('\xff\xff\xff'),intended,signer).matches).toBe(false)});
});
describe('wallet fee re-estimation',()=>{
 it('accepts a lower fee only under the at-most policy and never a higher one',()=>{
  const lower={...intended,fee:{gas_wanted:'50000000',gas_fee:'1000000ugnot'}};
  const r=verifyDecodedAgainstIntent(b64,lower,signer,'at-most');expect(r).toMatchObject({matches:true,fee:'within-reviewed-maximum'});
  expect(verifyDecodedAgainstIntent(b64,lower,signer,'exact').matches).toBe(false);
  const higher={...intended,fee:{gas_wanted:'1000000',gas_fee:'1000ugnot'}};
  expect(verifyDecodedAgainstIntent(b64,higher,signer,'at-most')).toMatchObject({matches:false,fee:'exceeds-reviewed'});
  expect(verifyDecodedAgainstIntent(b64,intended,signer,'at-most')).toMatchObject({matches:true,fee:'exact'});
 });
});
