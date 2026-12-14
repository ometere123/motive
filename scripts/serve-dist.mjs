// Serves dist/ exactly like the Vercel config (headers + SPA rewrite) to catch CSP problems before a real deployment.
import {createServer} from 'node:http';import {readFileSync,existsSync,statSync} from 'node:fs';import {join,extname} from 'node:path';
const cfg=JSON.parse(readFileSync('vercel.json','utf8'));const headers=Object.fromEntries(cfg.headers[0].headers.map(h=>[h.key,h.value]));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webm':'video/webm'};
const port=Number(process.env.PORT??4180);
createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://x').pathname);let f=join('dist',p);
 if(!f.startsWith('dist')||!existsSync(f)||statSync(f).isDirectory())f=join('dist','index.html');
 res.writeHead(200,{...headers,'content-type':types[extname(f)]??'application/octet-stream'});res.end(readFileSync(f))}).listen(port,'127.0.0.1',()=>console.log('serving dist on',port));
