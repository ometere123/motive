// Live-network browser test: the independently published registry app appears and its read works in the built host. Public-network evidence.
import {chromium} from 'playwright';
const url=process.env.URL??'http://127.0.0.1:4173/apps';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM??undefined});const p=await b.newPage({ignoreHTTPSErrors:true});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(url);
const card=p.getByRole('button',{name:/WUGNOT wrap review.*v2.*g15wf2d4/});
await card.waitFor({timeout:45000});await card.click();
await p.getByText('Registry publisher (bound to the publishing account on-chain)').waitFor();
await p.getByRole('button',{name:'Read realm view'}).click();
await p.locator('pre.render').last().waitFor({timeout:30000});
const text=await p.locator('pre.render').last().innerText();
await p.screenshot({path:process.env.SHOT??'evidence/onyx/registry-app-live.png',fullPage:true});
console.log('PASS registry app listed, opened and read live;',text.slice(0,60).replace(/\n/g,' '),'| page errors:',errs.length);
await b.close();
