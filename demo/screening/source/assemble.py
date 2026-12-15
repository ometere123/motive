import subprocess,json,os
C='clips/'
def run(a):
    r=subprocess.run(['ffmpeg','-y','-loglevel','error']+a,capture_output=True,text=True)
    if r.returncode: print(r.stderr);raise SystemExit(1)
def seg(out,src,ss,to,speed=1.0,fade=True):
    d=(to-ss)/speed
    vf=f"trim=start={ss}:end={to},setpts=(PTS-STARTPTS)/{speed},fps=30,scale=1920:1080,format=yuv420p"
    if fade: vf+=f",fade=t=in:st=0:d=0.3,fade=t=out:st={d-0.3:.3f}:d=0.3"
    run(['-i',src,'-vf',vf,'-an','-c:v','libx264','-crf','15','-preset','fast','-r','30',out]);return d
plan=[ # scene id, [segments (out,src,ss,to,speed,fade)]
 ('s1',[('s1.mp4',None)]),('s2',[('s2.mp4',None)]),
 ('s3',[('seg-s3.mp4','n-s3.mp4',1.0,15.9,0.9)]),
 ('s4',[('seg-s4.mp4','n-s4.mp4',0.5,25.6,1.25)]),
 ('s5',[('s5.mp4',None),('seg-s5a.mp4','n-s5.mp4',0.5,15.0,2.4),('seg-s5b.mp4','n-s5.mp4',15.0,29.5,1.0)]),
 ('s6',[('s6.mp4',None)]),
 ('s7',[('s7.mp4',None),('seg-s7.mp4','n-s7.mp4',3.5,17.5,1.0)]),
 ('s8',[('seg-s8.mp4','n-s8.mp4',0.5,22.4,1.15)]),
 ('s9',[('s9.mp4',None)])]
starts={};t=0;files=[]
for sid,segs in plan:
    starts[sid]=t
    for s in segs:
        if s[1] is None:
            p=C+s[0];d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]));files.append(p)
        else:
            d=seg(C+s[0],C+s[1],s[2],s[3],s[4]);files.append(C+s[0])
        t+=d
print(starts,t)
open('concat.txt','w').write(''.join(f"file '{os.path.abspath(f)}'\n" for f in files))
json.dump({'starts':starts,'total':t},open('timeline.json','w'))
run(['-f','concat','-safe','0','-i','concat.txt','-c','copy','video-silent.mp4'])
