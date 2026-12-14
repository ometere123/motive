import {chromium} from 'playwright';
import {fixtureOwner as owner} from './deployment.mjs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
const size={width:1280,height:800};
const ctx=await b.newContext({viewport:size,recordVideo:{dir:'release-artifacts/recordings',size}});
const p=await ctx.newPage();
p.setDefaultTimeout(20000);
const hold=(ms=2500)=>p.waitForTimeout(ms);
const button=name=>p.getByRole('button',{name,exact:true});
async function click(name){await button(name).click();await hold(1200)}
async function show(el,ms=3200){
 await el.waitFor();
 await el.evaluate(node=>node.scrollIntoView({block:'center',behavior:'smooth'}));
 await hold(ms);
}
try{
 if(!process.env.MOTIVE_PUBLIC_ORIGIN || !/^https:\/\//.test(process.env.MOTIVE_PUBLIC_ORIGIN)) throw Error('Set MOTIVE_PUBLIC_ORIGIN to the verified fresh deployment');
 await p.goto(process.env.MOTIVE_PUBLIC_ORIGIN,{waitUntil:'domcontentloaded'});
 await hold(3500);
 await click('Apps');
 await click('Discover realms');
 const search=p.getByLabel('Search realm paths');
 await show(search);
 await search.pressSequentially('wugnot',{delay:180});
 await hold();
 await p.getByRole('button',{name:/gno.land\/r\/gnoland\/wugnot/}).first().click();
 await show(p.getByRole('heading',{name:'Realm view'}));
 await click('Add to workspace');
 await click('Home');
 await show(p.getByText('Pick up where you left off'));
 await click('Apps');
 await show(p.locator('#manifest-file'));
 await p.locator('#manifest-file').setInputFiles('examples/apps/wrap.json');
 await show(p.getByRole('heading',{name:/Wrap review/}));
 await click('Install this version');
 await click('Read realm view');
 await show(p.locator('.manifest-output pre'));
 await p.getByText('Open MOTIVE wrap review').click();
 await show(p.getByLabel('Signer address'));
 await p.getByLabel('Signer address').fill(owner);
 await p.getByLabel(/Wrap amount/).pressSequentially('1000',{delay:220});
 await click('Review outcome');
 await show(p.getByText('Maximum debit',{exact:false}),5200);
 await p.getByText('Exact unsigned transaction').click();
 await show(p.locator('.manifest-output details details pre'),3600);
 await show(p.getByText('Export unsigned intent'),4000);
 await click('Compose');
 await p.getByRole('button',{name:/Register a Dokimi/}).click();
 await click('Read live experiment count');
 await show(p.getByText(/Onyx Dokimi experiments/),4000);
 await click('Account');
 await p.getByLabel('Gno public address').fill(owner);
 await click('View account');
 await show(p.getByText(/WUGNOT units/));
 await click('Activity');
 await click('Load guard deployment');
 await hold();
 await click('Inspect transaction');
 await show(p.getByRole('heading',{name:'Node reported success'}),5500);
 console.log('Public Onyx read and unsigned review walkthrough');
}finally{
 const video=p.video();
 await ctx.close();
 await b.close();
 console.log(await video.path());
}
