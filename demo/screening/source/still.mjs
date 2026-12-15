import {chromium} from 'playwright';
const [,,s,t,out]=process.argv;const b=await chromium.launch({executablePath:process.env.CHROMIUM});const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file:///home/user/motive/.tmp/demo/gfx.html');await p.evaluate(()=>window.imgReady);const d=await p.evaluate(([s,t])=>{render(s,t);return document.getElementById('c').toDataURL('image/png')},[s,+t]);
(await import('node:fs')).writeFileSync(out,Buffer.from(d.split(',')[1],'base64'));await b.close();
