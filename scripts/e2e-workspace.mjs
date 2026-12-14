// Workspace export/import and permission view in a real browser.
import {chromium} from 'playwright';import {writeFileSync,readFileSync} from 'node:fs';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const o='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er';
const app={schemaVersion:1,id:'demo',version:1,name:'Demo App',network:'onyx-1',realm:`gno.land/r/${o}/motive/registry/v1`,publisher:o,components:[{type:'text',text:'hello'},{type:'action',label:'Wrap',adapterId:'wrap'}]};
const good={format:'motive-workspace',version:1,pins:[`gno.land/r/${o}/motive/outcomes/v1`],installed:{'onyx-1':[app],'gnoland-1':[]},activity:{'onyx-1':[],'gnoland-1':[]}};
const dir=process.env.TMPDIR??'/tmp';writeFileSync(dir+'/ws-good.json',JSON.stringify(good));writeFileSync(dir+'/ws-bad.json',JSON.stringify({...good,pins:['javascript:alert(1)']}));
const ctx=await b.newContext({acceptDownloads:true});const p=await ctx.newPage();await p.goto(base+'/account');
await p.locator('input[type=file]').setInputFiles(dir+'/ws-bad.json');await p.waitForTimeout(500);ok(await p.getByText(/Not a valid MOTIVE workspace/).count()>0,'Malformed workspace is rejected');
await p.locator('input[type=file]').setInputFiles(dir+'/ws-good.json');await p.getByRole('button',{name:/Replace this device/}).click();await p.waitForTimeout(300);
await p.reload();ok(await p.getByText('Demo App').count()>0,'Imported app persists across reload');ok(await p.getByText(/cannot sign · cannot hold keys/).count()>0,'Permissions view states no signing/key custody');
const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Export workspace'}).click()]);const path=await d.path();const out=JSON.parse(readFileSync(path,'utf8'));
ok(out.format==='motive-workspace'&&out.installed['onyx-1'].length===1&&out.pins.length===1,'Export round-trips the imported workspace');ok(!/mnemonic|private|seed|password/i.test(JSON.stringify(out)),'Export contains no secrets');
await b.close();process.exit(fail?1:0);
