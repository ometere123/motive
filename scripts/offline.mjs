import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const files=['/index.html','/manifest.webmanifest','/icon.svg',...readdirSync('dist/assets').map(f=>'/assets/'+f)];
const hash=createHash('sha256');
for(const path of files)hash.update(readFileSync('dist'+path));
writeFileSync('dist/sw.js',`
const files=${JSON.stringify(files)}, cacheName='motive-shell-${hash.digest('hex')}';
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('motive-shell-')&&k!==cacheName)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin)return;
 const navigation=r.mode==='navigate';
 if(!navigation&&(!files.includes(u.pathname)||u.search))return;
 e.respondWith(fetch(r).catch(async()=>{
   const cache=await caches.open(cacheName);
   return await cache.match(navigation?'/index.html':u.pathname)||Response.error();
 }));
});
`);
