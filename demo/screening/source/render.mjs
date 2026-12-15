import {chromium} from 'playwright';import {spawn} from 'node:child_process';
const [,, scene, dur]=process.argv;const fps=30;
const b=await chromium.launch({executablePath:process.env.CHROMIUM});const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file:///home/user/motive/.tmp/demo/gfx.html');await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.imgReady);
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','14','-preset','fast',`/home/user/motive/.tmp/demo/clips/${scene}.mp4`],{stdio:['pipe','inherit','inherit']});
const n=Math.round(+dur*fps);
for(let i=0;i<n;i++){const d=await p.evaluate(([s,t])=>{render(s,t);return document.getElementById('c').toDataURL('image/jpeg',.93)},[scene,i/fps]);if(!ff.stdin.write(Buffer.from(d.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',scene);
