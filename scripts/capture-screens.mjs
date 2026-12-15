// Real screenshots of the running app (live Onyx data) for the design review and judge materials.
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});
for(const [name,vp,mobile] of [['desktop',{width:1440,height:900},false],['phone',{width:390,height:844},true]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:2,isMobile:mobile});const p=await ctx.newPage();
  for(const [slug,path] of [['home','/'],['apps','/apps'],['proof','/proof'],['account','/account']]){await p.goto(base+path);await p.waitForTimeout(slug==='proof'?9000:1500);await p.screenshot({path:`evidence/screens/${name}-${slug}.png`})}
  await p.goto(base+'/compose');await p.getByLabel('Signer address').fill('g1ss30m4grvuhyg9jgsh7aqv2ejd3jt5s7g60rga');await p.getByLabel(/Wrap amount/).fill('1000');
  await p.getByRole('button',{name:/Add native payment/}).click();await p.getByLabel('Recipient address').fill('g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er');await p.getByLabel(/Send amount/).fill('1000');
  await p.screenshot({path:`evidence/screens/${name}-compose.png`});
  await p.getByRole('button',{name:/Review|Check/}).first().click();await p.getByRole('heading',{name:/Authorize in your own wallet/}).waitFor({timeout:30000});
  await p.locator('article.empty').screenshot({path:`evidence/screens/${name}-review.png`});await ctx.close();
}
await b.close();
