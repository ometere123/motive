import numpy as np,json,subprocess,wave
SR=44100;tl=json.load(open('timeline.json'));T=tl['total'];st=tl['starts']
N=int((T+1)*SR);t=np.arange(N)/SR
rng=np.random.default_rng(7)
# ambient pad: Am add9 chord, slow LFO, soft
pad=np.zeros(N)
for f,a in [(55,.5),(110,.35),(164.81,.22),(220,.22),(329.63,.12),(246.94,.1)]:
    for det in (-0.3,0.3):
        ph=rng.uniform(0,6.28);pad+=a*np.sin(2*np.pi*(f+det)*t+ph)
pad*= (0.6+0.4*np.sin(2*np.pi*t/23+1))
pad*=0.055
env=np.minimum(1,t/4)*np.minimum(1,(T+0.5-t)/3.5);pad*=np.clip(env,0,1)
L=pad.copy();R=pad.copy()
def add(sig,at,gain=1,pan=0):
    i=int(at*SR);n=min(len(sig),N-i)
    if n<=0:return
    L[i:i+n]+=sig[:n]*gain*(1-max(pan,0));R[i:i+n]+=sig[:n]*gain*(1+min(pan,0))
def whoosh(d=0.8):
    n=int(d*SR);x=rng.standard_normal(n);k=np.hanning(n)
    # sweeping lowpass via cumulative smoothing
    y=np.zeros(n);a=0
    for i in range(n):
        c=0.02+0.35*(i/n)**1.5;a+=c*(x[i]-a);y[i]=a
    return y*k*0.9
def tone(f,d,dec=6,amp=1,harm=(1,.4,.15)):
    n=int(d*SR);tt=np.arange(n)/SR;s=sum(h*np.sin(2*np.pi*f*(k+1)*tt) for k,h in enumerate(harm))
    return s*np.exp(-dec*tt)*np.minimum(1,tt*200)*amp
def thud(d=0.7,f=60):
    n=int(d*SR);tt=np.arange(n)/SR;return np.sin(2*np.pi*(f+60*np.exp(-12*tt))*tt)*np.exp(-6*tt)
# transitions
for k,v in st.items():
    if k!='s1':add(whoosh(0.9),v-0.55,0.22)
add(thud(1.0,48),0.15,0.35);add(tone(880,1.5,3,.12),1.2)
# s2: tick for each isolated tx
for i in range(4):add(tone(660,.25,18,.12),st['s2']+5.3+i*.35+.35,1)
add(thud(0.8,70),st['s2']+13.2,.3)
# s5 lock-in
add(tone(523.25,1.2,4,.10),st['s5']+4.3);add(tone(783.99,1.2,4,.08),st['s5']+4.45)
# s7 fail (graphics retimed), revert, corrected
a=st['s7']
add(tone(196,0.9,3.5,.16,(1,.6,.3)),a+8.0);add(thud(0.9,45),a+8.0,.35)
add(tone(440,.5,6,.09),a+9.0);add(tone(330,.5,6,.09),a+9.35)
add(tone(659.25,1.4,3,.11),a+11.3);add(tone(987.77,1.4,3,.08),a+11.45)
# s9
b=st['s9']
for i,f in enumerate((523.25,659.25,783.99)):add(tone(f,1.4,3,.12),b+2.4+i*.7)
add(tone(1046.5,2.5,2,.09),b+6)
m=np.max(np.abs(np.stack([L,R])));
bed=np.stack([L,R],1)
# narration
narr=json.load(open('narr.json'));delay={'s1':.8,'s2':.8,'s3':.8,'s4':1.0,'s5':.8,'s6':1.2,'s7':.8,'s8':.8,'s9':2.2}
V=np.zeros((N,2));subs=[]
for s in narr:
    w=wave.open(f"wav/{s['id']}.wav");sr=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float64)/32768;w.close()
    if sr!=SR:
        x=np.interp(np.arange(0,len(x),sr/SR),np.arange(len(x)),x)
    at=st[s['id']]+delay[s['id']];i=int(at*SR);V[i:i+len(x),0]+=x;V[i:i+len(x),1]+=x
    subs.append((s['id'],at,len(x)/SR,s['sub']))
# duck pad under narration
duck=np.ones(N);
for _,at,d,_ in subs:
    i0=int((at-.2)*SR);i1=int((at+d+.4)*SR);duck[i0:i1]=0.55
from scipy.ndimage import uniform_filter1d
duck=uniform_filter1d(duck,int(.25*SR))
bed*=duck[:,None]
V*=0.95;mix=bed+V
pk=np.max(np.abs(mix));mix=mix/pk*0.89 if pk>0.89 else mix
out=(mix[:int(T*SR)]*32767).astype(np.int16)
w=wave.open('audio.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(out.tobytes());w.close()
# SRT
import re
def split(text,maxc=46):
    sents=re.split(r'(?<=[.!?])\s+',text);chunks=[]
    for s in sents:
        words=s.split();cur=''
        for wd in words:
            if len(cur)+len(wd)+1>maxc*2-10 and cur:chunks.append(cur);cur=wd
            else:cur=(cur+' '+wd).strip()
        if cur:chunks.append(cur)
    return chunks
def ts(x):
    h=int(x//3600);m=int(x%3600//60);s=x%60;return f"{h:02d}:{m:02d}:{int(s):02d},{int((s-int(s))*1000):03d}"
lines=[];n=1
for sid,at,d,text in subs:
    ch=split(text);tot=sum(len(c) for c in ch);cur=at
    for c in ch:
        dd=d*len(c)/tot
        # wrap into two lines
        words=c.split();half=len(c)/2;l1='';
        for wd in words:
            if len(l1)+len(wd)<half+6 or not l1:l1=(l1+' '+wd).strip()
            else:break
        l2=c[len(l1):].strip()
        lines.append(f"{n}\n{ts(cur)} --> {ts(cur+dd-0.05)}\n{l1}\n{l2}".rstrip()+"\n");n+=1;cur+=dd
open('MOTIVE_Subtitles.srt','w').write('\n'.join(lines))
print('audio ok',T,n-1)
