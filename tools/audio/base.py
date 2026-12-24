# Shared audio tools: sample loading, pitch detection, filters, amp simulation, reverb, mastering
import numpy as np, soundfile as sf, glob, os, re, functools
from scipy.signal import butter, sosfilt, resample_poly, fftconvolve, lfilter
SR=44100; S='/tmp/snd/'; NOTE={'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
rng=np.random.default_rng(7)
db=lambda d:10**(d/20)
@functools.lru_cache(maxsize=4096)
def load(p):
    x,sr=sf.read(p,dtype='float32',always_2d=True); x=x[:,:2]
    if x.shape[1]==1: x=np.repeat(x,2,1)
    if sr!=SR: from math import gcd; g=gcd(SR,sr); x=resample_poly(x,SR//g,sr//g,axis=0).astype(np.float32)
    m=np.abs(x).max(1); 
    if m.max()<1e-5: return x
    i=np.argmax(m>m.max()*.02); return x[max(0,i-int(.0015*SR)):]
def pitch(x,lo=30,hi=1400):
    m=x.mean(1) if x.ndim>1 else x; a=int(.06*SR); w=int(.18*SR); q=m[a:a+w]; 
    if len(q)<w: q=np.pad(q,(0,w-len(q)))
    q=q*np.hanning(w); f=np.fft.rfft(q,2*w); ac=np.fft.irfft(np.abs(f)**2); L0,L1=int(SR/hi),int(SR/lo); k=L0+np.argmax(ac[L0:L1]/ (1+np.arange(L0,L1)/L1*.35)); 
    y0,y1,y2=ac[k-1],ac[k],ac[k+1]; k=k+.5*(y0-y2)/(y0-2*y1+y2+1e-12); return SR/k
mid=lambda f:69+12*np.log2(f/440)
def note_of(name): 
    m=re.search(r'(?<![A-Za-z])([A-Ga-g])([#bs]?)(-?\d)(?!\d)',name); 
    if not m: return None
    return NOTE[m[1].lower()]+{'#':1,'s':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
def bank(files,octave=None,detect=False):
    # midi -> list of files (round robins / layers)
    B={}
    for f in sorted(files):
        n=note_of(os.path.basename(f).replace('.wav',''))
        if n is None: continue
        B.setdefault(n,[]).append(f)
    if octave is None: # naming conventions differ by an octave: check against the sound itself
        ks=sorted(B); d=[]
        for k in ks[len(ks)//4:3*len(ks)//4+1][:6]: d.append(round((mid(pitch(load(B[k][0])))-k)/12))
        octave=int(np.median(d)) if d else 0
    return {k+12*octave:v for k,v in B.items()}
def repitch(x,semi):
    if abs(semi)<.006: return x
    r=2**(semi/12); n=int(len(x)/r); t=np.arange(n)*r; i=t.astype(int); f=(t-i)[:,None].astype(np.float32); i=np.minimum(i,len(x)-2); return x[i]*(1-f)+x[i+1]*f
_ct={}
def cents(f,k): # how far a recorded note is from its nominal pitch (weighted over harmonics)
    if f in _ct: return _ct[f]
    x=load(f).mean(1); f0=440*2**((k-69)/12); y=x[int(.06*SR):int((1.3 if f0<120 else .6)*SR)]; c=0.
    if len(y)>SR*.12:
        y=y*np.hanning(len(y)); Z=1<<19; F=np.abs(np.fft.rfft(y,Z)); w=v=0
        for h in range(1,7):
            q=f0*h; a,b=int(q*2**(-60/1200)*Z/SR),int(q*2**(60/1200)*Z/SR)+1
            if b>=len(F): break
            i=a+int(np.argmax(F[a:b])); 
            if a+1<i<b-2: w+=F[i]*h; v+=F[i]*h*1200*np.log2(i*SR/Z/q)
        c=float(np.clip(v/w,-55,55)) if w>0 else 0.
    _ct[f]=c; return c
def get(B,m,rr=0,layer=None,tune=True):
    k=min(B,key=lambda q:(abs(q-m),q)); L=B[k]; f=L[rr%len(L)]; return repitch(load(f),m-k-(cents(f,k)/100 if tune else 0))
def fade(x,a=.002,r=.02):
    x=x.copy(); na,nr=max(1,int(a*SR)),max(1,int(r*SR)); x[:na]*=np.linspace(0,1,na)[:,None]; nr=min(nr,len(x)); x[-nr:]*=(np.linspace(1,0,nr)[:,None])**1.5; return x
def cut(x,dur,r=.03): return fade(x[:max(8,int(dur*SR))],.0008,min(r,dur*.6))
def put(B,x,t,g=1.,pan=0.):
    i=int(round(t*SR)); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(B)-i); 
    if n<=0: return
    l,r=np.cos((pan+1)*np.pi/4)*1.414,np.sin((pan+1)*np.pi/4)*1.414; B[i:i+n,0]+=x[:n,0]*g*l; B[i:i+n,1]+=x[:n,1]*g*r
def flt(x,kind,f,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x,axis=0).astype(np.float32)
def peak(x,f,g,q=1.):
    A=10**(g/40); w=2*np.pi*f/SR; al=np.sin(w)/(2*q); c=np.cos(w); b=np.array([1+al*A,-2*c,1-al*A]); a=np.array([1+al/A,-2*c,1-al/A]); return lfilter(b/a[0],a/a[0],x,axis=0).astype(np.float32)
def shelf(x,f,g,hi=True):
    A=10**(g/40); w=2*np.pi*f/SR; c,s=np.cos(w),np.sin(w); al=s/2*np.sqrt(2); q=2*np.sqrt(A)*al
    if hi: b=np.array([A*((A+1)+(A-1)*c+q),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-q)]); a=np.array([(A+1)-(A-1)*c+q,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-q])
    else: b=np.array([A*((A+1)-(A-1)*c+q),2*A*((A-1)-(A+1)*c),A*((A+1)-(A-1)*c-q)]); a=np.array([(A+1)+(A-1)*c+q,-2*((A-1)+(A+1)*c),(A+1)+(A-1)*c-q])
    return lfilter(b/a[0],a/a[0],x,axis=0).astype(np.float32)
def comp(x,th=-18,ratio=4,att=.005,rel=.09,mk=0.,lim=False):
    m=np.abs(x).max(1); from scipy.ndimage import maximum_filter1d, uniform_filter1d
    e=maximum_filter1d(m,max(3,int(att*SR)*2+1)); n=int(rel*SR); e=uniform_filter1d(e,max(3,n//2)); d=20*np.log10(e+1e-7); g=np.minimum(0,(th-d)*(1-1/ratio)); return (x*db(g+mk)[:,None]).astype(np.float32)
def limiter(x,ceil=.92,win=.004):
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    m=np.abs(x).max(1); w=int(win*SR)*2+1; e=maximum_filter1d(m,w); g=np.minimum(1,ceil/np.maximum(e,1e-9)); g=uniform_filter1d(g,w); return (x*g[:,None]).astype(np.float32)
def hall(sec=1.6,pre=.012,bright=6500,seed=3,early=True):
    r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; h=np.zeros((n,2),np.float32)
    for c in (0,1):
        z=r.standard_normal(n); lo=flt(z[:,None],'lowpass',bright*.35)[:,0]*np.exp(-t*6.9/sec); hi=(z-flt(z[:,None],'lowpass',bright*.35)[:,0])*np.exp(-t*6.9/(sec*.55)); h[:,c]=lo*1.0+flt(hi[:,None],'lowpass',bright)[:,0]*.8
    h*=np.minimum(1,t/.02)[:,None]; h/=np.sqrt((h**2).sum(0).mean()); 
    if early:
        for k in range(14): i=int((pre+.006+r.random()*.055)*SR); h[i,int(r.random()<.5)]+=(.55*r.random()+.2)*.5*(-1 if r.random()<.5 else 1)
    p=np.zeros((int(pre*SR),2),np.float32); return np.concatenate([p,h]).astype(np.float32)
def rev(x,ir,wet=.2,loop=False):
    y=np.stack([fftconvolve(x[:,c],ir[:,c]) for c in (0,1)],1).astype(np.float32); n=len(x)
    if loop: w=y[:n].copy(); tail=y[n:]; w[:len(tail)]+=tail[:n]; y=w
    else: z=np.zeros_like(y); z[:n]=x; return z+y*wet
    return x+y*wet
def amp(x,gain=30,tone=0,sag=.0):
    # pre-emphasis -> two clipping stages (4x oversampled) -> speaker cabinet
    m=x.mean(1,keepdims=True).astype(np.float32); m=flt(m,'highpass',120,2); m=peak(m,750,5,.7); m=shelf(m,2200,3); m=m/ (np.sqrt((m**2).mean())*6+1e-9); u=resample_poly(m,4,1,axis=0); u=np.tanh(u*gain*.35+.12)-np.tanh(.12); u=u-lfilter([.0012],[1,-.9988],u,axis=0); u=np.tanh(u*gain*.16); y=resample_poly(u,1,4,axis=0).astype(np.float32)
    y=flt(y,'highpass',75,2); y=peak(y,115,3.5,1.1); y=peak(y,420,-4.5,.9); y=peak(y,1700,2.0+tone,.8); y=peak(y,3100,4.5+tone,1.1); y=flt(y,'lowpass',5600,4); return np.repeat(y,2,1)
def rms(x): return 20*np.log10(np.sqrt((x**2).mean())+1e-9)
def save(name,x,br='128k'):
    p=f'/tmp/snd/out/{name}.wav'; os.makedirs('/tmp/snd/out',exist_ok=True); sf.write(p,np.clip(x,-1,1),SR,subtype='PCM_16'); return p
