import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}), args:['--no-sandbox']});
try {
 for (const width of [320,390,430,768,820,1024,1280,1440,1920]) for(const theme of ['light','dark']) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  await page.addInitScript(t=>localStorage.setItem('motive.theme',t),theme);
  await page.route('https://rpc.latest.testnets.gno.land/**',async route=>{
    const url=new URL(route.request().url());
    const rawPath=url.searchParams.get('path')||''; const data=rawPath.includes('auth/accounts/')?JSON.stringify({BaseAccount:{address:'g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx',coins:'1234000ugnot'}}):rawPath==='"vm/qrender"'?'Example realm':rawPath==='"vm/qpaths?limit=10000"'?'gno.land/r/example/app\n':JSON.stringify([{FuncName:'Deposit'}]); const body=url.pathname==='/status'?{result:{node_info:{network:'onyx-1'},sync_info:{latest_block_height:'42',catching_up:false}}}:{result:{response:{ResponseBase:{Error:null,Data:Buffer.from(data).toString('base64')}}}};
    await route.fulfill({json:body,headers:{'access-control-allow-origin':'*'}});
  });
  await page.route('https://rpc.gno.land/**',async route=>{
    const url=new URL(route.request().url());
    const body=url.pathname==='/status'?{result:{node_info:{network:'gnoland-1'},sync_info:{latest_block_height:'2259421',catching_up:false}}}:JSON.parse(readFileSync(url.pathname==='/block'?'evidence/mainnet-public-block.json':'evidence/mainnet-public-block-results.json','utf8'));
    await route.fulfill({json:body,headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto('http://127.0.0.1:4174/',{waitUntil:'domcontentloaded'});
  await page.getByRole('heading',{name:/Discover apps/}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true,`home overflow ${width}/${theme}`);
  await page.getByRole('button',{name:'Browse apps',exact:true}).click();
  if(width===390 && theme==='light') {
    await page.getByRole('button',{name:'Inspect Dokimi'}).click();
    await page.getByText('gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1',{exact:true}).waitFor();
    await page.getByLabel('Realm path').fill('gno.land/r/gnoland/wugnot');
  }
  await page.getByRole('button',{name:'Inspect realm'}).click();
  await page.getByText('Example realm').waitFor();
  assert.equal(await page.getByText('Deposit',{exact:true}).count(),1);
  if(width===390 && theme==='light') {
    await page.getByRole('button',{name:'Discover realms'}).click();
    await page.getByRole('button',{name:/^app 1 package/}).waitFor();
    const manifest={schemaVersion:1,id:'test',version:1,name:'Fixture manifest',network:'onyx-1',realm:'gno.land/r/gnoland/wugnot',publisher:'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5',components:[{type:'text',text:'Preview text'},{type:'read',label:'View',readId:'realm-render'},{type:'action',label:'Deposit',adapterId:'deposit'}]};
    await page.locator('#manifest-file').setInputFiles({name:'manifest.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(manifest))});
    await page.getByRole('heading',{name:'Fixture manifest'}).waitFor();
    await page.getByRole('button',{name:'Read realm view'}).click();
    await page.locator('.manifest-output').getByText('Example realm').waitFor();
    await page.getByText("Install this version").click();
    await page.getByText("Remove Fixture manifest").click();
    await page.getByText("Installed on this device").waitFor({state:"hidden"});
    assert.equal(await page.getByText('Action adapter unavailable; no transaction can be prepared.').count(),1);
  }
  await page.getByRole('button',{name:'Add to workspace'}).click();
  await page.getByRole('button',{name:'Remove from workspace'}).waitFor();
  const wide=await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth?'':[...document.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth>0).slice(-6).map(e=>e.tagName+'.'+e.className+' '+e.clientWidth+'/'+e.scrollWidth+' '+e.textContent.slice(0,30)).join(' | '));
  assert.equal(wide,'',`apps overflow ${width}/${theme}`);
  await page.keyboard.press('Tab'); assert.equal(await page.locator(':focus').count(),1);
  await page.goBack();
  if(width===390 && theme==='light') await page.goBack();
  await page.getByRole('heading',{name:/Discover apps/}).waitFor();
  await page.goForward(); await page.getByRole('heading',{name:'Find your apps.'}).waitFor();
  await page.getByText('Example realm').waitFor();
  if(width===390 && theme==='light') {
    await page.getByRole('button',{name:'Account',exact:true}).click();
    await page.getByLabel('Gno public address').fill('g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx');
    await page.getByRole('button',{name:'View account'}).click();
    await page.getByText('1.234 GNOT',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Hide balance'}).click();
    assert.equal(await page.getByText('1.234 GNOT',{exact:true}).count(),0);
    await page.getByLabel('Network').selectOption('gnoland-1');
    await page.getByRole('button',{name:'Activity',exact:true}).click();
    await page.getByLabel('Block height').fill('2259420');
    await page.getByLabel('Transaction hash').fill('kzI3sS7XvNzlFPv5sqvTxt7OrXpe8ALWSy+uvAZIfuo=');
    await page.getByRole('button',{name:'Inspect transaction'}).click();
    await page.getByRole('heading',{name:'Node reported success'}).waitFor();
    await page.getByText(/Inclusion proof, signature, reviewed messages and intended outcome are not verified/).waitFor();
  }
  await page.goto('http://127.0.0.1:4174/compose');
  await page.getByRole('button',{name:'Add native payment'}).click();
  await page.getByLabel('Recipient address').fill('g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx');
  await page.getByRole('button',{name:'Save draft'}).click();
  await page.reload();
  await page.getByLabel('Recipient address').waitFor();
  assert.equal(await page.getByLabel('Recipient address').inputValue(),'g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'compose overflow '+width);
  await page.close();
 }
 console.log('PASS: mocked RPC browser checks at 9 widths in light/dark; inspect, pin, focus, reduced motion, no document overflow. Emulation only.');
} finally {await browser.close()}
