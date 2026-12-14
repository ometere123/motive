// Typed generic forms (D07) and unsupported functions (D08) in the browser. The typed-form check is live against Onyx;
// the unsupported-signature check intercepts the qfuncs response with a synthetic function list (labelled as such) because no
// convenient live realm with an unsupported signature is stable.
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const realm='gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/outcomes/v1';
{const p=await (await b.newContext()).newPage();await p.goto(base+'/apps');await p.fill('#realm',realm);await p.getByRole('button',{name:'Inspect realm'}).click();
 await p.getByRole('button',{name:'AssertDeadline'}).click();
 ok(await p.getByText('AssertDeadline · inspect only').count()===1,'Live: a typed form is generated from the on-chain function signature');
 const fields=await p.locator('article form label').allInnerTexts();ok(fields.some(t=>/int64/.test(t))&&fields.some(t=>/string/.test(t)),'Fields carry the advertised types ('+fields.map(t=>t.replace(/\n/g,' ')).join(' | ')+')');
 await p.locator('article form input').nth(1).fill('12.5');await p.getByRole('button',{name:'Check argument types'}).click();
 ok(await p.getByText(/Check .* for type int64/).count()===1,'Invalid int64 value is rejected with the field and type');
 await p.locator('article form input').nth(1).fill('12');await p.getByRole('button',{name:'Check argument types'}).click();
 ok(await p.getByText(/Types match the advertised interface. No call was sent./).count()===1,'Valid values pass and no call is sent');
 ok(await p.getByRole('button',{name:/Sign|Authorize|Send call/}).count()===0,'No write control exists for an unreviewed function');}
{const p=await (await b.newContext()).newPage();
 await p.route(/abci_query.*qfuncs|abci_query\?path=%22vm%2Fqfuncs/,r=>{const body={jsonrpc:'2.0',id:-1,result:{response:{ResponseBase:{Error:null,Data:Buffer.from(JSON.stringify([{FuncName:'Weird',Params:[{Name:'xs',Type:'[]string'},{Name:'m',Type:'map[string]int'}]},{FuncName:'Fine',Params:[{Name:'n',Type:'string'}]}])).toString('base64')}}}};r.fulfill({json:body})});
 await p.goto(base+'/apps');await p.fill('#realm',realm);await p.getByRole('button',{name:'Inspect realm'}).click();
 await p.getByRole('button',{name:'Weird'}).click();
 ok(await p.getByText('Unsupported signature. No call available.').count()===1,'Synthetic: unsupported parameter types show no call controls');
 ok(await p.locator('article form').count()===0,'Synthetic: no form is offered for the unsupported function');}
{const p=await (await b.newContext()).newPage();let blocked=true;
 await p.route(/rpc\.latest\.testnets\.gno\.land/,r=>blocked?r.abort('connectionreset'):r.continue());
 await p.goto(base+'/apps');await p.fill('#realm',realm);await p.getByRole('button',{name:'Inspect realm'}).click();
 await p.getByRole('alert').first().waitFor({timeout:30000});ok(true,'RPC interruption: Apps shows a readable error instead of stale or empty data ('+(await p.getByRole('alert').first().innerText()).slice(0,80)+')');
 await p.goto(base+'/proof');await p.getByRole('button',{name:'Verify on Onyx'}).first().click();await p.waitForTimeout(3000);
 ok((await p.locator('.proof-list > li [role=status]').first().innerText()).includes('Check unavailable'),'RPC interruption: Proof reports "Check unavailable" and never a verdict');
 blocked=false;await p.getByRole('button',{name:'Verify on Onyx'}).first().click();await p.waitForFunction(()=>/✓/.test(document.querySelector('.proof-list > li [role=status]').textContent),null,{timeout:30000});ok(true,'RPC recovery: the same control succeeds once the node is reachable');}
await b.close();process.exit(fail?1:0);
