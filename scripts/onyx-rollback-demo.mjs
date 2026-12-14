#!/usr/bin/env node
// Builds the two public rollback-demo transactions: [registry.Publish, outcomes.AssertDeadline].
// stage=fail: deadline already passed -> final assertion aborts the tx and rolls back the Publish.
// stage=ok:   same Publish with a future deadline -> commits.
import {createHash} from 'node:crypto';import {readFileSync, writeFileSync} from 'node:fs';
const [stage, out] = process.argv.slice(2);
const c = JSON.parse(readFileSync(new URL('../deployment/canonical.json', import.meta.url)));const o = c.canonicalAddress;
const payload = JSON.stringify({schema:'motive.recipe/1',id:'rollback-probe',title:'Rollback probe',purpose:'Public demonstration that a failing final assertion reverts the earlier publication.'});
const digest = createHash('sha256').update(payload).digest('hex');
const call = (pkg, func, args) => ({'@type':'/vm.m_call', caller:o, send:'', pkg_path:`gno.land/r/${o}/motive/${pkg}/v1`, func, args, max_deposit:'1000000ugnot'});
const height = stage === 'fail' ? '1' : '999999999';
const tx = {msg:[call('registry','Publish',['recipe','rollback-probe','1',digest,payload]), call('outcomes','AssertDeadline',[o,height])], fee:{gas_wanted:'30000000', gas_fee:'500000ugnot'}, signatures:null, memo:'motive rollback demo '+stage};
writeFileSync(out, JSON.stringify(tx));
