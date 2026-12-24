# Kokoro voices -> cached raw lines, and a WORLD-based "shout" stage (higher, wider pitch, flatter spectrum, longer vowels)
import sys; sys.path.append('/tmp/snd'); import kk, numpy as np, os, pickle, hashlib, pyworld as pw
T=None; C='/tmp/snd/say/'; os.makedirs(C,exist_ok=True)
def say(txt,sid,speed=1.):
    global T; p=C+hashlib.md5(f'{txt}|{sid}|{speed}'.encode()).hexdigest()+'.npy'
    if os.path.exists(p): return np.load(p)
    if T is None: T=kk.make()
    a=T.generate(txt,sid=sid,speed=speed); x=np.array(a.samples,np.float32); m=np.abs(x); i=np.where(m>.02*m.max())[0]
    if len(i): x=x[max(0,i[0]-240):i[-1]+1200]
    np.save(p,x); return x
FS=24000
def world(x): x=x.astype(np.float64); f0,t=pw.harvest(x,FS,f0_floor=80,f0_ceil=600,frame_period=5.); f0=pw.stonemask(x,f0,t,FS); return f0,pw.cheaptrick(x,f0,t,FS),pw.d4c(x,f0,t,FS)
def shout(x,semi=4.,wide=1.35,tilt=7.,stretch=1.,formant=1.03,target=None,breath=0.,glide=0.,hold=None,sat=1.9):
    f0,sp,ap=world(x); v=f0>0
    if v.sum()<4: return x
    med=np.exp(np.log(f0[v]).mean()); up=(target/med) if target else 2**(semi/12); g=np.where(v,med*up*(np.where(v,f0,med)/med)**wide,0)
    n=len(f0); idx=np.arange(n)
    if hold: # hold=(where 0..1, extra seconds): freeze the loudest vowel for a long call
        e=sp.sum(1); e=np.where(v,e,0); k=int(np.argmax(np.convolve(e,np.ones(9)/9,'same'))); m=int(hold/.005); idx=np.concatenate([np.arange(k),np.full(m,k)+np.round(3*np.sin(np.arange(m)*.23)+2*np.sin(np.arange(m)*.61)).astype(int),np.arange(k,n)]); idx=np.clip(idx,0,n-1)
    elif stretch!=1: idx=np.clip(np.round(np.linspace(0,n-1,int(n*stretch))).astype(int),0,n-1)
    g=g[idx]; sp=sp[idx].copy(); ap=ap[idx].copy(); m=len(g); t=np.arange(m)*.005
    if glide: g=np.where(g>0,g*2**(glide*np.linspace(0,1,m)/12),0)
    g=np.where(g>0,g*(1+.008*np.sin(2*np.pi*5.7*t+1)+.004*np.random.default_rng(m).standard_normal(m)),0)
    F=np.linspace(0,FS/2,sp.shape[1]); 
    if formant!=1: src=np.clip(F/formant,0,FS/2); j=np.clip((src/(FS/2)*(len(F)-1)),0,len(F)-1); a=j.astype(int); b=np.minimum(a+1,len(F)-1); w=j-a; sp=sp[:,a]*(1-w)+sp[:,b]*w; sp=np.ascontiguousarray(sp)
    oct_=np.clip(np.log2(np.maximum(F,1)/900),-1.6,2.1); sp*=10**(tilt*oct_/10)
    if breath: ap=np.clip(ap+breath,1e-4,.999)
    y=pw.synthesize(np.maximum(g,0),np.ascontiguousarray(np.maximum(sp,1e-16)),np.ascontiguousarray(ap),FS,5.); y=y/ (np.abs(y).max()+1e-9); return np.tanh(y*sat).astype(np.float32)
def f0med(x): f0,_=pw.harvest(x.astype(np.float64),FS,f0_floor=80,f0_ceil=600); v=f0>0; return float(np.exp(np.log(f0[v]).mean())) if v.sum()>3 else 0.
