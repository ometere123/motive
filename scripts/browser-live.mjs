import {chromium} from 'playwright';
import {fixtureOwner as owner} from './deployment.mjs';
import assert from 'node:assert/strict';
const origin=process.argv.includes('--local')?'http://127.0.0.1:4176':process.env.MOTIVE_PUBLIC_ORIGIN;
if(!origin || (!process.argv.includes('--local') && !/^https:\/\//.test(origin))) throw Error('Set MOTIVE_PUBLIC_ORIGIN to the verified fresh deployment.');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 p.setDefaultTimeout(20000);
 await p.goto(origin+'/compose',{waitUntil:'domcontentloaded'});
 await p.getByLabel('Signer address').fill(owner);
 const wrap=p.getByLabel(/Wrap amount/);
 await wrap.fill('1000');
 await p.getByText('Save draft').click();
 await p.getByRole('button',{name:'Review outcome'}).click();
 await p.getByText('Export unsigned intent').waitFor();
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log(origin,new Date().toISOString(),await p.getByText(/Review SHA-256/).innerText());
 await p.screenshot({path:'evidence/'+(origin.startsWith('https')?'public':'local')+'-review-390.png',fullPage:true});
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.context().setOffline(true);
 await p.reload({waitUntil:'domcontentloaded'});
 assert.equal(await wrap.inputValue(),'1000');
 assert.equal(await p.getByText('Export unsigned intent').count(),0);
 await p.getByRole('button',{name:'Review outcome'}).click();
 await p.getByText(/Drafts remain available/).waitFor();
 assert.equal(await p.getByText('Export unsigned intent').count(),0);
 console.log('Offline draft restored without a cached review.');
}finally{await b.close()}
