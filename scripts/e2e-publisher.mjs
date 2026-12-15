// Publisher profile page: filter live registry history by publisher (U10).
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const p=await (await b.newContext()).newPage();await p.goto(base+'/apps');
await p.locator('li',{hasText:'wrap-and-pay'}).first().waitFor({timeout:40000});
const pub='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr';
await p.getByLabel(/Publisher profile/).fill(pub);
ok(await p.getByText(/entries on this page from g15wf2d4.*apps.*recipes.*deprecated.*not an endorsement/).count()>0,'Publisher summary shows counts and the no-endorsement note');
ok(await p.locator('li',{hasText:'wrap-and-pay'}).count()===0&&await p.locator('li',{hasText:'wugnot-wrap-review'}).count()>0,'List is filtered to that publisher');
await p.getByLabel(/Publisher profile/).fill('g1nope');ok(await p.getByText('Enter a full Gno address.').count()>0,'Invalid address is refused');
await b.close();process.exit(fail?1:0);
