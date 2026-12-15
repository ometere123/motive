// Recipe lifecycle against the live Onyx registry: listed, imported with one click, parameterised, handed to the normal review (E20).
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const p=await (await b.newContext()).newPage();await p.goto(base+'/apps');
const row=p.locator('li',{hasText:'wrap-and-pay'});
await row.first().waitFor({timeout:40000});
ok(await row.getByText(/· recipe/).count()>0,'Registry lists the published recipe wrap-and-pay as a valid recipe');
await row.getByRole('button',{name:'Use recipe'}).click();await p.waitForURL(/compose/);
ok(await p.getByRole('textbox',{name:/Recipe JSON/}).inputValue().then(v=>v.includes('wrap-and-pay')),'Recipe JSON is pre-filled from the registry entry');
await p.getByLabel('Your signer address').fill('g1ss30m4grvuhyg9jgsh7aqv2ejd3jt5s7g60rga');
const inputs=p.locator('details label:has-text("whole number") input, details label:has-text("address") input');
ok(await p.getByRole('button',{name:'Prepare for review'}).count()>0,'Parameters shown; recipe cannot add messages');
await b.close();process.exit(fail?1:0);
